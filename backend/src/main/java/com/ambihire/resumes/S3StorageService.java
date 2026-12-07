package com.ambihire.resumes;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Service;
import software.amazon.awssdk.core.ResponseBytes;
import software.amazon.awssdk.core.sync.RequestBody;
import software.amazon.awssdk.services.s3.S3Client;
import software.amazon.awssdk.services.s3.model.GetObjectRequest;
import software.amazon.awssdk.services.s3.model.GetObjectResponse;
import software.amazon.awssdk.services.s3.model.PutObjectRequest;
import java.io.IOException;
import java.util.UUID;

@Service
@ConditionalOnProperty(name = "ambihire.storage.provider", havingValue = "s3")
public class S3StorageService implements StorageService {
    private final S3Client s3;
    private final String bucket;

    public S3StorageService(S3Client s3, @Value("${ambihire.storage.s3.bucket}") String bucket) {
        this.s3 = s3; this.bucket = bucket;
        if (bucket == null || bucket.isBlank()) throw new IllegalStateException("S3_BUCKET must be configured when STORAGE_PROVIDER=s3");
    }

    @Override
    public String store(byte[] content, String extension) throws IOException {
        String key = "resumes/" + UUID.randomUUID() + extension.toLowerCase();
        s3.putObject(PutObjectRequest.builder().bucket(bucket).key(key).build(), RequestBody.fromBytes(content));
        return key;
    }

    @Override
    public byte[] read(String storageKey) throws IOException {
        ResponseBytes<GetObjectResponse> bytes = s3.getObjectAsBytes(GetObjectRequest.builder().bucket(bucket).key(storageKey).build());
        return bytes.asByteArray();
    }
}
