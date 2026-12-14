package com.ambihire.matching;

import com.ambihire.audit.AuditService;
import com.ambihire.candidates.CandidateProfile;
import com.ambihire.candidates.CandidateRepository;
import com.ambihire.common.JobStatus;
import com.ambihire.config.RabbitConfig;
import com.ambihire.jobs.Job;
import com.ambihire.jobs.JobRepository;
import com.ambihire.notifications.NotificationService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.AmqpException;
import org.springframework.amqp.rabbit.core.RabbitTemplate;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Idempotent candidate/job matching. Recalculation is published to RabbitMQ so publishing a job
 * never blocks on ranking thousands of profiles. A manual synchronous refresh endpoint exists for
 * operators when the broker is unavailable.
 */
@Service
public class MatchingService {
    private static final Logger log = LoggerFactory.getLogger(MatchingService.class);
    private static final int BATCH = 200;

    private final JobRepository jobs;
    private final CandidateRepository candidates;
    private final CandidateMatchRepository matches;
    private final MatchingEngine engine;
    private final RabbitTemplate rabbitTemplate;
    private final AuditService audit;
    private final NotificationService notifications;

    @Value("${ambihire.matching.max-candidates-per-job:5000}") private int maxCandidatesPerJob;
    @Value("${ambihire.matching.max-jobs-per-candidate:1000}") private int maxJobsPerCandidate;

    public MatchingService(JobRepository jobs, CandidateRepository candidates, CandidateMatchRepository matches,
                           MatchingEngine engine, RabbitTemplate rabbitTemplate, AuditService audit,
                           NotificationService notifications) {
        this.jobs = jobs;
        this.candidates = candidates;
        this.matches = matches;
        this.engine = engine;
        this.rabbitTemplate = rabbitTemplate;
        this.audit = audit;
        this.notifications = notifications;
    }

    /** Best-effort enqueue. A broker outage must never fail job publishing. */
    public void requestJobMatching(UUID jobId) {
        publish("JOB:" + jobId);
    }

    public void requestCandidateMatching(UUID candidateId) {
        publish("CANDIDATE:" + candidateId);
    }

    private void publish(String payload) {
        try {
            rabbitTemplate.convertAndSend(RabbitConfig.SCREENING_EXCHANGE, RabbitConfig.MATCHING_ROUTING_KEY, payload);
        } catch (AmqpException ex) {
            log.warn("Matching event could not be queued ({}); use the manual refresh endpoint if this persists", ex.getMessage());
        }
    }

    @Transactional
    public int recalculateForJob(UUID jobId) {
        Job job = jobs.findById(jobId).filter(j -> !j.isDeleted()).orElse(null);
        if (job == null) return 0;
        int processed = 0;
        int page = 0;
        while (processed < maxCandidatesPerJob) {
            Page<CandidateProfile> batch = candidates.findByVisibleToOrganizationsTrue(
                    PageRequest.of(page, BATCH));
            if (batch.isEmpty()) break;
            for (CandidateProfile candidate : batch.getContent()) {
                upsert(job, candidate);
                processed++;
                if (processed >= maxCandidatesPerJob) break;
            }
            if (!batch.hasNext()) break;
            page++;
        }
        if (processed >= maxCandidatesPerJob) {
            log.warn("Matching for job {} stopped at the configured cap of {} candidates", jobId, maxCandidatesPerJob);
        }
        audit.recordForOrganization(job.getOrganizationId(), null, "CANDIDATE_MATCHING_COMPLETED",
                "JOB", jobId, "candidates=" + processed);
        if (job.getCreatedBy() != null && processed > 0) {
            notifications.create(job.getCreatedBy(), job.getOrganizationId(), "Candidate matching updated",
                    processed + " candidate matches recalculated for " + job.getTitle(),
                    "CANDIDATE_MATCHING", "JOB", jobId);
        }
        return processed;
    }

    @Transactional
    public int recalculateForCandidate(UUID candidateId) {
        CandidateProfile candidate = candidates.findById(candidateId).orElse(null);
        if (candidate == null) return 0;
        if (!candidate.isVisibleToOrganizations()) {
            matches.deleteByCandidateId(candidateId);
            return 0;
        }
        List<Job> activeJobs = jobs.findByDeletedFalseAndStatusIn(List.of(JobStatus.OPEN, JobStatus.PAUSED));
        int processed = 0;
        for (Job job : activeJobs) {
            if (processed >= maxJobsPerCandidate) break;
            upsert(job, candidate);
            processed++;
        }
        return processed;
    }

    private void upsert(Job job, CandidateProfile candidate) {
        MatchingEngine.MatchResult result = engine.score(job, candidate);
        CandidateMatch match = matches.findByCandidateIdAndJobId(candidate.getId(), job.getId())
                .orElseGet(CandidateMatch::new);
        match.setOrganizationId(job.getOrganizationId());
        match.setCandidateId(candidate.getId());
        match.setJobId(job.getId());
        match.setMatchScore(result.matchScore());
        match.setSkillScore(result.skillScore());
        match.setEducationScore(result.educationScore());
        match.setExperienceScore(result.experienceScore());
        match.setLocationScore(result.locationScore());
        match.setQualificationScore(result.qualificationScore());
        match.setMatchedSkills(result.matchedSkillsCsv());
        match.setMissingSkills(result.missingSkillsCsv());
        match.setMandatoryRequirementsMet(result.mandatoryRequirementsMet());
        match.setAlgorithmVersion(result.algorithmVersion());
        match.setCalculatedAt(Instant.now());
        matches.save(match);
    }
}
