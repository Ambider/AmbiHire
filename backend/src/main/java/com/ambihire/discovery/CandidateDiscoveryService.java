package com.ambihire.discovery;

import com.ambihire.applications.ApplicationRecord;
import com.ambihire.applications.ApplicationRepository;
import com.ambihire.applications.ApplicationStatusPolicy;
import com.ambihire.audit.AuditService;
import com.ambihire.candidates.CandidateProfile;
import com.ambihire.candidates.CandidateRepository;
import com.ambihire.common.ApplicationStatus;
import com.ambihire.common.BadRequestException;
import com.ambihire.common.ForbiddenException;
import com.ambihire.common.PageResponse;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.jobs.Job;
import com.ambihire.jobs.JobService;
import com.ambihire.matching.CandidateMatch;
import com.ambihire.matching.CandidateMatchRepository;
import com.ambihire.matching.MatchingEngine;
import com.ambihire.matching.MatchingService;
import com.ambihire.notifications.NotificationService;
import com.ambihire.organization.OrganizationAccessService;
import com.ambihire.organization.OrganizationPermission;
import com.ambihire.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/**
 * Candidate discovery for organisation staff.
 *
 * <p>Applicants are read from the existing application module. Recommended candidates come from
 * deterministic matching results. Contact details are only returned when the candidate consented
 * or when they applied to this organisation for this job; every reveal is audited.</p>
 */
@Service
public class CandidateDiscoveryService {
    private final JobService jobService;
    private final CandidateRepository candidates;
    private final ApplicationRepository applications;
    private final CandidateMatchRepository matches;
    private final SavedCandidateRepository saved;
    private final MatchingService matchingService;
    private final OrganizationAccessService access;
    private final CurrentUser currentUser;
    private final NotificationService notifications;
    private final AuditService audit;

    public CandidateDiscoveryService(JobService jobService, CandidateRepository candidates,
                                     ApplicationRepository applications, CandidateMatchRepository matches,
                                     SavedCandidateRepository saved, MatchingService matchingService,
                                     OrganizationAccessService access, CurrentUser currentUser,
                                     NotificationService notifications, AuditService audit) {
        this.jobService = jobService;
        this.candidates = candidates;
        this.applications = applications;
        this.matches = matches;
        this.saved = saved;
        this.matchingService = matchingService;
        this.access = access;
        this.currentUser = currentUser;
        this.notifications = notifications;
        this.audit = audit;
    }

    // ------------------------------------------------------------------ lists

    @Transactional(readOnly = true)
    public PageResponse<CandidateDiscoveryDtos.DiscoveryCandidateResponse> applicants(
            UUID organizationId, UUID jobId, int page, int size) {
        Job job = requireJob(organizationId, jobId, OrganizationPermission.CANDIDATE_DISCOVER);
        List<CandidateMatch> jobMatches = matches.findByJobIdAndOrganizationId(jobId, organizationId);
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100),
                Sort.by(Sort.Direction.DESC, "appliedAt"));
        Page<ApplicationRecord> result = applications.findByJobIdAndOrganizationId(jobId, organizationId, pageable);
        return PageResponse.from(result.map(application -> {
            CandidateProfile candidate = candidates.findById(application.getCandidateId())
                    .orElseThrow(() -> new ResourceNotFoundException("Candidate not found"));
            CandidateMatch match = jobMatches.stream()
                    .filter(m -> m.getCandidateId().equals(candidate.getId())).findFirst().orElse(null);
            return toResponse(job, candidate, match, application, true);
        }));
    }

    @Transactional(readOnly = true)
    public PageResponse<CandidateDiscoveryDtos.DiscoveryCandidateResponse> recommended(
            UUID organizationId, UUID jobId, int page, int size) {
        Job job = requireJob(organizationId, jobId, OrganizationPermission.CANDIDATE_DISCOVER);
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100));
        Page<CandidateMatch> result = matches.findRecommended(jobId, organizationId, pageable);
        return PageResponse.from(result.map(match -> {
            CandidateProfile candidate = candidates.findById(match.getCandidateId())
                    .orElseThrow(() -> new ResourceNotFoundException("Candidate not found"));
            return toResponse(job, candidate, match, null, false);
        }));
    }

    @Transactional(readOnly = true)
    public PageResponse<CandidateDiscoveryDtos.DiscoveryCandidateResponse> savedCandidates(
            UUID organizationId, UUID jobId, DiscoveryStage stage, int page, int size) {
        Job job = requireJob(organizationId, jobId, OrganizationPermission.CANDIDATE_DISCOVER);
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100),
                Sort.by(Sort.Direction.DESC, "updatedAt"));
        Page<SavedCandidate> result = stage == null
                ? saved.findByJobIdAndOrganizationId(jobId, organizationId, pageable)
                : saved.findByJobIdAndOrganizationIdAndStage(jobId, organizationId, stage, pageable);
        return PageResponse.from(result.map(entry -> {
            CandidateProfile candidate = candidates.findById(entry.getCandidateId())
                    .orElseThrow(() -> new ResourceNotFoundException("Candidate not found"));
            CandidateMatch match = matches.findByCandidateIdAndJobId(candidate.getId(), jobId).orElse(null);
            ApplicationRecord application = applications.findByJobIdAndCandidateId(jobId, candidate.getId())
                    .orElse(null);
            return toResponse(job, candidate, match, application, application != null);
        }));
    }

    // ------------------------------------------------------------------ detail

    @Transactional(readOnly = true)
    public CandidateDiscoveryDtos.DiscoveryCandidateResponse get(UUID organizationId, UUID jobId, UUID candidateId) {
        Job job = requireJob(organizationId, jobId, OrganizationPermission.CANDIDATE_DISCOVER);
        CandidateProfile candidate = requireDiscoverableCandidate(jobId, candidateId);
        ApplicationRecord application = applications.findByJobIdAndCandidateId(jobId, candidateId).orElse(null);
        CandidateMatch match = matches.findByCandidateIdAndJobId(candidateId, jobId).orElse(null);
        return toResponse(job, candidate, match, application, application != null);
    }

    // ------------------------------------------------------------------ actions

    @Transactional
    public CandidateDiscoveryDtos.DiscoveryCandidateResponse mark(UUID organizationId, UUID jobId, UUID candidateId,
                                                                  DiscoveryStage stage,
                                                                  CandidateDiscoveryDtos.MarkCandidateRequest request) {
        Job job = requireJob(organizationId, jobId, OrganizationPermission.CANDIDATE_SHORTLIST);
        CandidateProfile candidate = requireDiscoverableCandidate(jobId, candidateId);
        ApplicationRecord application = applications.findByJobIdAndCandidateId(jobId, candidateId).orElse(null);
        String note = request == null ? null : request.note();
        ApplicationStatus target = switch (stage) {
            case SHORTLISTED -> ApplicationStatus.SHORTLISTED;
            case REJECTED -> ApplicationStatus.REJECTED;
            default -> null; // Saving or contacting a candidate must not move an application.
        };
        if (application != null && target != null && application.getStatus() != target) {
            if (!ApplicationStatusPolicy.canTransition(application.getStatus(), target)) {
                throw new BadRequestException("Application cannot move from " + application.getStatus()
                        + " to " + target);
            }
            application.setStatus(target);
            application.setStatusUpdatedAt(Instant.now());
            applications.save(application);
            notifications.create(candidate.getUserId(), organizationId,
                    "Application " + target.name().toLowerCase(),
                    "Your application for " + job.getTitle() + " is now " + target.name() + ".",
                    "APPLICATION_STATUS", "APPLICATION", application.getId());
        }
        SavedCandidate savedCandidate = upsertSaved(organizationId, jobId, candidateId, stage, note);
        audit.recordForOrganization(organizationId, currentUser.id(), "CANDIDATE_" + stage.name(), "JOB",
                jobId, "candidateId=" + candidateId + (note == null ? "" : "; note=" + note));
        CandidateMatch match = matches.findByCandidateIdAndJobId(candidateId, jobId).orElse(null);
        return toResponse(job, candidate, match, application, application != null, savedCandidate);
    }

    @Transactional
    public CandidateDiscoveryDtos.DiscoveryCandidateResponse removeSaved(UUID organizationId, UUID jobId,
                                                                         UUID candidateId) {
        Job job = requireJob(organizationId, jobId, OrganizationPermission.CANDIDATE_SHORTLIST);
        CandidateProfile candidate = requireDiscoverableCandidate(jobId, candidateId);
        saved.deleteByJobIdAndCandidateId(jobId, candidateId);
        audit.recordForOrganization(organizationId, currentUser.id(), "CANDIDATE_SAVE_REMOVED", "JOB",
                jobId, "candidateId=" + candidateId);
        ApplicationRecord application = applications.findByJobIdAndCandidateId(jobId, candidateId).orElse(null);
        CandidateMatch match = matches.findByCandidateIdAndJobId(candidateId, jobId).orElse(null);
        return toResponse(job, candidate, match, application, application != null);
    }

    @Transactional
    public CandidateDiscoveryDtos.ContactRevealResponse contact(UUID organizationId, UUID jobId, UUID candidateId) {
        Job job = requireJob(organizationId, jobId, OrganizationPermission.CANDIDATE_CONTACT);
        CandidateProfile candidate = requireDiscoverableCandidate(jobId, candidateId);
        boolean applicant = applications.existsByJobIdAndCandidateId(jobId, candidateId);
        boolean contactShared = applicant || candidate.isContactVisible();
        if (!contactShared) {
            throw new ForbiddenException("This candidate has not consented to contact sharing");
        }
        if (saved.findByJobIdAndCandidateId(jobId, candidateId).isEmpty()) {
            upsertSaved(organizationId, jobId, candidateId, DiscoveryStage.CONTACTED, null);
        }
        audit.recordForOrganization(organizationId, currentUser.id(), "CANDIDATE_CONTACT_REVEALED", "JOB",
                jobId, "candidateId=" + candidateId + "; applicant=" + applicant);
        return new CandidateDiscoveryDtos.ContactRevealResponse(candidate.getId(), candidate.getName(),
                candidate.getEmail(), candidate.getPhone(), true,
                "Contact details released for this application. Do not use them for unrelated outreach.");
    }

    @Transactional
    public CandidateDiscoveryDtos.RefreshResponse refresh(UUID organizationId, UUID jobId) {
        Job job = requireJob(organizationId, jobId, OrganizationPermission.CANDIDATE_DISCOVER);
        int processed = matchingService.recalculateForJob(job.getId());
        return new CandidateDiscoveryDtos.RefreshResponse(job.getId(), processed);
    }

    // ------------------------------------------------------------------ helpers

    private Job requireJob(UUID organizationId, UUID jobId, OrganizationPermission permission) {
        access.requireAccess(organizationId, permission);
        return jobService.requireReadable(organizationId, jobId);
    }

    /** A candidate is discoverable when they applied to this job or have a match for it, and consented to visibility. */
    private CandidateProfile requireDiscoverableCandidate(UUID jobId, UUID candidateId) {
        boolean applicant = applications.existsByJobIdAndCandidateId(jobId, candidateId);
        CandidateMatch match = matches.findByCandidateIdAndJobId(candidateId, jobId).orElse(null);
        if (!applicant && match == null) {
            throw new ResourceNotFoundException("Candidate not found");
        }
        CandidateProfile candidate = candidates.findById(candidateId)
                .orElseThrow(() -> new ResourceNotFoundException("Candidate not found"));
        if (!applicant && !candidate.isVisibleToOrganizations()) {
            throw new ResourceNotFoundException("Candidate not found");
        }
        return candidate;
    }

    private SavedCandidate upsertSaved(UUID organizationId, UUID jobId, UUID candidateId, DiscoveryStage stage,
                                       String note) {
        SavedCandidate entry = saved.findByJobIdAndCandidateId(jobId, candidateId).orElseGet(() -> {
            SavedCandidate created = new SavedCandidate();
            created.setOrganizationId(organizationId);
            created.setJobId(jobId);
            created.setCandidateId(candidateId);
            created.setCreatedBy(currentUser.id());
            return created;
        });
        entry.setStage(stage);
        if (note != null) entry.setNote(note);
        return saved.save(entry);
    }

    private CandidateDiscoveryDtos.DiscoveryCandidateResponse toResponse(Job job, CandidateProfile candidate,
                                                                         CandidateMatch match, ApplicationRecord application,
                                                                         boolean applicant) {
        SavedCandidate entry = saved.findByJobIdAndCandidateId(job.getId(), candidate.getId()).orElse(null);
        return toResponse(job, candidate, match, application, applicant, entry);
    }

    private CandidateDiscoveryDtos.DiscoveryCandidateResponse toResponse(Job job, CandidateProfile candidate,
                                                                         CandidateMatch match, ApplicationRecord application,
                                                                         boolean applicant, SavedCandidate entry) {
        boolean contactShared = applicant || candidate.isContactVisible();
        return new CandidateDiscoveryDtos.DiscoveryCandidateResponse(
                candidate.getId(), candidate.getUserId(), candidate.getName(),
                contactShared ? candidate.getEmail() : null,
                contactShared ? candidate.getPhone() : null,
                candidate.getHeadline(), candidate.getSummary(), split(candidate.getSkillsCsv()),
                candidate.getYearsExperience(), candidate.getEducation(), candidate.getLocation(),
                candidate.getCurrentStatus(), candidate.getResumeUrl(), contactShared,
                match == null ? null : match.getMatchScore(),
                match == null ? null : match.getSkillScore(),
                match == null ? null : match.getEducationScore(),
                match == null ? null : match.getExperienceScore(),
                match == null ? null : match.getLocationScore(),
                match == null ? null : match.getQualificationScore(),
                match != null && match.isMandatoryRequirementsMet(),
                match == null ? List.of() : MatchingEngine.split(match.getMatchedSkills()),
                match == null ? List.of() : MatchingEngine.split(match.getMissingSkills()),
                match == null ? null : match.getAlgorithmVersion(),
                match == null ? null : match.getCalculatedAt(),
                application == null ? null : application.getId(),
                application == null ? null : application.getStatus(),
                entry == null ? null : entry.getStage(),
                entry == null ? null : entry.getNote());
    }

    private List<String> split(String pipeSeparated) {
        if (pipeSeparated == null || pipeSeparated.isBlank()) return List.of();
        return Arrays.stream(pipeSeparated.split("\\|")).map(String::trim).filter(s -> !s.isBlank()).toList();
    }
}
