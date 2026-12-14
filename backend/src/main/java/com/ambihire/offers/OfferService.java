package com.ambihire.offers;

import com.ambihire.applications.ApplicationRecord;
import com.ambihire.applications.ApplicationRepository;
import com.ambihire.audit.AuditService;
import com.ambihire.candidates.CandidateProfile;
import com.ambihire.candidates.CandidateRepository;
import com.ambihire.common.ApplicationStatus;
import com.ambihire.common.BadRequestException;
import com.ambihire.common.ConflictException;
import com.ambihire.common.ForbiddenException;
import com.ambihire.common.OfferStatus;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.jobs.Job;
import com.ambihire.jobs.JobRepository;
import com.ambihire.notifications.NotificationService;
import com.ambihire.organization.OrganizationAccessService;
import com.ambihire.organization.OrganizationContext;
import com.ambihire.organization.OrganizationPermission;
import com.ambihire.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.time.Instant;
import java.util.UUID;

@Service
public class OfferService {
    private final OfferRepository offers;
    private final ApplicationRepository applications;
    private final CandidateRepository candidates;
    private final JobRepository jobs;
    private final NotificationService notifications;
    private final OrganizationAccessService access;
    private final CurrentUser currentUser;
    private final AuditService audit;

    public OfferService(OfferRepository offers, ApplicationRepository applications, CandidateRepository candidates,
                        JobRepository jobs, NotificationService notifications, OrganizationAccessService access,
                        CurrentUser currentUser, AuditService audit) {
        this.offers = offers; this.applications = applications; this.candidates = candidates; this.jobs = jobs;
        this.notifications = notifications; this.access = access; this.currentUser = currentUser; this.audit = audit;
    }

    @Transactional
    public OfferDtos.OfferResponse create(OfferDtos.CreateOfferRequest request) {
        UUID orgId = access.requireActiveOrganization(OrganizationPermission.CANDIDATE_SHORTLIST).organizationId();
        ApplicationRecord application = applications.findById(request.applicationId())
                .filter(a -> a.getOrganizationId().equals(orgId))
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        if (application.getStatus() != ApplicationStatus.HIRED) {
            throw new BadRequestException("Application must be marked HIRED before an offer is created");
        }
        if (offers.findByApplicationId(application.getId()).isPresent()) throw new ConflictException("An offer already exists for this application");
        Job job = jobs.findById(application.getJobId()).orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        Offer offer = new Offer();
        offer.setOrganizationId(orgId);
        offer.setApplicationId(application.getId());
        offer.setCreatedBy(currentUser.id());
        offer.setJobTitle(job.getTitle());
        offer.setSalary(request.salary());
        offer.setCurrency(request.currency() == null ? "INR" : request.currency().toUpperCase());
        offer.setStartDate(request.startDate());
        offer.setExpiresAt(request.expiresAt());
        offer.setNotes(request.notes());
        offer.setStatus(OfferStatus.DRAFT);
        offer = offers.save(offer);
        audit.record("OFFER_CREATED", "OFFER", offer.getId(), "Application " + application.getId());
        return toResponse(offer);
    }

    @Transactional(readOnly = true)
    public Page<OfferDtos.OfferResponse> list(int page, int size) {
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        if (currentUser.hasRole("CANDIDATE")) {
            UUID candidateId = candidates.findByUserId(currentUser.id()).map(CandidateProfile::getId)
                    .orElseThrow(() -> new ResourceNotFoundException("Candidate not found"));
            return offers.findByCandidateId(candidateId, pageable).map(this::toResponse);
        }
        return (currentUser.isPlatformAdmin() ? offers.findAll(pageable)
                : offers.findByOrganizationId(
                        access.requireActiveOrganization(OrganizationPermission.ORGANIZATION_READ).organizationId(),
                        pageable)).map(this::toResponse);
    }

    @Transactional
    public OfferDtos.OfferResponse updateStatus(UUID id, OfferDtos.OfferStatusRequest request) {
        Offer offer = offers.findById(id).orElseThrow(() -> new ResourceNotFoundException("Offer not found"));
        ApplicationRecord application = applications.findById(offer.getApplicationId())
                .orElseThrow(() -> new ResourceNotFoundException("Offer not found"));
        boolean candidateOwner = currentUser.hasRole("CANDIDATE") &&
                candidates.findByUserId(currentUser.id()).map(c -> c.getId().equals(application.getCandidateId())).orElse(false);
        if (candidateOwner) {
            if (request.status() != OfferStatus.ACCEPTED && request.status() != OfferStatus.DECLINED) {
                throw new ForbiddenException("Candidate can only accept or decline an offer");
            }
            if (offer.getStatus() != OfferStatus.SENT) throw new BadRequestException("Only sent offers can be accepted or declined");
            if (offer.getExpiresAt() != null && offer.getExpiresAt().isBefore(Instant.now())) {
                offer.setStatus(OfferStatus.EXPIRED);
                Offer expired = offers.save(offer);
                return toResponse(expired);
            }
        } else {
            if (!currentUser.isRecruitmentStaff()) {
                throw new ResourceNotFoundException("Offer not found");
            }
            OrganizationContext organization = access.requireActiveOrganization(OrganizationPermission.CANDIDATE_SHORTLIST);
            if (!offer.getOrganizationId().equals(organization.organizationId())) {
                throw new ResourceNotFoundException("Offer not found");
            }
            if (request.status() != OfferStatus.SENT && request.status() != OfferStatus.WITHDRAWN) {
                throw new BadRequestException("Recruitment staff can only send or withdraw an offer");
            }
        }
        offer.setStatus(request.status());
        if (request.status() == OfferStatus.ACCEPTED || request.status() == OfferStatus.DECLINED) offer.setRespondedAt(Instant.now());
        offer = offers.save(offer);
        CandidateProfile candidate = candidates.findById(application.getCandidateId()).orElse(null);
        if (candidate != null && request.status() == OfferStatus.SENT) {
            notifications.create(candidate.getUserId(), offer.getOrganizationId(), "Employment offer received",
                    "An offer has been sent for " + offer.getJobTitle(), "OFFER", "OFFER", offer.getId());
        }
        audit.record("OFFER_STATUS_CHANGED", "OFFER", offer.getId(), request.status().name());
        return toResponse(offer);
    }

    private OfferDtos.OfferResponse toResponse(Offer o) {
        return new OfferDtos.OfferResponse(o.getId(), o.getApplicationId(), o.getJobTitle(), o.getSalary(),
                o.getCurrency(), o.getStartDate(), o.getExpiresAt(), o.getStatus(),
                o.getNotes(), o.getRespondedAt(), o.getCreatedAt());
    }
}
