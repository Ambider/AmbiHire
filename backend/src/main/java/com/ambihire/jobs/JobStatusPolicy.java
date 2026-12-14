package com.ambihire.jobs;

import com.ambihire.common.JobStatus;

import java.util.EnumSet;
import java.util.Set;

/** Job lifecycle transitions. Publishing is gated separately by organisation verification. */
public final class JobStatusPolicy {
    private JobStatusPolicy() {}

    public static boolean canTransition(JobStatus current, JobStatus next) {
        if (current == next) return true;
        return allowed(current).contains(next);
    }

    public static Set<JobStatus> allowed(JobStatus current) {
        return switch (current) {
            case DRAFT -> EnumSet.of(JobStatus.OPEN, JobStatus.ARCHIVED);
            case OPEN -> EnumSet.of(JobStatus.PAUSED, JobStatus.CLOSED, JobStatus.ARCHIVED);
            case PAUSED -> EnumSet.of(JobStatus.OPEN, JobStatus.CLOSED, JobStatus.ARCHIVED);
            case CLOSED -> EnumSet.of(JobStatus.OPEN, JobStatus.ARCHIVED);
            case ARCHIVED -> EnumSet.noneOf(JobStatus.class);
        };
    }
}
