package com.ambihire.analytics;

import java.io.Serializable;

public record DashboardResponse(long totalJobs, long openJobs, long totalApplications,
                                long applied, long screened, long shortlisted,
                                long interview, long hired, long rejected,
                                long scheduledInterviews, long unreadNotifications) implements Serializable {}
