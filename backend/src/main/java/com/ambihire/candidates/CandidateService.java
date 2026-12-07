package com.ambihire.candidates;

import com.ambihire.applications.ApplicationRepository;
import com.ambihire.common.ForbiddenException;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.security.CurrentUser;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Service
public class CandidateService {
    private final CandidateRepository candidates;
    private final ApplicationRepository applications;
    private final CurrentUser currentUser;

    public CandidateService(CandidateRepository candidates, ApplicationRepository applications, CurrentUser currentUser) {
        this.candidates = candidates;
        this.applications = applications;
        this.currentUser = currentUser;
    }

    @Transactional(readOnly = true)
    public CandidateDtos.CandidateResponse mine() {
        CandidateProfile candidate = candidates.findByUserId(currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Candidate profile not found"));
        return toResponse(candidate);
    }

    @Transactional
    public CandidateDtos.CandidateResponse updateMine(CandidateDtos.UpdateCandidateRequest request) {
        CandidateProfile candidate = candidates.findByUserId(currentUser.id())
                .orElseThrow(() -> new ResourceNotFoundException("Candidate profile not found"));
        if (request.name() != null) candidate.setName(request.name().trim());
        if (request.phone() != null) candidate.setPhone(request.phone());
        if (request.headline() != null) candidate.setHeadline(request.headline());
        if (request.summary() != null) candidate.setSummary(request.summary());
        if (request.skills() != null) candidate.setSkillsCsv(String.join("|", request.skills().stream().map(String::trim).filter(s -> !s.isBlank()).distinct().toList()));
        if (request.yearsExperience() != null) candidate.setYearsExperience(request.yearsExperience());
        if (request.education() != null) candidate.setEducation(request.education());
        if (request.location() != null) candidate.setLocation(request.location());
        return toResponse(candidates.save(candidate));
    }

    @Transactional(readOnly = true)
    public Page<CandidateDtos.CandidateResponse> search(String name, String skill, String status, int page, int size) {
        if (!currentUser.hasRole("RECRUITER") && !currentUser.hasRole("HIRING_MANAGER") && !currentUser.hasRole("SUPER_ADMIN")) {
            throw new ForbiddenException("Only recruitment staff can search candidates");
        }
        PageRequest pageable = PageRequest.of(page, Math.min(size, 100), Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<CandidateProfile> result;
        if (currentUser.hasRole("SUPER_ADMIN")) {
            result = candidates.findAll(pageable);
        } else {
            result = candidates.searchInOrganization(currentUser.requireOrganizationId(), blankToNull(name), blankToNull(skill), blankToNull(status), pageable);
        }
        return result.map(this::toResponse);
    }

    @Transactional(readOnly = true)
    public CandidateDtos.CandidateResponse get(UUID id) {
        CandidateProfile candidate = candidates.findById(id).orElseThrow(() -> new ResourceNotFoundException("Candidate not found"));
        boolean self = candidate.getUserId().equals(currentUser.id());
        boolean staff = currentUser.hasRole("SUPER_ADMIN") ||
                ((currentUser.hasRole("RECRUITER") || currentUser.hasRole("HIRING_MANAGER")) &&
                        applications.existsByCandidateIdAndOrganizationId(id, currentUser.requireOrganizationId()));
        if (!self && !staff) throw new ResourceNotFoundException("Candidate not found");
        return toResponse(candidate);
    }

    public CandidateDtos.CandidateResponse toResponse(CandidateProfile c) {
        List<String> skills = c.getSkillsCsv() == null || c.getSkillsCsv().isBlank() ? List.of() :
                Arrays.stream(c.getSkillsCsv().split("\\|")).filter(s -> !s.isBlank()).toList();
        return new CandidateDtos.CandidateResponse(c.getId(), c.getUserId(), c.getName(), c.getEmail(), c.getPhone(),
                c.getHeadline(), c.getSummary(), skills, c.getYearsExperience(), c.getEducation(), c.getLocation(),
                c.getCurrentStatus(), c.getResumeUrl());
    }

    private String blankToNull(String input) { return input == null || input.isBlank() ? null : input.trim(); }
}
