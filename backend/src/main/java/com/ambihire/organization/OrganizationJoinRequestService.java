package com.ambihire.organization;

import com.ambihire.audit.AuditService;
import com.ambihire.common.BadRequestException;
import com.ambihire.common.ConflictException;
import com.ambihire.common.ForbiddenException;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.identity.UserRepository;
import com.ambihire.notifications.NotificationService;
import com.ambihire.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Instant;
import java.util.Locale;
import java.util.UUID;

/**
 * Request-to-join onboarding. Approval always creates a HIRING_MANAGER membership; a user can
 * never self-assign OWNER or ADMIN.
 */
@Service
public class OrganizationJoinRequestService {
    private final OrganizationJoinRequestRepository requests;
    private final OrganizationMemberRepository members;
    private final OrganizationRepository organizations;
    private final OrganizationAccessService access;
    private final UserRepository users;
    private final NotificationService notifications;
    private final AuditService audit;
    private final CurrentUser currentUser;

    public OrganizationJoinRequestService(OrganizationJoinRequestRepository requests,
                                          OrganizationMemberRepository members,
                                          OrganizationRepository organizations,
                                          OrganizationAccessService access, UserRepository users,
                                          NotificationService notifications, AuditService audit,
                                          CurrentUser currentUser) {
        this.requests = requests;
        this.members = members;
        this.organizations = organizations;
        this.access = access;
        this.users = users;
        this.notifications = notifications;
        this.audit = audit;
        this.currentUser = currentUser;
    }

    @Transactional
    public OrganizationDtos.JoinRequestResponse create(UUID organizationId,
                                                       OrganizationDtos.CreateJoinRequestRequest request) {
        UUID userId = currentUser.id();
        Organization organization = organizations.findById(organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Organisation not found"));
        if (organization.isSuspended()) throw new ForbiddenException("Organisation is suspended");
        if (members.existsByOrganizationIdAndUserIdAndStatus(organizationId, userId, MembershipStatus.ACTIVE)) {
            throw new ConflictException("You are already a member of this organisation");
        }
        OrganizationJoinRequest joinRequest = requests.findByOrganizationIdAndUserId(organizationId, userId)
                .orElseGet(() -> {
                    OrganizationJoinRequest created = new OrganizationJoinRequest();
                    created.setOrganizationId(organizationId);
                    created.setUserId(userId);
                    return created;
                });
        if (joinRequest.getStatus() == JoinRequestStatus.PENDING) {
            throw new ConflictException("You already have a pending request for this organisation");
        }
        joinRequest.setMessage(request == null ? null : request.message());
        joinRequest.setStatus(JoinRequestStatus.PENDING);
        joinRequest.setReviewedBy(null);
        joinRequest.setReviewedAt(null);
        joinRequest = requests.save(joinRequest);
        audit.recordForOrganization(organizationId, userId, "ORGANIZATION_JOIN_REQUESTED",
                "ORGANIZATION_JOIN_REQUEST", joinRequest.getId(), null);
        return toResponse(joinRequest);
    }

    @Transactional(readOnly = true)
    public Page<OrganizationDtos.JoinRequestResponse> list(UUID organizationId, int page, int size) {
        access.requireAccess(organizationId, OrganizationPermission.MEMBER_MANAGE);
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        return requests.findByOrganizationIdOrderByCreatedAtDesc(organizationId, pageable).map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public Page<OrganizationDtos.JoinRequestResponse> mine(int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        return requests.findByUserIdOrderByCreatedAtDesc(currentUser.id(), pageable).map(this::toResponse);
    }

    @Transactional
    public OrganizationDtos.JoinRequestResponse review(UUID organizationId, UUID requestId,
                                                       OrganizationDtos.ReviewJoinRequest request) {
        OrganizationContext context = access.requireAccess(organizationId, OrganizationPermission.MEMBER_MANAGE);
        if (context.role() != OrganizationRole.OWNER && context.role() != OrganizationRole.ADMIN) {
            throw new ForbiddenException("Only organisation owners and admins can review join requests");
        }
        OrganizationJoinRequest joinRequest = requests.findByIdAndOrganizationId(requestId, organizationId)
                .orElseThrow(() -> new ResourceNotFoundException("Join request not found"));
        if (joinRequest.getStatus() != JoinRequestStatus.PENDING) {
            throw new BadRequestException("Join request has already been reviewed");
        }
        String decision = request.decision().trim().toUpperCase(Locale.ROOT);
        if (!decision.equals("APPROVE") && !decision.equals("REJECT")) {
            throw new BadRequestException("Decision must be APPROVE or REJECT");
        }
        if (decision.equals("APPROVE")) {
            Organization organization = organizations.findById(organizationId)
                    .orElseThrow(() -> new ResourceNotFoundException("Organisation not found"));
            if (organization.isSuspended()) throw new ForbiddenException("Organisation is suspended");
            UUID requestingUserId = joinRequest.getUserId();
            OrganizationMember membership = members.findByOrganizationIdAndUserId(organizationId, requestingUserId)
                    .orElseGet(() -> {
                        OrganizationMember created = new OrganizationMember();
                        created.setOrganizationId(organizationId);
                        created.setUserId(requestingUserId);
                        return created;
                    });
            membership.setRole(OrganizationRole.HIRING_MANAGER);
            membership.setStatus(MembershipStatus.ACTIVE);
            if (membership.getJoinedAt() == null) membership.setJoinedAt(Instant.now());
            members.save(membership);
            joinRequest.setStatus(JoinRequestStatus.APPROVED);
        } else {
            joinRequest.setStatus(JoinRequestStatus.REJECTED);
        }
        joinRequest.setReviewedBy(context.userId());
        joinRequest.setReviewedAt(Instant.now());
        joinRequest = requests.save(joinRequest);

        notifications.create(joinRequest.getUserId(), organizationId,
                "Join request " + joinRequest.getStatus().name().toLowerCase(Locale.ROOT),
                decision.equals("APPROVE")
                        ? "Your request to join the organisation was approved as HIRING_MANAGER."
                        : "Your request to join the organisation was rejected.",
                "ORGANIZATION_JOIN_REQUEST", "ORGANIZATION", organizationId);
        audit.recordForOrganization(organizationId, context.userId(), "ORGANIZATION_JOIN_REQUEST_REVIEWED",
                "ORGANIZATION_JOIN_REQUEST", joinRequest.getId(), decision);
        return toResponse(joinRequest);
    }

    private OrganizationDtos.JoinRequestResponse toResponse(OrganizationJoinRequest joinRequest) {
        var user = users.findById(joinRequest.getUserId()).orElse(null);
        return new OrganizationDtos.JoinRequestResponse(joinRequest.getId(), joinRequest.getOrganizationId(),
                joinRequest.getUserId(), user == null ? null : user.getName(),
                user == null ? null : user.getEmail(), joinRequest.getMessage(), joinRequest.getStatus(),
                joinRequest.getReviewedAt(), joinRequest.getCreatedAt());
    }
}
