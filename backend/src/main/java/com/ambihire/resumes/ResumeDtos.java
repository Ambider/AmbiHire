package com.ambihire.resumes;

import java.io.Serializable;
import java.time.Instant;
import java.util.UUID;

public final class ResumeDtos {
    private ResumeDtos() {}
    public record ResumeResponse(UUID id, UUID candidateId, String originalFilename,
                                 String contentType, long sizeBytes, String parseStatus,
                                 Instant uploadedAt) implements Serializable {}
}
