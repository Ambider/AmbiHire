package com.ambihire.offers;

import com.ambihire.common.BaseEntity;
import com.ambihire.common.OfferStatus;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "offers", indexes = {
        @Index(name = "idx_offers_application", columnList = "application_id"),
        @Index(name = "idx_offers_org_status", columnList = "organization_id, status")
})
public class Offer extends BaseEntity {
    @Column(name = "organization_id", nullable = false) private UUID organizationId;
    @Column(name = "application_id", nullable = false, unique = true) private UUID applicationId;
    @Column(name = "created_by", nullable = false) private UUID createdBy;
    @Column(name = "job_title", nullable = false, length = 180) private String jobTitle;
    @Column(nullable = false, precision = 14, scale = 2) private BigDecimal salary;
    @Column(nullable = false, length = 8) private String currency = "INR";
    @Column(name = "start_date") private LocalDate startDate;
    @Column(name = "expires_at") private Instant expiresAt;
    @Enumerated(EnumType.STRING) @Column(nullable = false, length = 20) private OfferStatus status = OfferStatus.DRAFT;
    @Column(name = "letter_storage_key", length = 700) private String letterStorageKey;
    @Column(columnDefinition = "text") private String notes;
    @Column(name = "responded_at") private Instant respondedAt;
}
