package com.ambihire.offers;

import com.ambihire.common.OfferStatus;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import java.io.Serializable;
import java.math.BigDecimal;
import java.time.Instant;
import java.time.LocalDate;
import java.util.UUID;

public final class OfferDtos {
    private OfferDtos() {}
    public record CreateOfferRequest(@NotNull UUID applicationId, @NotNull @Positive BigDecimal salary,
                                     String currency, LocalDate startDate, Instant expiresAt,
                                     String letterStorageKey, String notes) {}
    public record OfferStatusRequest(@NotNull OfferStatus status) {}
    public record OfferResponse(UUID id, UUID applicationId, String jobTitle, BigDecimal salary,
                                String currency, LocalDate startDate, Instant expiresAt,
                                OfferStatus status, String letterStorageKey, String notes,
                                Instant respondedAt, Instant createdAt) implements Serializable {}
}
