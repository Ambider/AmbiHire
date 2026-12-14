package com.ambihire.offers;

import com.ambihire.common.ApiResponse;
import com.ambihire.common.PageResponse;
import jakarta.validation.Valid;
import org.springframework.data.domain.Page;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;
import java.util.UUID;

@RestController
@RequestMapping("/api/offers")
public class OfferController {
    private final OfferService service;
    public OfferController(OfferService service) { this.service = service; }

    @PostMapping @PreAuthorize("hasAnyRole('OWNER','ADMIN','HIRING_MANAGER')")
    public ApiResponse<OfferDtos.OfferResponse> create(@Valid @RequestBody OfferDtos.CreateOfferRequest request) {
        return ApiResponse.success("Offer created", service.create(request));
    }
    @GetMapping
    public ApiResponse<PageResponse<OfferDtos.OfferResponse>> list(@RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Page<OfferDtos.OfferResponse> result = service.list(Math.max(0, page), Math.max(1, size));
        return ApiResponse.success("Offers loaded", PageResponse.from(result));
    }
    @PutMapping("/{id}/status")
    public ApiResponse<OfferDtos.OfferResponse> updateStatus(@PathVariable UUID id,
            @Valid @RequestBody OfferDtos.OfferStatusRequest request) {
        return ApiResponse.success("Offer status updated", service.updateStatus(id, request));
    }
}
