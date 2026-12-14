package com.ambihire.applications;

import com.ambihire.audit.AuditService;
import com.ambihire.candidates.CandidateProfile;
import com.ambihire.candidates.CandidateRepository;
import com.ambihire.common.ApplicationStatus;
import com.ambihire.common.BadRequestException;
import com.ambihire.common.ConflictException;
import com.ambihire.common.ForbiddenException;
import com.ambihire.common.PageResponse;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.jobs.Job;
import com.ambihire.jobs.JobRepository;
import com.ambihire.notifications.NotificationService;
import com.ambihire.organization.OrganizationAccessService;
import com.ambihire.organization.OrganizationContext;
import com.ambihire.organization.OrganizationPermission;
import com.ambihire.organization.OrganizationRepository;
import com.ambihire.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.UUID;

@Service
public class ApplicationService {
    private final ApplicationRepository applications;
    private final CandidateRepository candidates;
    private final JobRepository jobs;
    private final OrganizationRepository organizations;
    private final OrganizationAccessService access;
    private final CurrentUser currentUser;
    private final NotificationService notifications;
    private final AuditService audit;

    public ApplicationService(ApplicationRepository applications, CandidateRepository candidates,
                              JobRepository jobs, OrganizationRepository organizations,
                              OrganizationAccessService access,
                              CurrentUser currentUser, NotificationService notifications, AuditService audit) {
        this.applications = applications;
        this.candidates = candidates;
        this.jobs = jobs;
        this.organizations = organizations;
        this.access = access;
        this.currentUser = currentUser;
        this.notifications = notifications;
        this.audit = audit;
    }

    @Transactional
    public ApplicationDtos.ApplicationResponse create(ApplicationDtos.CreateApplicationRequest request) {
        if (!currentUser.hasRole("CANDIDATE")) throw new ForbiddenException("Only candidate accounts can apply for jobs");
        CandidateProfile candidate = candidates.findByUserId(currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Candidate profile not found"));
        Job job = jobs.findById(request.jobId()).filter(j -> !j.isDeleted() && j.getStatus() == com.ambihire.common.JobStatus.OPEN)
                .orElseThrow(() -> new ResourceNotFoundException("Published job not found"));
        boolean organisationCanPublish = organizations.findById(job.getOrganizationId())
                .map(org -> org.canPublishJobs())
                .orElse(false);
        if (!organisationCanPublish) {
            throw new ResourceNotFoundException("Published job not found");
        }
        if (applications.existsByJobIdAndCandidateId(job.getId(), candidate.getId())) {
            throw new ConflictException("You have already applied for this job");
        }
        ApplicationRecord application = new ApplicationRecord();
        application.setOrganizationId(job.getOrganizationId());
        application.setJobId(job.getId());
        application.setCandidateId(candidate.getId());
        application.setCoverLetter(request.coverLetter());
        application.setSource(request.source() == null ? "DIRECT" : request.source());
        application.setStatus(ApplicationStatus.APPLIED);
        application.setAppliedAt(Instant.now());
        application.setStatusUpdatedAt(Instant.now());
        application = applications.save(application);
        candidate.setCurrentStatus("APPLIED");
        candidates.save(candidate);
        notifications.create(job.getCreatedBy(), job.getOrganizationId(), "New application received",
                candidate.getName() + " applied for " + job.getTitle(), "NEW_APPLICATION", "APPLICATION", application.getId());
        audit.record("APPLICATION_CREATED", "APPLICATION", application.getId(), "Job " + job.getId());
        return toResponse(application);
    }

    @Transactional(readOnly = true)
    public PageResponse<ApplicationDtos.ApplicationResponse> list(int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "appliedAt"));
        Page<ApplicationRecord> result;
        if (currentUser.hasRole("CANDIDATE")) {
            UUID candidateId = candidates.findByUserId(currentUser.id())
                    .orElseThrow(() -> new ResourceNotFoundException("Candidate profile not found")).getId();
            result = applications.findByCandidateId(candidateId, pageable);
        } else if (currentUser.isPlatformAdmin()) {
            result = applications.findAll(pageable);
        } else {
            OrganizationContext organization = access.requireActiveOrganization(OrganizationPermission.ORGANIZATION_READ);
            result = applications.findByOrganizationId(organization.organizationId(), pageable);
        }
        return PageResponse.from(result.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public ApplicationDtos.ApplicationResponse get(UUID id) { return toResponse(requireAccessible(id)); }

    @Transactional(readOnly = true)
    public PageResponse<ApplicationDtos.ApplicationResponse> byJob(UUID jobId, int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "appliedAt"));
        Page<ApplicationRecord> result;
        if (currentUser.isPlatformAdmin()) {
            result = applications.findByJobId(jobId, pageable);
        } else {
            OrganizationContext organization = access.requireActiveOrganization(OrganizationPermission.CANDIDATE_DISCOVER);
            result = applications.findByJobIdAndOrganizationId(jobId, organization.organizationId(), pageable);
        }
        return PageResponse.from(result.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public PageResponse<ApplicationDtos.ApplicationResponse> byCandidate(UUID candidateId, int page, int size) {
        boolean self = candidates.findByUserId(currentUser.id()).map(c -> c.getId().equals(candidateId)).orElse(false);
        boolean platformAdmin = currentUser.isPlatformAdmin();
        UUID organizationId = null;
        if (!self && !platformAdmin) {
            OrganizationContext organization = access.requireActiveOrganization(OrganizationPermission.CANDIDATE_DISCOVER);
            organizationId = organization.organizationId();
            if (!applications.existsByCandidateIdAndOrganizationId(candidateId, organizationId)) {
                throw new ResourceNotFoundException("Candidate applications not found");
            }
        }
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "appliedAt"));
        Page<ApplicationRecord> result = self || platformAdmin ? applications.findByCandidateId(candidateId, pageable)
                : applications.findByCandidateIdAndOrganizationId(candidateId, organizationId, pageable);
        return PageResponse.from(result.map(this::toResponse));
    }

    @Transactional
    public ApplicationDtos.ApplicationResponse updateStatus(UUID id, ApplicationDtos.StatusUpdateRequest request) {
        ApplicationRecord application = requireStaffAccessible(id);
        if (application.getStatus() == request.status()) return toResponse(application);
        if (!ApplicationStatusPolicy.canTransition(application.getStatus(), request.status())) {
            throw new BadRequestException("Invalid application status transition: " + application.getStatus() + " -> " + request.status());
        }
        application.setStatus(request.status());
        application.setStatusUpdatedAt(Instant.now());
        application = applications.save(application);
        CandidateProfile candidate = candidates.findById(application.getCandidateId()).orElse(null);
        if (candidate != null) candidate.setCurrentStatus(request.status().name());
        if (candidate != null) candidates.save(candidate);
        if (candidate != null) notifications.create(candidate.getUserId(), application.getOrganizationId(),
                "Application status updated", "Your application status is now " + request.status().name(),
                "APPLICATION_STATUS", "APPLICATION", application.getId());
        audit.record("APPLICATION_STATUS_CHANGED", "APPLICATION", application.getId(), request.status().name());
        return toResponse(application);
    }

    @Transactional
    public void delete(UUID id) {
        ApplicationRecord application = requireAccessible(id);
        if (currentUser.hasRole("CANDIDATE")) {
            if (application.getStatus() == ApplicationStatus.HIRED || application.getStatus() == ApplicationStatus.REJECTED) {
                throw new BadRequestException("A completed application cannot be withdrawn");
            }
            application.setStatus(ApplicationStatus.WITHDRAWN);
            application.setStatusUpdatedAt(Instant.now());
            applications.save(application);
            candidates.findById(application.getCandidateId()).ifPresent(candidate ->
                    notifications.create(candidate.getUserId(), application.getOrganizationId(),
                            "Application withdrawn", "Your application has been withdrawn.",
                            "APPLICATION_STATUS", "APPLICATION", application.getId()));
            audit.record("APPLICATION_WITHDRAWN", "APPLICATION", id, "Candidate requested withdrawal");
            return;
        }
        // Staff deletion is tenant-scoped by requireAccessible; prefer status changes for normal workflow.
        applications.delete(application);
        audit.record("APPLICATION_DELETED", "APPLICATION", id, "Removed by recruitment staff");
    }

    public ApplicationRecord requireStaffAccessible(UUID id) {
        ApplicationRecord application = applications.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        if (currentUser.hasRole("CANDIDATE")) throw new ForbiddenException("Candidate cannot manage application status");
        if (!currentUser.isPlatformAdmin()) {
            OrganizationContext organization = access.requireActiveOrganization(OrganizationPermission.CANDIDATE_SHORTLIST);
            if (!application.getOrganizationId().equals(organization.organizationId())) {
                throw new ResourceNotFoundException("Application not found");
            }
        }
        return application;
    }

    public ApplicationRecord requireAccessible(UUID id) {
        ApplicationRecord application = applications.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        if (currentUser.hasRole("CANDIDATE")) {
            UUID own = candidates.findByUserId(currentUser.id()).map(CandidateProfile::getId)
                    .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
            if (!application.getCandidateId().equals(own)) throw new ResourceNotFoundException("Application not found");
        } else if (!currentUser.isPlatformAdmin()) {
            OrganizationContext organization = access.requireActiveOrganization(OrganizationPermission.ORGANIZATION_READ);
            if (!application.getOrganizationId().equals(organization.organizationId())) {
                throw new ResourceNotFoundException("Application not found");
            }
        }
        return application;
    }

    public ApplicationDtos.ApplicationResponse toResponse(ApplicationRecord a) {
        return new ApplicationDtos.ApplicationResponse(a.getId(), a.getOrganizationId(), a.getJobId(), a.getCandidateId(),
                a.getCoverLetter(), a.getSource(), a.getStatus(), a.getScreeningStatus(), a.getMatchScore(),
                a.getScreeningSummary(), a.getAppliedAt(), a.getStatusUpdatedAt());
    }

}
