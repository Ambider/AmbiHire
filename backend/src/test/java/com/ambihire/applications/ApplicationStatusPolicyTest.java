package com.ambihire.applications;

import com.ambihire.common.ApplicationStatus;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ApplicationStatusPolicyTest {
    @Test
    void appliedCanBeScreenedOrWithdrawn() {
        assertTrue(ApplicationStatusPolicy.canTransition(ApplicationStatus.APPLIED, ApplicationStatus.SCREENED));
        assertTrue(ApplicationStatusPolicy.canTransition(ApplicationStatus.APPLIED, ApplicationStatus.WITHDRAWN));
        assertFalse(ApplicationStatusPolicy.canTransition(ApplicationStatus.APPLIED, ApplicationStatus.HIRED));
    }

    @Test
    void shortlistedCanMoveToInterviewOrRejected() {
        assertTrue(ApplicationStatusPolicy.canTransition(ApplicationStatus.SHORTLISTED, ApplicationStatus.INTERVIEW));
        assertTrue(ApplicationStatusPolicy.canTransition(ApplicationStatus.SHORTLISTED, ApplicationStatus.REJECTED));
        assertFalse(ApplicationStatusPolicy.canTransition(ApplicationStatus.SHORTLISTED, ApplicationStatus.APPLIED));
    }

    @Test
    void terminalStatusesCannotTransition() {
        for (ApplicationStatus status : new ApplicationStatus[]{ApplicationStatus.HIRED, ApplicationStatus.REJECTED, ApplicationStatus.WITHDRAWN}) {
            assertTrue(ApplicationStatusPolicy.allowedTransitions(status).isEmpty());
        }
    }
}
