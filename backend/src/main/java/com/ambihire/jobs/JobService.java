package com.ambihire.jobs;

import com.ambihire.audit.AuditService;
import com.ambihire.common.JobStatus;
import com.ambihire.common.PageResponse;
import com.ambihire.common.ResourceNotFoundException;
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
    private final CurrentUser currentUser;
    private final AuditService audit;

    public JobService(JobRepository jobs, CurrentUser currentUser, AuditService audit) {
        this.jobs = jobs;
        this.currentUser = currentUser;
        this.audit = audit;
    }

    @Transactional
    @CacheEvict(cacheNames = {"publishedJobs"}, allEntries = true)
    public JobDtos.JobResponse create(JobDtos.CreateJobRequest request) {
        UUID orgId = currentUser.requireOrganizationId();
        Job job = new Job();
        job.setOrganizationId(orgId);
        job.setCreatedBy(currentUser.id());
        job.setTitle(request.title().trim());
        job.setDescription(request.description());
        job.setRequiredSkills(joinSkills(request.requiredSkills()));
        job.setLocation(request.location());
        job.setEmploymentType(request.employmentType() == null ? "FULL_TIME" : request.employmentType().toUpperCase());
        job.setExperienceMin(request.experienceMin());
        job.setExperienceMax(request.experienceMax());
        job.setSalaryMin(request.salaryMin());
        job.setSalaryMax(request.salaryMax());
        job.setCurrency(request.currency() == null ? "INR" : request.currency().toUpperCase());
        JobStatus status = request.status() == null ? JobStatus.DRAFT : request.status();
        job.setStatus(status);
        if (status == JobStatus.OPEN) job.setPublishedAt(Instant.now());
        job = jobs.save(job);
        audit.record("JOB_CREATED", "JOB", job.getId(), job.getTitle());
        return toResponse(job);
    }

    @Transactional(readOnly = true)
    public PageResponse<JobDtos.JobResponse> list(int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Job> result;
        boolean superAdmin = currentUser.hasRole("SUPER_ADMIN");
        UUID orgId = currentUser.organizationId().orElse(null);
        if (currentUser.hasRole("CANDIDATE") || orgId == null) {
            result = jobs.findByStatusAndDeletedFalse(JobStatus.OPEN, pageable);
        } else if (superAdmin) {
            result = jobs.findAll(pageable);
        } else {
            result = jobs.findByOrganizationIdAndDeletedFalse(orgId, pageable);
        }
        return PageResponse.from(result.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    @Cacheable(cacheNames = "publishedJobs", key = "#page + ':' + #size")
    public PageResponse<JobDtos.JobResponse> published(int page, int size) {
        Page<Job> result = jobs.findByStatusAndDeletedFalse(JobStatus.OPEN,
                PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "publishedAt")));
        return PageResponse.from(result.map(this::toResponse));
    }

    @Transactional(readOnly = true)
    public JobDtos.JobResponse get(UUID id) { return toResponse(requireAccessible(id)); }

    @Transactional
    @CacheEvict(cacheNames = {"publishedJobs"}, allEntries = true)
    public JobDtos.JobResponse update(UUID id, JobDtos.UpdateJobRequest request) {
        Job job = requireAccessible(id);
        if (request.title() != null) job.setTitle(request.title().trim());
        if (request.description() != null) job.setDescription(request.description());
        if (request.requiredSkills() != null) job.setRequiredSkills(joinSkills(request.requiredSkills()));
        if (request.location() != null) job.setLocation(request.location());
        if (request.employmentType() != null) job.setEmploymentType(request.employmentType().toUpperCase());
        if (request.experienceMin() != null) job.setExperienceMin(request.experienceMin());
        if (request.experienceMax() != null) job.setExperienceMax(request.experienceMax());
        if (request.salaryMin() != null) job.setSalaryMin(request.salaryMin());
        if (request.salaryMax() != null) job.setSalaryMax(request.salaryMax());
        if (request.currency() != null) job.setCurrency(request.currency().toUpperCase());
        if (request.status() != null) {
            job.setStatus(request.status());
            if (request.status() == JobStatus.OPEN && job.getPublishedAt() == null) job.setPublishedAt(Instant.now());
        }
        job = jobs.save(job);
        audit.record("JOB_UPDATED", "JOB", job.getId(), job.getTitle());
        return toResponse(job);
    }

    @Transactional
    @CacheEvict(cacheNames = {"publishedJobs"}, allEntries = true)
    public void delete(UUID id) {
        Job job = requireAccessible(id);
        job.setDeleted(true);
        job.setStatus(JobStatus.ARCHIVED);
        jobs.save(job);
        audit.record("JOB_ARCHIVED", "JOB", job.getId(), job.getTitle());
    }

    public Job requireAccessible(UUID id) {
        Job job = jobs.findById(id).filter(j -> !j.isDeleted())
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        if (!currentUser.hasRole("SUPER_ADMIN") && !currentUser.hasRole("CANDIDATE")
                && !job.getOrganizationId().equals(currentUser.requireOrganizationId())) {
            throw new ResourceNotFoundException("Job not found");
        }
        if (currentUser.hasRole("CANDIDATE") && job.getStatus() != JobStatus.OPEN) {
            throw new ResourceNotFoundException("Job not found");
        }
        return job;
    }

    public JobDtos.JobResponse toResponse(Job job) {
        List<String> skills = job.getRequiredSkills() == null || job.getRequiredSkills().isBlank()
                ? List.of() : Arrays.stream(job.getRequiredSkills().split("\\|"))
                .filter(s -> !s.isBlank()).toList();
        return new JobDtos.JobResponse(job.getId(), job.getOrganizationId(), job.getCreatedBy(), job.getTitle(),
                job.getDescription(), skills, job.getLocation(), job.getEmploymentType(), job.getExperienceMin(),
                job.getExperienceMax(), job.getSalaryMin(), job.getSalaryMax(), job.getCurrency(), job.getStatus(),
                job.getPublishedAt(), job.getCreatedAt());
    }

    private String joinSkills(List<String> skills) {
        if (skills == null || skills.isEmpty()) return "";
        return skills.stream().map(String::trim).filter(s -> !s.isBlank()).distinct().reduce((a, b) -> a + "|" + b).orElse("");
    }
}
