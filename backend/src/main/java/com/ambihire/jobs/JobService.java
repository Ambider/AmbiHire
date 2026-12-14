package com.ambihire.jobs;

import com.ambihire.audit.AuditService;
import com.ambihire.common.BadRequestException;
import com.ambihire.common.ForbiddenException;
import com.ambihire.common.JobStatus;
import com.ambihire.common.PageResponse;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.common.TransactionEvents;
import com.ambihire.identity.User;
import com.ambihire.identity.UserRepository;
import com.ambihire.matching.MatchingService;
import com.ambihire.notifications.NotificationService;
import com.ambihire.organization.MembershipStatus;
import com.ambihire.organization.Organization;
import com.ambihire.organization.OrganizationAccessService;
import com.ambihire.organization.OrganizationContext;
import com.ambihire.organization.OrganizationMember;
import com.ambihire.organization.OrganizationMemberRepository;
import com.ambihire.organization.OrganizationPermission;
import com.ambihire.organization.OrganizationRepository;
import com.ambihire.organization.OrganizationRole;
import com.ambihire.organization.VerificationStatus;
import com.ambihire.security.CurrentUser;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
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
public class JobService {
    private final JobRepository jobs;
    private final JobAssignmentRepository assignments;
    private final OrganizationMemberRepository members;
    private final OrganizationRepository organizations;
    private final UserRepository users;
    private final OrganizationAccessService access;
    private final MatchingService matchingService;
    private final NotificationService notifications;
    private final CurrentUser currentUser;
    private final AuditService audit;

    public JobService(JobRepository jobs, JobAssignmentRepository assignments, OrganizationMemberRepository members,
                      OrganizationRepository organizations, UserRepository users, OrganizationAccessService access,
                      MatchingService matchingService, NotificationService notifications, CurrentUser currentUser,
                      AuditService audit) {
        this.jobs = jobs;
        this.assignments = assignments;
        this.members = members;
        this.organizations = organizations;
        this.users = users;
        this.access = access;
        this.matchingService = matchingService;
        this.notifications = notifications;
        this.currentUser = currentUser;
        this.audit = audit;
    }

    // ------------------------------------------------------------------ create / update

    @Transactional
    @CacheEvict(cacheNames = {"publishedJobs"}, allEntries = true)
    public JobDtos.JobResponse create(UUID organizationId, JobDtos.CreateJobRequest request) {
        OrganizationContext context = organizationId == null
                ? access.requireActiveOrganization(OrganizationPermission.JOB_MANAGE)
                : access.requireAccess(organizationId, OrganizationPermission.JOB_MANAGE);
        Organization organization = context.organization();
        if (organization.isSuspended()) {
            throw new ForbiddenException("Organisation is suspended and cannot create jobs");
        }
        Job job = new Job();
        job.setOrganizationId(organization.getId());
        job.setCreatedBy(context.userId());
        apply(job, request.title(), request.description(), request.requiredSkills(), request.mandatorySkills(),
                request.educationRequirement(), request.qualifications(), request.location(),
                request.employmentType(), request.experienceMin(), request.experienceMax(),
                request.salaryMin(), request.salaryMax(), request.currency());
        // The client can never choose the publication state of a new job.
        job.setStatus(JobStatus.DRAFT);
        job.setPublishedAt(null);
        job = jobs.save(job);
        if (context.role() == OrganizationRole.HIRING_MANAGER) {
            autoAssignCreator(job, context.userId());
        }
        audit.recordForOrganization(organization.getId(), context.userId(), "JOB_CREATED", "JOB", job.getId(), job.getTitle());
        return toResponse(job);
    }

    @Transactional
    @CacheEvict(cacheNames = {"publishedJobs"}, allEntries = true)
    public JobDtos.JobResponse update(UUID organizationId, UUID id, JobDtos.UpdateJobRequest request) {
        Job job = requireManageable(id, organizationId);
        boolean requirementsChanged = false;
        if (request.title() != null) job.setTitle(request.title().trim());
        if (request.description() != null) job.setDescription(request.description());
        if (request.requiredSkills() != null) {
            job.setRequiredSkills(joinSkills(request.requiredSkills()));
            requirementsChanged = true;
        }
        if (request.mandatorySkills() != null) {
            job.setMandatorySkills(joinSkills(request.mandatorySkills()));
            requirementsChanged = true;
        }
        if (request.educationRequirement() != null) {
            job.setEducationRequirement(request.educationRequirement());
            requirementsChanged = true;
        }
        if (request.qualifications() != null) {
            job.setQualifications(request.qualifications());
            requirementsChanged = true;
        }
        if (request.location() != null) {
            job.setLocation(request.location());
            requirementsChanged = true;
        }
        if (request.employmentType() != null) job.setEmploymentType(request.employmentType().toUpperCase());
        if (request.experienceMin() != null) {
            job.setExperienceMin(request.experienceMin());
            requirementsChanged = true;
        }
        if (request.experienceMax() != null) {
            job.setExperienceMax(request.experienceMax());
            requirementsChanged = true;
        }
        if (request.salaryMin() != null) job.setSalaryMin(request.salaryMin());
        if (request.salaryMax() != null) job.setSalaryMax(request.salaryMax());
        if (request.currency() != null) job.setCurrency(request.currency().toUpperCase());
        // request.status() is intentionally ignored: lifecycle changes go through publish/pause/close.
        job = jobs.save(job);
        audit.recordForOrganization(job.getOrganizationId(), currentUser.id(), "JOB_UPDATED", "JOB", job.getId(), job.getTitle());
        if (requirementsChanged) {
            UUID jobId = job.getId();
            TransactionEvents.afterCommit(() -> matchingService.requestJobMatching(jobId));
        }
        return toResponse(job);
    }

    // ------------------------------------------------------------------ lifecycle

    @Transactional
    @CacheEvict(cacheNames = {"publishedJobs"}, allEntries = true)
    public JobDtos.JobResponse publish(UUID organizationId, UUID id) {
        Job job = requireManageable(id, organizationId);
        Organization organization = access.requireAccess(job.getOrganizationId(), OrganizationPermission.JOB_MANAGE)
                .organization();
        if (!organization.canPublishJobs()) {
            if (organization.isSuspended()) {
                throw new ForbiddenException("Suspended organisations cannot publish jobs");
            }
            if (organization.getVerificationStatus() != VerificationStatus.VERIFIED) {
                throw new ForbiddenException("Organisation must be verified before publishing jobs");
            }
            throw new ForbiddenException("Organisation is not active and cannot publish jobs");
        }
        if (!JobStatusPolicy.canTransition(job.getStatus(), JobStatus.OPEN)) {
            throw new BadRequestException("Job cannot be published from status " + job.getStatus());
        }
        job.setStatus(JobStatus.OPEN);
        if (job.getPublishedAt() == null) job.setPublishedAt(Instant.now());
        job = jobs.save(job);
        audit.recordForOrganization(job.getOrganizationId(), currentUser.id(), "JOB_PUBLISHED", "JOB", job.getId(), job.getTitle());
        UUID jobId = job.getId();
        TransactionEvents.afterCommit(() -> matchingService.requestJobMatching(jobId));
        return toResponse(job);
    }

    @Transactional
    @CacheEvict(cacheNames = {"publishedJobs"}, allEntries = true)
    public JobDtos.JobResponse pause(UUID organizationId, UUID id) {
        return transition(organizationId, id, JobStatus.PAUSED, "JOB_PAUSED");
    }

    @Transactional
    @CacheEvict(cacheNames = {"publishedJobs"}, allEntries = true)
    public JobDtos.JobResponse close(UUID organizationId, UUID id) {
        return transition(organizationId, id, JobStatus.CLOSED, "JOB_CLOSED");
    }

    private JobDtos.JobResponse transition(UUID organizationId, UUID id, JobStatus target, String auditAction) {
        Job job = requireManageable(id, organizationId);
        if (!JobStatusPolicy.canTransition(job.getStatus(), target)) {
            throw new BadRequestException("Job cannot move from " + job.getStatus() + " to " + target);
        }
        job.setStatus(target);
        job = jobs.save(job);
        audit.recordForOrganization(job.getOrganizationId(), currentUser.id(), auditAction, "JOB", job.getId(), job.getTitle());
        return toResponse(job);
    }

    @Transactional
    @CacheEvict(cacheNames = {"publishedJobs"}, allEntries = true)
    public void archive(UUID organizationId, UUID id) {
        Job job = requireManageable(id, organizationId);
        job.setDeleted(true);
        job.setStatus(JobStatus.ARCHIVED);
        jobs.save(job);
        audit.recordForOrganization(job.getOrganizationId(), currentUser.id(), "JOB_ARCHIVED", "JOB", job.getId(), job.getTitle());
    }

    // ------------------------------------------------------------------ assignments

    @Transactional
    public JobDtos.JobAssignmentResponse assign(UUID organizationId, UUID jobId, UUID userId) {
        Job job = requireManageable(jobId, organizationId);
        OrganizationContext managerContext = access.requireAccess(job.getOrganizationId(), OrganizationPermission.JOB_ASSIGN);
        OrganizationMember membership = members
                .findByOrganizationIdAndUserIdAndStatus(job.getOrganizationId(), userId, MembershipStatus.ACTIVE)
                .orElseThrow(() -> new BadRequestException("Assigned user must be an active member of this organisation"));
        if (membership.getRole() != OrganizationRole.HIRING_MANAGER) {
            throw new BadRequestException(
                    "Only active HIRING_MANAGER members can be assigned to a job; OWNER and ADMIN already have organisation-wide job access");
        }
        if (assignments.existsByJobIdAndUserId(jobId, userId)) {
            throw new com.ambihire.common.ConflictException("User is already assigned to this job");
        }
        JobAssignment assignment = new JobAssignment();
        assignment.setOrganizationId(job.getOrganizationId());
        assignment.setJobId(jobId);
        assignment.setUserId(userId);
        assignment.setAssignedBy(managerContext.userId());
        assignment = assignments.save(assignment);
        User user = users.findById(userId).orElse(null);
        notifications.create(userId, job.getOrganizationId(), "Assigned to a job",
                "You have been assigned to " + job.getTitle(), "JOB_ASSIGNMENT", "JOB", jobId);
        audit.recordForOrganization(job.getOrganizationId(), managerContext.userId(), "JOB_ASSIGNED", "JOB", jobId,
                "userId=" + userId);
        return toAssignmentResponse(assignment, user);
    }

    @Transactional
    public void unassign(UUID organizationId, UUID jobId, UUID userId) {
        Job job = requireManageable(jobId, organizationId);
        access.requireAccess(job.getOrganizationId(), OrganizationPermission.JOB_ASSIGN);
        assignments.deleteByJobIdAndUserId(jobId, userId);
        audit.recordForOrganization(job.getOrganizationId(), currentUser.id(), "JOB_UNASSIGNED", "JOB", jobId,
                "userId=" + userId);
    }

    @Transactional(readOnly = true)
    public List<JobDtos.JobAssignmentResponse> assignments(UUID organizationId, UUID jobId) {
        Job job = requireAccessible(jobId);
        if (organizationId != null && !job.getOrganizationId().equals(organizationId)) {
            throw new ResourceNotFoundException("Job not found");
        }
        return assignments.findByJobIdAndOrganizationIdOrderByCreatedAtAsc(jobId, job.getOrganizationId()).stream()
                .map(a -> toAssignmentResponse(a, users.findById(a.getUserId()).orElse(null)))
                .toList();
    }

    private void autoAssignCreator(Job job, UUID creatorId) {
        if (assignments.existsByJobIdAndUserId(job.getId(), creatorId)) return;
        JobAssignment assignment = new JobAssignment();
        assignment.setOrganizationId(job.getOrganizationId());
        assignment.setJobId(job.getId());
        assignment.setUserId(creatorId);
        assignment.setAssignedBy(creatorId);
        assignments.save(assignment);
    }

    // ------------------------------------------------------------------ reads

    @Transactional(readOnly = true)
    public PageResponse<JobDtos.JobResponse> list(int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Job> result;
        if (currentUser.isPlatformAdmin()) {
            result = jobs.findAll(pageable);
        } else if (currentUser.isRecruitmentStaff() && currentUser.organizationId().isPresent()) {
            // An account can also hold a candidate profile; prefer the explicit active organisation context.
            OrganizationContext organization = access.requireActiveOrganization(OrganizationPermission.JOB_READ);
            result = organization.role() == OrganizationRole.HIRING_MANAGER
                    ? jobs.findAccessibleToMember(organization.organizationId(), currentUser.id(), pageable)
                    : jobs.findByOrganizationIdAndDeletedFalse(organization.organizationId(), pageable);
        } else if (currentUser.hasRole("CANDIDATE")) {
            // Candidate-facing listing must never expose jobs from unverified, suspended or inactive organisations.
            result = jobs.findPubliclyVisible(JobStatus.OPEN, VerificationStatus.VERIFIED, pageable);
        } else {
            OrganizationContext organization = access.requireActiveOrganization(OrganizationPermission.JOB_READ);
            result = organization.role() == OrganizationRole.HIRING_MANAGER
                    ? jobs.findAccessibleToMember(organization.organizationId(), currentUser.id(), pageable)
                    : jobs.findByOrganizationIdAndDeletedFalse(organization.organizationId(), pageable);
        }
        return PageResponse.from(result.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public PageResponse<JobDtos.JobResponse> listByOrganization(UUID organizationId, int page, int size) {
        OrganizationContext organization = access.requireAccess(organizationId, OrganizationPermission.JOB_READ);
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Job> result = organization.role() == OrganizationRole.HIRING_MANAGER
                ? jobs.findAccessibleToMember(organizationId, currentUser.id(), pageable)
                : jobs.findByOrganizationIdAndDeletedFalse(organizationId, pageable);
        return PageResponse.from(result.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "publishedJobs", key = "#page + ':' + #size")
    public PageResponse<JobDtos.JobResponse> published(int page, int size) {
        Page<Job> result = jobs.findPubliclyVisible(JobStatus.OPEN, VerificationStatus.VERIFIED,
                PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "publishedAt")));
        return PageResponse.from(result.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public JobDtos.JobResponse get(UUID id) { return toResponse(requireAccessible(id)); }

    @Transactional(readOnly = true)
    public JobDtos.JobResponse getScoped(UUID organizationId, UUID id) {
        return toResponse(requireReadable(organizationId, id));
    }

    /** Organisation-scoped read access used by discovery and other modules. */
    @Transactional(readOnly = true)
    public Job requireReadable(UUID organizationId, UUID id) {
        Job job = jobs.findById(id).filter(j -> !j.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        if (!job.getOrganizationId().equals(organizationId)) {
            throw new ResourceNotFoundException("Job not found");
        }
        OrganizationContext context = access.requireAccess(organizationId, OrganizationPermission.JOB_READ);
        assertAssignedIfHiringManager(job, context);
        return job;
    }

    // ------------------------------------------------------------------ authorization helpers

    /** Candidate-facing read: only OPEN jobs from verified, active organisations are visible. */
    public Job requireAccessible(UUID id) {
        Job job = jobs.findById(id).filter(j -> !j.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        if (currentUser.isPlatformAdmin()) return job;
        boolean activeOrganisationContext = currentUser.organizationId()
                .map(job.getOrganizationId()::equals).orElse(false);
        if (currentUser.isRecruitmentStaff() && activeOrganisationContext) {
            OrganizationContext context = access.requireAccess(job.getOrganizationId(), OrganizationPermission.JOB_READ);
            assertAssignedIfHiringManager(job, context);
            return job;
        }
        if (currentUser.hasRole("CANDIDATE")) {
            Organization organization = organizations.findById(job.getOrganizationId())
                    .orElseThrow(() -> new ResourceNotFoundException("Job not found"));
            if (job.getStatus() != JobStatus.OPEN || !organization.canPublishJobs()) {
                throw new ResourceNotFoundException("Job not found");
            }
            return job;
        }
        OrganizationContext context = access.requireAccess(job.getOrganizationId(), OrganizationPermission.JOB_READ);
        assertAssignedIfHiringManager(job, context);
        return job;
    }

    /** Manage access: requires JOB_MANAGE and, for HIRING_MANAGER, creator/assignment scope. */
    public Job requireManageable(UUID id, UUID organizationId) {
        Job job = jobs.findById(id).filter(j -> !j.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        if (organizationId != null && !job.getOrganizationId().equals(organizationId)) {
            throw new ResourceNotFoundException("Job not found");
        }
        OrganizationContext context = access.requireAccess(job.getOrganizationId(), OrganizationPermission.JOB_MANAGE);
        assertAssignedIfHiringManager(job, context);
        return job;
    }

    private void assertAssignedIfHiringManager(Job job, OrganizationContext context) {
        if (context.role() != OrganizationRole.HIRING_MANAGER) return;
        boolean creator = job.getCreatedBy().equals(context.userId());
        boolean assigned = assignments.existsByJobIdAndUserId(job.getId(), context.userId());
        if (!creator && !assigned) {
            throw new ForbiddenException("You are not assigned to this job");
        }
    }

    // ------------------------------------------------------------------ mapping

    public JobDtos.JobResponse toResponse(Job job) {
        return new JobDtos.JobResponse(job.getId(), job.getOrganizationId(), job.getCreatedBy(), job.getTitle(),
                job.getDescription(), split(job.getRequiredSkills()), split(job.getMandatorySkills()),
                job.getEducationRequirement(), job.getQualifications(), job.getLocation(), job.getEmploymentType(),
                job.getExperienceMin(), job.getExperienceMax(), job.getSalaryMin(), job.getSalaryMax(),
                job.getCurrency(), job.getStatus(), job.getPublishedAt(), job.getCreatedAt());
    }

    private JobDtos.JobAssignmentResponse toAssignmentResponse(JobAssignment assignment, User user) {
        return new JobDtos.JobAssignmentResponse(assignment.getId(), assignment.getJobId(), assignment.getUserId(),
                user == null ? null : user.getName(), user == null ? null : user.getEmail(), assignment.getCreatedAt());
    }

    private void apply(Job job, String title, String description, List<String> requiredSkills,
                       List<String> mandatorySkills, String educationRequirement, String qualifications,
                       String location, String employmentType, Integer experienceMin, Integer experienceMax,
                       java.math.BigDecimal salaryMin, java.math.BigDecimal salaryMax, String currency) {
        job.setTitle(title.trim());
        job.setDescription(description);
        job.setRequiredSkills(joinSkills(requiredSkills));
        job.setMandatorySkills(joinSkills(mandatorySkills));
        job.setEducationRequirement(educationRequirement);
        job.setQualifications(qualifications);
        job.setLocation(location);
        job.setEmploymentType(employmentType == null ? "FULL_TIME" : employmentType.toUpperCase());
        job.setExperienceMin(experienceMin);
        job.setExperienceMax(experienceMax);
        job.setSalaryMin(salaryMin);
        job.setSalaryMax(salaryMax);
        job.setCurrency(currency == null ? "INR" : currency.toUpperCase());
    }

    private List<String> split(String value) {
        if (value == null || value.isBlank()) return List.of();
        return Arrays.stream(value.split("\\|")).filter(s -> !s.isBlank()).toList();
    }

    private String joinSkills(List<String> skills) {
        if (skills == null || skills.isEmpty()) return "";
        return skills.stream().map(String::trim).filter(s -> !s.isBlank()).distinct().reduce((a, b) -> a + "|" + b).orElse("");
    }
}
