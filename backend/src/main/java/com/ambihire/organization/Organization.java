package com.ambihire.organization;

import com.ambihire.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "organizations")
public class Organization extends BaseEntity {
    @Column(nullable = false, length = 160) private String name;
    @Column(nullable = false, unique = true, length = 100) private String slug;
    @Column(nullable = false, length = 40) private String plan = "STARTER";
    @Column(nullable = false) private boolean active = true;

    public static Organization platformOrganization() {
        Organization organization = new Organization();
        organization.setName("AmbiHire Platform");
        organization.setSlug("ambihire-platform");
        organization.setPlan("INTERNAL");
        return organization;
    }
}
