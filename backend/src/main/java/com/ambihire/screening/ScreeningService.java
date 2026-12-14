package com.ambihire.screening;

import com.ambihire.applications.ApplicationRecord;
import com.ambihire.applications.ApplicationRepository;
import com.ambihire.candidates.CandidateProfile;
import com.ambihire.candidates.CandidateRepository;
import com.ambihire.common.ApplicationStatus;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.common.ScreeningStatus;
import com.ambihire.config.RabbitConfig;
import com.ambihire.jobs.Job;
import com.ambihire.jobs.JobRepository;
import com.ambihire.notifications.NotificationService;
import com.ambihire.organization.OrganizationAccessService;
import com.ambihire.organization.OrganizationContext;
import com.ambihire.organization.OrganizationPermission;
import com.ambihire.resumes.ResumeDocument;
import com.ambihire.resumes.ResumeRepository;
import com.ambihire.security.CurrentUser;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Service
public class ScreeningService {
    private final ApplicationRepository applications;
    private final JobRepository jobs;
    private final CandidateRepository candidates;
    private final ResumeRepository resumes;
    private final RabbitTemplate rabbitTemplate;
    private final AiServiceClient aiService;
    private final NotificationService notifications;
    private final OrganizationAccessService access;
    private final CurrentUser currentUser;
    @Value("${ambihire.ai.enabled:false}") private boolean aiEnabled;

    public ScreeningService(ApplicationRepository applications, JobRepository jobs, CandidateRepository candidates,
                            ResumeRepository resumes, RabbitTemplate rabbitTemplate, AiServiceClient aiService,
                            NotificationService notifications, OrganizationAccessService access, CurrentUser currentUser) {
        this.applications = applications;
        this.jobs = jobs;
        this.candidates = candidates;
        this.resumes = resumes;
        this.rabbitTemplate = rabbitTemplate;
        this.aiService = aiService;
        this.notifications = notifications;
        this.access = access;
        this.currentUser = currentUser;
    }

    @Transactional
    public void requestScreening(UUID applicationId) {
        ApplicationRecord application = applications.findById(applicationId)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        if (!currentUser.isPlatformAdmin()) {
            OrganizationContext organization = access.requireActiveOrganization(OrganizationPermission.CANDIDATE_DISCOVER);
            if (!application.getOrganizationId().equals(organization.organizationId())) {
                throw new ResourceNotFoundException("Application not found");
            }
        }
        application.setScreeningStatus(ScreeningStatus.QUEUED);
        application.setScreeningError(null);
        applications.save(application);
        rabbitTemplate.convertAndSend(RabbitConfig.SCREENING_EXCHANGE, RabbitConfig.SCREENING_ROUTING_KEY, applicationId.toString());
    }

    @Transactional
    public void process(UUID applicationId) {
        ApplicationRecord application = applications.findById(applicationId).orElse(null);
        if (application == null) return;
        application.setScreeningStatus(ScreeningStatus.PROCESSING);
        applications.save(application);
        try {
            if (!aiEnabled || !aiService.enabled()) throw new IllegalStateException("AI_SERVICE_DISABLED: Configure AI_ENABLED and AI_BASE_URL");
            CandidateProfile candidate = candidates.findById(application.getCandidateId())
                    .orElseThrow(() -> new IllegalStateException("Candidate profile not found"));
            Job job = jobs.findById(application.getJobId()).orElseThrow(() -> new IllegalStateException("Job not found"));
            ResumeDocument resume = resumes.findFirstByCandidateIdAndActiveTrueOrderByCreatedAtDesc(candidate.getId())
                    .orElseThrow(() -> new IllegalStateException("Candidate has not uploaded a resume"));
            if (resume.getParsedText() == null || resume.getParsedText().isBlank()) {
                throw new IllegalStateException("Resume text could not be extracted; upload a readable PDF or DOCX file");
            }
            List<String> skills = job.getRequiredSkills() == null || job.getRequiredSkills().isBlank() ? List.of() :
                    Arrays.stream(job.getRequiredSkills().split("\\|")).filter(s -> !s.isBlank()).toList();
            AiServiceClient.AiMatchResult result = aiService.match(resume.getParsedText(), job.getTitle(), job.getDescription(), skills);
            application.setMatchScore(result.score());
            application.setScreeningSummary(result.summary());
            application.setScreeningStatus(ScreeningStatus.COMPLETED);
            application.setScreeningError(null);
            if (application.getStatus() == ApplicationStatus.APPLIED) {
                application.setStatus(ApplicationStatus.SCREENED);
                application.setStatusUpdatedAt(Instant.now());
                candidate.setCurrentStatus("SCREENED");
                candidates.save(candidate);
            }
            applications.save(application);
            notifications.create(job.getCreatedBy(), application.getOrganizationId(), "AI screening completed",
                    "Resume screening completed for " + candidate.getName() + " (" + result.score() + "/100)",
                    "AI_SCREENING", "APPLICATION", application.getId());
        } catch (Exception ex) {
            application.setScreeningStatus(ScreeningStatus.FAILED);
            application.setScreeningError(safeMessage(ex.getMessage()));
            applications.save(application);
        }
    }

    @Transactional(readOnly = true)
    public Page<ScreeningResult> results(int page, int size) {
        UUID org = null;
        if (!currentUser.isPlatformAdmin()) {
            org = access.requireActiveOrganization(OrganizationPermission.CANDIDATE_DISCOVER).organizationId();
        }
        Page<ApplicationRecord> items = org == null ? applications.findAll(PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "updatedAt")))
                : applications.findByOrganizationId(org, PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "updatedAt")));
        return items.map(a -> new ScreeningResult(a.getId(), a.getScreeningStatus(), a.getMatchScore(), a.getScreeningSummary(), a.getScreeningError()));
    }

    private String safeMessage(String message) {
        if (message == null) return "Screening failed. Check the AI service and application logs.";
        if (message.contains("AI_SERVICE_DISABLED")) return "AI service is disabled. Configure AI_ENABLED=true and AI_BASE_URL.";
        return message.length() > 500 ? message.substring(0, 500) : message;
    }

    public record ScreeningResult(UUID applicationId, ScreeningStatus status, java.math.BigDecimal score,
                                   String summary, String error) {}
}
