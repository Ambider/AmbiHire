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

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(String action, String resourceType, UUID resourceId, String details) {
        AuditLog log = new AuditLog();
        try {
            log.setActorUserId(currentUser.id());
            log.setOrganizationId(currentUser.organizationId().orElse(null));
        } catch (RuntimeException ignored) {
            // Some audit events may originate from public onboarding flows.
        }
        log.setAction(action);
        log.setResourceType(resourceType);
        log.setResourceId(resourceId == null ? null : resourceId.toString());
        log.setDetails(details);
        repository.save(log);
    }
}
