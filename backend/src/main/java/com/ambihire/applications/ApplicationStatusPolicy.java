package com.ambihire.applications;

import com.ambihire.common.ApplicationStatus;
import java.util.EnumSet;
import java.util.Set;

public final class ApplicationStatusPolicy {
    private ApplicationStatusPolicy() {}

    public static boolean canTransition(ApplicationStatus current, ApplicationStatus next) {
        return allowedTransitions(current).contains(next);
    }

    public static Set<ApplicationStatus> allowedTransitions(ApplicationStatus current) {
        return switch (current) {
            case APPLIED -> EnumSet.of(ApplicationStatus.SCREENED, ApplicationStatus.SHORTLISTED,
                    ApplicationStatus.REJECTED, ApplicationStatus.WITHDRAWN);
            case SCREENED -> EnumSet.of(ApplicationStatus.SHORTLISTED, ApplicationStatus.INTERVIEW, ApplicationStatus.REJECTED);
            case SHORTLISTED -> EnumSet.of(ApplicationStatus.INTERVIEW, ApplicationStatus.REJECTED);
            case INTERVIEW -> EnumSet.of(ApplicationStatus.HIRED, ApplicationStatus.REJECTED);
            case HIRED, REJECTED, WITHDRAWN -> EnumSet.noneOf(ApplicationStatus.class);
        };
    }
}
