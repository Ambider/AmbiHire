package com.ambihire.screening;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@Component
public class AiServiceClient {
    private final RestClient restClient;
    @Value("${ambihire.ai.enabled:false}") private boolean enabled;
    @Value("${ambihire.ai.api-key:}") private String apiKey;

    public AiServiceClient(RestClient.Builder builder, @Value("${ambihire.ai.base-url:http://localhost:8000}") String baseUrl) {
        this.restClient = builder.baseUrl(baseUrl).build();
    }

    public boolean enabled() { return enabled; }

    @SuppressWarnings("unchecked")
    public AiMatchResult match(String resumeText, String jobTitle, String jobDescription, List<String> requiredSkills) {
        if (!enabled) throw new IllegalStateException("AI service integration is disabled. Set AI_ENABLED=true to enable it.");
        Map<String, Object> payload = Map.of(
                "resume_text", resumeText,
                "job", Map.of("title", jobTitle, "description", jobDescription, "required_skills", requiredSkills));
        Map<String, Object> response = restClient.post().uri("/api/v1/matching/score")
                .contentType(MediaType.APPLICATION_JSON)
                .headers(headers -> { if (apiKey != null && !apiKey.isBlank()) headers.set("X-API-Key", apiKey); })
                .body(payload)
                .retrieve().body(Map.class);
        if (response == null) throw new IllegalStateException("AI service returned an empty response");
        Object dataValue = response.getOrDefault("data", response);
        Map<String, Object> data = dataValue instanceof Map<?, ?> map ? (Map<String, Object>) map : response;
        Object rawScore = data.getOrDefault("score", data.get("match_score"));
        BigDecimal score = rawScore instanceof Number number ? BigDecimal.valueOf(number.doubleValue()) : new BigDecimal(String.valueOf(rawScore));
        String summary = String.valueOf(data.getOrDefault("summary", data.getOrDefault("explanation", "AI match analysis completed")));
        return new AiMatchResult(score.max(BigDecimal.ZERO).min(BigDecimal.valueOf(100)), summary);
    }

    public record AiMatchResult(BigDecimal score, String summary) {}
}
