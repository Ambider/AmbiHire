package com.ambihire.identity;

import com.ambihire.audit.AuditService;
import com.ambihire.common.BadRequestException;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.common.Role;
import com.ambihire.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.UUID;

@Service
public class UserAdminService {
    private final UserRepository users;
    private final RefreshTokenRepository refreshTokens;
    private final CurrentUser currentUser;
    private final AuditService audit;

    public UserAdminService(UserRepository users, RefreshTokenRepository refreshTokens,
                            CurrentUser currentUser, AuditService audit) {
        this.users = users;
        this.refreshTokens = refreshTokens;
        this.currentUser = currentUser;
        this.audit = audit;
    }

    @Transactional(readOnly = true)
    public Page<UserAdminDtos.UserResponse> list(UUID organizationId, int page, int size) {
        PageRequest pageable = PageRequest.of(Math.max(0, page), Math.min(Math.max(1, size), 100),
                Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<User> usersPage = organizationId == null ? users.findAll(pageable)
                : users.findByOrganizationId(organizationId, pageable);
        return usersPage.map(this::toResponse);
    }

    @Transactional
    public UserAdminDtos.UserResponse setActive(UUID userId, boolean active) {
        User user = users.findById(userId).orElseThrow(() -> new ResourceNotFoundException("User not found"));
        if (user.getId().equals(currentUser.id()) && !active) {
            throw new BadRequestException("You cannot deactivate your own Super Admin account");
        }
        user.setActive(active);
        user = users.save(user);
        if (!active) refreshTokens.revokeAllByUserIdAndRevokedAtIsNull(userId);
        audit.record(active ? "USER_ACTIVATED" : "USER_DEACTIVATED", "USER", userId, user.getEmail());
        return toResponse(user);
    }

    private UserAdminDtos.UserResponse toResponse(User user) {
        return new UserAdminDtos.UserResponse(user.getId(), user.getName(), user.getEmail(), user.getPhone(),
                user.getRole().name(), user.getOrganizationId(), user.isActive(), user.getCreatedAt());
    }
}
