package com.ambihire.resumes;

import com.ambihire.common.BaseEntity;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.Index;
import jakarta.persistence.Table;
import lombok.Getter;
import lombok.NoArgsConstructor;
import lombok.Setter;
import java.util.UUID;

@Getter @Setter @NoArgsConstructor
@Entity @Table(name = "resumes", indexes = {
        @Index(name = "idx_resumes_candidate", columnList = "candidate_id"),
        @Index(name = "idx_resumes_org", columnList = "organization_id")
})
public class ResumeDocument extends BaseEntity {
    @Column(name = "candidate_id", nullable = false) private UUID candidateId;
    @Column(name = "organization_id") private UUID organizationId;
    @Column(name = "original_filename", nullable = false, length = 255) private String originalFilename;
    @Column(name = "storage_key", nullable = false, length = 700) private String storageKey;
    @Column(name = "content_type", nullable = false, length = 120) private String contentType;
    @Column(name = "size_bytes", nullable = false) private long sizeBytes;
    @Column(name = "parsed_text", columnDefinition = "text") private String parsedText;
    @Column(name = "parse_status", length = 24) private String parseStatus = "PENDING";
    @Column(nullable = false) private boolean active = true;
}
