package com.ambihire.resumes;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriUtils;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.util.UUID;

/** Supabase Storage adapter using the Storage HTTP API and a server-only secret/service-role key. */
@Service
@ConditionalOnProperty(name = "ambihire.storage.provider", havingValue = "supabase")
public class SupabaseStorageService implements StorageService {
    private final RestClient client;
    private final String bucket;
    public SupabaseStorageService(RestClient.Builder builder,
            @Value("${ambihire.storage.supabase.url}") String url,
            @Value("${ambihire.storage.supabase.secret-key}") String secretKey,
            @Value("${ambihire.storage.supabase.bucket:resumes}") String bucket) {
        this.client = builder.baseUrl(url.replaceAll("/+$", "") + "/storage/v1")
                .defaultHeader("apikey", secretKey).defaultHeader("Authorization", "Bearer " + secretKey).build();
        this.bucket = bucket;
    }
    @Override public String store(byte[] content, String extension) throws IOException {
        String key = "resumes/" + UUID.randomUUID() + extension.toLowerCase();
        try {
            client.post().uri("/object/{bucket}/{key}", bucket, encodePath(key))
                    .contentType(MediaType.APPLICATION_OCTET_STREAM).header("x-upsert", "false")
                    .body(content).retrieve().toBodilessEntity();
            return key;
        } catch (Exception ex) { throw new IOException("Supabase Storage upload failed", ex); }
    }
    @Override public byte[] read(String storageKey) throws IOException {
        try {
            return client.get().uri("/object/{bucket}/{key}", bucket, encodePath(storageKey))
                    .retrieve().body(byte[].class);
        } catch (Exception ex) { throw new IOException("Supabase Storage download failed", ex); }
    }
    private static String encodePath(String key) {
        return java.util.Arrays.stream(key.split("/", -1)).map(s -> UriUtils.encodePathSegment(s, StandardCharsets.UTF_8))
                .collect(java.util.stream.Collectors.joining("/"));
    }
}
