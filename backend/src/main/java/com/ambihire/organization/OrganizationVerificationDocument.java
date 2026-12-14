package com.ambihire.organization;

import com.ambihire.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;

import java.util.UUID;

/** Business document metadata. Files are stored privately through the existing StorageService. */
@Getter
@Setter
@NoArgsConstructor
@Entity
@Table(name = "organization_verification_documents", indexes = {
        @Index(name = "idx_org_verification_docs_org", columnList = "organization_id")
})
public class OrganizationVerificationDocument extends BaseEntity {
    @Column(name = "organization_id", nullable = false) private UUID organizationId;
    @Column(name = "verification_id") private UUID verificationId;
    @Column(name = "document_type", nullable = false, length = 60) private String documentType;
    @Column(name = "original_filename", nullable = false, length = 255) private String originalFilename;
    @Column(name = "storage_key", nullable = false, length = 700) private String storageKey;
    @Column(name = "content_type", nullable = false, length = 120) private String contentType;
    @Column(name = "size_bytes", nullable = false) private long sizeBytes;
    @Column(name = "uploaded_by", nullable = false) private UUID uploadedBy;
}
