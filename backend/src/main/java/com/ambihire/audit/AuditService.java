package com.ambihire.audit;

import com.ambihire.security.CurrentUser;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

@Service
public class AuditService {
    private final AuditLogRepository repository;
    private final CurrentUser currentUser;

    public AuditService(AuditLogRepository repository, CurrentUser currentUser) {
        this.repository = repository;
        this.currentUser = currentUser;
    }

    /** Audit an action against the caller's active organisation context. */
    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(String action, String resourceType, UUID resourceId, String details) {
        UUID actor = null;
        UUID organizationId = null;
        try {
            actor = currentUser.id();
            organizationId = currentUser.organizationId().orElse(null);
        } catch (RuntimeException ignored) {
            // Some audit events originate from public onboarding flows.
        }
        persist(organizationId, actor, action, resourceType, resourceId, details);
    }

    /**
     * Audit an action against an explicit organisation and actor. Used for public registration,
     * platform-admin verification decisions and job-queue processing where no request context exists.
     */
    @Transactional(propagation = Propagation.REQUIRED)
    public void recordForOrganization(UUID organizationId, UUID actorUserId, String action,
                                      String resourceType, UUID resourceId, String details) {
        persist(organizationId, actorUserId, action, resourceType, resourceId, details);
    }

    private void persist(UUID organizationId, UUID actor, String action, String resourceType,
                         UUID resourceId, String details) {
        AuditLog log = new AuditLog();
        log.setActorUserId(actor);
        log.setOrganizationId(organizationId);
        log.setAction(action);
        log.setResourceType(resourceType);
        log.setResourceId(resourceId == null ? null : resourceId.toString());
        log.setDetails(details);
        repository.save(log);
    }
}
