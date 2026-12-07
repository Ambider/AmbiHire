package com.ambihire.resumes;

import com.ambihire.common.ApiResponse;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.util.UUID;

@RestController
@RequestMapping({"/api/resumes", "/api/resume"})
public class ResumeController {
    private final ResumeService service;
    public ResumeController(ResumeService service) { this.service = service; }

    @PostMapping("/{candidateId}/upload")
    public ApiResponse<ResumeDtos.ResumeResponse> upload(@PathVariable UUID candidateId,
            @RequestPart("resume") MultipartFile resume) {
        return ApiResponse.success("Resume uploaded successfully", service.upload(candidateId, resume));
    }

    @GetMapping("/{resumeId}/download")
    public ResponseEntity<byte[]> download(@PathVariable UUID resumeId) {
        ResumeDocument resume = service.requireAccessible(resumeId);
        byte[] content = service.readFile(resume);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(resume.getContentType()))
                .contentLength(content.length)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.attachment()
                        .filename(resume.getOriginalFilename()).build().toString())
                .body(content);
    }

    @GetMapping("/candidate/{candidateId}/latest")
    public ResponseEntity<byte[]> latest(@PathVariable UUID candidateId) {
        ResumeDocument resume = service.latestForCandidate(candidateId);
        byte[] content = service.readFile(resume);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(resume.getContentType()))
                .contentLength(content.length)
                .header(HttpHeaders.CONTENT_DISPOSITION, ContentDisposition.inline()
                        .filename(resume.getOriginalFilename()).build().toString())
                .body(content);
    }
}
