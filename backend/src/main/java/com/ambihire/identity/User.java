package com.ambihire.identity;

import com.ambihire.common.BaseEntity;
import com.ambihire.common.Role;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "users", indexes = {
        @Index(name = "idx_users_org_role", columnList = "organization_id, role"),
        @Index(name = "idx_users_email", columnList = "email")
})
public class User extends BaseEntity {
    @Column(nullable = false, length = 140) private String name;
    @Column(nullable = false, unique = true, length = 190) private String email;
    @Column(name = "password_hash", nullable = false, length = 100) private String passwordHash;
    @Column(length = 30) private String phone;
    @Column(name = "profile_picture", length = 500) private String profilePicture;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 30) private Role role;
    @Column(name = "organization_id") private UUID organizationId;
    @Column(nullable = false) private boolean active = true;
}
