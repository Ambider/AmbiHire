package com.ambihire.interviews;

import com.ambihire.applications.ApplicationRecord;
import com.ambihire.applications.ApplicationRepository;
import com.ambihire.candidates.CandidateRepository;
import com.ambihire.common.BadRequestException;
import com.ambihire.common.ForbiddenException;
import com.ambihire.common.InterviewStatus;
import com.ambihire.applications.ApplicationStatusPolicy;
import com.ambihire.common.ApplicationStatus;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.identity.UserRepository;
import com.ambihire.notifications.NotificationService;
import com.ambihire.organization.OrganizationAccessService;
import com.ambihire.organization.OrganizationContext;
import com.ambihire.organization.OrganizationPermission;
import com.ambihire.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
public class InterviewService {
    private final InterviewRepository interviews;
    private final InterviewEvaluationRepository evaluations;
    private final ApplicationRepository applications;
    private final CandidateRepository candidates;
    private final UserRepository users;
    private final NotificationService notifications;
    private final OrganizationAccessService access;
    private final CurrentUser currentUser;

    public InterviewService(InterviewRepository interviews, InterviewEvaluationRepository evaluations,
                            ApplicationRepository applications, CandidateRepository candidates, UserRepository users,
                            NotificationService notifications, OrganizationAccessService access, CurrentUser currentUser) {
        this.interviews = interviews; this.evaluations = evaluations; this.applications = applications;
        this.candidates = candidates; this.users = users; this.notifications = notifications;
        this.access = access; this.currentUser = currentUser;
    }

    @Transactional
    public InterviewDtos.InterviewResponse create(InterviewDtos.CreateInterviewRequest request) {
        UUID orgId = access.requireActiveOrganization(OrganizationPermission.JOB_MANAGE).organizationId();
        ApplicationRecord application = applications.findById(request.applicationId())
                .filter(a -> a.getOrganizationId().equals(orgId))
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        if (request.scheduledAt().isBefore(Instant.now())) throw new BadRequestException("Interview must be scheduled in the future");
        if (application.getStatus() != ApplicationStatus.INTERVIEW &&
                !ApplicationStatusPolicy.canTransition(application.getStatus(), ApplicationStatus.INTERVIEW)) {
            throw new BadRequestException("Application must be screened or shortlisted before scheduling an interview");
        }
        // Interviewers must be active members of the same organisation; the user's global role is not authoritative.
        var interviewer = users.findById(request.interviewerUserId())
                .filter(u -> u.isActive() && access.isActiveMember(orgId, u.getId()))
                .orElseThrow(() -> new BadRequestException("Interviewer must be an active member of this organisation"));
        Interview interview = new Interview();
        interview.setOrganizationId(orgId);
        interview.setApplicationId(application.getId());
        interview.setInterviewerUserId(interviewer.getId());
        interview.setCreatedBy(currentUser.id());
        interview.setScheduledAt(request.scheduledAt());
        interview.setMode(request.mode());
        interview.setMeetingLink(request.meetingLink());
        interview.setLocation(request.location());
        interview.setNotes(request.notes());
        interview.setTimezone(request.timezone() == null ? "Asia/Kolkata" : request.timezone());
        Interview savedInterview = interviews.save(interview);
        application.setStatus(ApplicationStatus.INTERVIEW);
        application.setStatusUpdatedAt(Instant.now());
        applications.save(application);
        candidates.findById(application.getCandidateId()).ifPresent(c -> {
            c.setCurrentStatus("INTERVIEW"); candidates.save(c);
            notifications.create(c.getUserId(), orgId, "Interview scheduled", "An interview has been scheduled for your application.",
                    "INTERVIEW", "INTERVIEW", savedInterview.getId());
        });
        return toResponse(savedInterview);
    }

    @Transactional(readOnly = true)
    public Page<InterviewDtos.InterviewResponse> list(int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.ASC, "scheduledAt"));
        Page<Interview> result;
        if (currentUser.hasRole("CANDIDATE")) {
            UUID candidateId = candidates.findByUserId(currentUser.id()).map(c -> c.getId())
                    .orElseThrow(() -> new ResourceNotFoundException("Candidate profile not found"));
            result = interviews.findByCandidateId(candidateId, pageable);
        } else if (currentUser.isPlatformAdmin()) {
            result = interviews.findAll(pageable);
        } else {
            UUID orgId = access.requireActiveOrganization(OrganizationPermission.ORGANIZATION_READ).organizationId();
            result = interviews.findByOrganizationId(orgId, pageable);
        }
        return result.map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public InterviewDtos.InterviewResponse get(UUID id) { return toResponse(requireAccessible(id)); }

    @Transactional
    public InterviewDtos.InterviewResponse update(UUID id, InterviewDtos.UpdateInterviewRequest request) {
        Interview interview = requireStaffAccessible(id);
        if (request.scheduledAt() != null) interview.setScheduledAt(request.scheduledAt());
        if (request.mode() != null) interview.setMode(request.mode());
        if (request.status() != null) interview.setStatus(request.status());
        if (request.meetingLink() != null) interview.setMeetingLink(request.meetingLink());
        if (request.location() != null) interview.setLocation(request.location());
        if (request.notes() != null) interview.setNotes(request.notes());
        if (request.timezone() != null) interview.setTimezone(request.timezone());
        return toResponse(interviews.save(interview));
    }

    @Transactional
    public InterviewDtos.InterviewResponse cancel(UUID id) {
        Interview interview = requireStaffAccessible(id);
        interview.setStatus(InterviewStatus.CANCELLED);
        Interview savedInterview = interviews.save(interview);
        ApplicationRecord application = applications.findById(savedInterview.getApplicationId()).orElse(null);
        if (application != null) candidates.findById(application.getCandidateId()).ifPresent(c ->
                notifications.create(c.getUserId(), savedInterview.getOrganizationId(), "Interview cancelled",
                        "Your scheduled interview has been cancelled.", "INTERVIEW", "INTERVIEW", savedInterview.getId()));
        return toResponse(savedInterview);
    }

    @Transactional
    public InterviewDtos.EvaluationResponse submitEvaluation(UUID interviewId, InterviewDtos.EvaluationRequest request) {
        Interview interview = requireStaffAccessible(interviewId);
        if (!currentUser.isPlatformAdmin() && !interview.getInterviewerUserId().equals(currentUser.id())) {
            throw new ForbiddenException("Only the assigned interviewer can submit this evaluation");
        }
        InterviewEvaluation evaluation = new InterviewEvaluation();
        evaluation.setInterviewId(interviewId);
        evaluation.setInterviewerUserId(currentUser.id());
        evaluation.setScore(request.score());
        evaluation.setFeedback(request.feedback());
        evaluation.setRecommendation(request.recommendation());
        return toResponse(evaluations.save(evaluation));
    }

    @Transactional(readOnly = true)
    public List<InterviewDtos.EvaluationResponse> evaluations(UUID interviewId) {
        requireAccessible(interviewId);
        return evaluations.findByInterviewIdOrderByCreatedAtDesc(interviewId).stream().map(this::toResponse).toList();
    }

    @Transactional
    public void delete(UUID id) { interviews.delete(requireStaffAccessible(id)); }

    private Interview requireAccessible(UUID id) {
        Interview interview = interviews.findById(id).orElseThrow(() -> new ResourceNotFoundException("Interview not found"));
        if (currentUser.hasRole("CANDIDATE")) {
            ApplicationRecord app = applications.findById(interview.getApplicationId()).orElse(null);
            UUID candidateId = candidates.findByUserId(currentUser.id()).map(c -> c.getId()).orElse(null);
            if (app == null || candidateId == null || !app.getCandidateId().equals(candidateId)) throw new ResourceNotFoundException("Interview not found");
        } else if (!currentUser.isPlatformAdmin()) {
            OrganizationContext organization = access.requireActiveOrganization(OrganizationPermission.ORGANIZATION_READ);
            if (!interview.getOrganizationId().equals(organization.organizationId())) {
                throw new ResourceNotFoundException("Interview not found");
            }
        }
        return interview;
    }

    private Interview requireStaffAccessible(UUID id) {
        if (currentUser.hasRole("CANDIDATE")) throw new ForbiddenException("Candidate cannot manage interviews");
        return requireAccessible(id);
    }

    private InterviewDtos.InterviewResponse toResponse(Interview i) {
        return new InterviewDtos.InterviewResponse(i.getId(), i.getApplicationId(), i.getInterviewerUserId(),
                i.getScheduledAt(), i.getMode(), i.getStatus(), i.getMeetingLink(), i.getLocation(), i.getNotes(),
                i.getTimezone(), i.getCreatedAt());
    }
    private InterviewDtos.EvaluationResponse toResponse(InterviewEvaluation e) {
        return new InterviewDtos.EvaluationResponse(e.getId(), e.getInterviewId(), e.getInterviewerUserId(),
                e.getScore(), e.getFeedback(), e.getRecommendation(), e.getCreatedAt());
    }
}
