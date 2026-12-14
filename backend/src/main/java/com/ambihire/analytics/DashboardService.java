package com.ambihire.analytics;

import com.ambihire.applications.ApplicationRepository;
import com.ambihire.common.ApplicationStatus;
import com.ambihire.common.JobStatus;
import com.ambihire.interviews.InterviewRepository;
import com.ambihire.jobs.JobRepository;
import com.ambihire.notifications.NotificationRepository;
import com.ambihire.organization.OrganizationAccessService;
import com.ambihire.organization.OrganizationPermission;
import com.ambihire.security.CurrentUser;
import org.springframework.stereotype.Service;

import java.util.UUID;

@Service
public class DashboardService {
    private final ApplicationRepository applications;
    private final JobRepository jobs;
    private final InterviewRepository interviews;
    private final NotificationRepository notifications;
    private final OrganizationAccessService access;
    private final CurrentUser currentUser;

    public DashboardService(ApplicationRepository applications, JobRepository jobs, InterviewRepository interviews,
                            NotificationRepository notifications, OrganizationAccessService access,
                            CurrentUser currentUser) {
        this.applications = applications; this.jobs = jobs; this.interviews = interviews;
        this.notifications = notifications; this.access = access; this.currentUser = currentUser;
    }

    public DashboardResponse stats() {
        boolean platformAdmin = currentUser.isPlatformAdmin();
        UUID org = platformAdmin ? null
                : access.requireActiveOrganization(OrganizationPermission.ORGANIZATION_READ).organizationId();
        long openJobs = platformAdmin ? jobs.countByStatusAndDeletedFalse(JobStatus.OPEN)
                : jobs.countByOrganizationIdAndStatusAndDeletedFalse(org, JobStatus.OPEN);
        long draftJobs = platformAdmin ? jobs.countByStatusAndDeletedFalse(JobStatus.DRAFT)
                : jobs.countByOrganizationIdAndStatusAndDeletedFalse(org, JobStatus.DRAFT);
        long closedJobs = platformAdmin ? jobs.countByStatusAndDeletedFalse(JobStatus.CLOSED)
                : jobs.countByOrganizationIdAndStatusAndDeletedFalse(org, JobStatus.CLOSED);
        long totalApplications = platformAdmin ? applications.count() : applications.countByOrganizationId(org);
        return new DashboardResponse(
                openJobs + draftJobs + closedJobs,
                openJobs,
                totalApplications,
                countApplicationStatus(org, ApplicationStatus.APPLIED, platformAdmin),
                countApplicationStatus(org, ApplicationStatus.SCREENED, platformAdmin),
                countApplicationStatus(org, ApplicationStatus.SHORTLISTED, platformAdmin),
                countApplicationStatus(org, ApplicationStatus.INTERVIEW, platformAdmin),
                countApplicationStatus(org, ApplicationStatus.HIRED, platformAdmin),
                countApplicationStatus(org, ApplicationStatus.REJECTED, platformAdmin),
                platformAdmin ? interviews.countByStatus(com.ambihire.common.InterviewStatus.SCHEDULED)
                        : interviews.countByOrganizationIdAndStatus(org, com.ambihire.common.InterviewStatus.SCHEDULED),
                notifications.countByRecipientUserIdAndReadAtIsNull(currentUser.id()));
    }

    private long countApplicationStatus(UUID organizationId, ApplicationStatus status, boolean platformAdmin) {
        return platformAdmin ? applications.countByStatus(status) : applications.countByOrganizationIdAndStatus(organizationId, status);
    }
}
