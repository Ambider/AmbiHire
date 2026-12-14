package com.ambihire.resumes;

import com.ambihire.audit.AuditService;
import com.ambihire.applications.ApplicationRepository;
import com.ambihire.candidates.CandidateProfile;
import com.ambihire.candidates.CandidateRepository;
import com.ambihire.common.BadRequestException;
import com.ambihire.common.ResourceNotFoundException;
import com.ambihire.organization.OrganizationAccessService;
import com.ambihire.organization.OrganizationContext;
import com.ambihire.organization.OrganizationPermission;
import com.ambihire.security.CurrentUser;
import org.apache.tika.Tika;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;
import java.nio.file.Path;
import java.util.Locale;
import java.util.UUID;

@Service
public class ResumeService {
    private final ResumeRepository resumes;
    private final CandidateRepository candidates;
    private final ApplicationRepository applications;
    private final StorageService storage;
    private final OrganizationAccessService access;
    private final CurrentUser currentUser;
    private final AuditService audit;
    private final Tika tika = new Tika();
    @Value("${ambihire.storage.max-file-size-mb:10}") private long maxFileSizeMb;

    public ResumeService(ResumeRepository resumes, CandidateRepository candidates, ApplicationRepository applications,
                         StorageService storage, OrganizationAccessService access, CurrentUser currentUser,
                         AuditService audit) {
        this.resumes = resumes;
        this.candidates = candidates;
        this.applications = applications;
        this.storage = storage;
        this.access = access;
        this.currentUser = currentUser;
        this.audit = audit;
    }

    @Transactional
    public ResumeDtos.ResumeResponse upload(UUID candidateId, MultipartFile file) {
        CandidateProfile candidate = candidates.findById(candidateId)
                .orElseThrow(() -> new ResourceNotFoundException("Candidate not found"));
        boolean self = candidate.getUserId().equals(currentUser.id());
        boolean staff = staffCanAccessCandidate(candidateId);
        if (!self && !staff) throw new ResourceNotFoundException("Candidate not found");
        if (file == null || file.isEmpty()) throw new BadRequestException("No file uploaded");
        if (file.getSize() > maxFileSizeMb * 1024L * 1024L) throw new BadRequestException("File exceeds maximum upload size");

        String original = file.getOriginalFilename() == null ? "resume" : Path.of(file.getOriginalFilename()).getFileName().toString();
        String extension = original.toLowerCase(Locale.ROOT).endsWith(".pdf") ? ".pdf" :
                original.toLowerCase(Locale.ROOT).endsWith(".docx") ? ".docx" : null;
        if (extension == null) throw new BadRequestException("Only PDF and DOCX resumes are supported");
        try {
            byte[] bytes = file.getBytes();
            String detectedType = tika.detect(bytes);
            boolean validPdf = extension.equals(".pdf") && detectedType.equalsIgnoreCase("application/pdf");
            boolean validDocx = extension.equals(".docx") &&
                    (detectedType.toLowerCase(Locale.ROOT).contains("wordprocessingml") ||
                     detectedType.equalsIgnoreCase("application/x-tika-ooxml"));
            if (!validPdf && !validDocx) throw new BadRequestException("File content does not match a supported PDF or DOCX document");
            String contentType = detectedType;
            String storageKey = storage.store(bytes, extension);
            ResumeDocument resume = new ResumeDocument();
            resume.setCandidateId(candidateId);
            resume.setOrganizationId(currentUser.organizationId().orElse(null));
            resume.setOriginalFilename(original);
            resume.setStorageKey(storageKey);
            resume.setContentType(contentType);
            resume.setSizeBytes(file.getSize());
            try {
                String text = tika.parseToString(new java.io.ByteArrayInputStream(bytes));
                resume.setParsedText(text.length() > 150_000 ? text.substring(0, 150_000) : text);
                resume.setParseStatus("PARSED");
            } catch (Exception parseError) {
                resume.setParseStatus("PARSE_FAILED");
            }
            resumes.save(resume);
            candidate.setResumeUrl("/api/resume/candidate/" + candidateId + "/latest");
            candidates.save(candidate);
            audit.record("RESUME_UPLOADED", "RESUME", resume.getId(), original);
            return toResponse(resume);
        } catch (IOException ex) {
            throw new BadRequestException("Unable to store uploaded file");
        }
    }

    @Transactional(readOnly = true)
    public ResumeDocument latestForCandidate(UUID candidateId) {
        ensureCandidateAccess(candidateId);
        return resumes.findFirstByCandidateIdAndActiveTrueOrderByCreatedAtDesc(candidateId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found"));
    }

    @Transactional(readOnly = true)
    public ResumeDocument requireAccessible(UUID resumeId) {
        ResumeDocument resume = resumes.findById(resumeId).orElseThrow(() -> new ResourceNotFoundException("Resume not found"));
        ensureCandidateAccess(resume.getCandidateId());
        return resume;
    }

    @Transactional(readOnly = true)
    public byte[] readFile(ResumeDocument resume) {
        try { return storage.read(resume.getStorageKey()); }
        catch (IOException ex) { throw new ResourceNotFoundException("Resume file not found in storage"); }
    }

    private void ensureCandidateAccess(UUID candidateId) {
        CandidateProfile candidate = candidates.findById(candidateId).orElseThrow(() -> new ResourceNotFoundException("Candidate not found"));
        boolean self = candidate.getUserId().equals(currentUser.id());
        boolean staff = staffCanAccessCandidate(candidateId);
        if (!self && !staff) throw new ResourceNotFoundException("Candidate not found");
    }

    private boolean staffCanAccessCandidate(UUID candidateId) {
        if (currentUser.isPlatformAdmin()) return true;
        if (!currentUser.isRecruitmentStaff()) return false;
        OrganizationContext organization = access.requireActiveOrganization(OrganizationPermission.CANDIDATE_DISCOVER);
        return applications.existsByCandidateIdAndOrganizationId(candidateId, organization.organizationId());
    }

    private ResumeDtos.ResumeResponse toResponse(ResumeDocument r) {
        return new ResumeDtos.ResumeResponse(r.getId(), r.getCandidateId(), r.getOriginalFilename(),
                r.getContentType(), r.getSizeBytes(), r.getParseStatus(), r.getCreatedAt());
    }
}
