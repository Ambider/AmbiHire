package com.ambihire.resumes;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.UUID;

@Service
@ConditionalOnProperty(name = "ambihire.storage.provider", havingValue = "local", matchIfMissing = true)
public class LocalStorageService implements StorageService {
    private final Path root;

    public LocalStorageService(@Value("${ambihire.storage.root:./storage}") String root) {
        this.root = Path.of(root).toAbsolutePath().normalize();
    }

    @Override
    public String store(byte[] content, String extension) throws IOException {
        Files.createDirectories(root);
        String key = UUID.randomUUID() + extension.toLowerCase();
        Path destination = root.resolve(key).normalize();
        if (!destination.startsWith(root)) throw new IOException("Invalid storage path");
        Files.write(destination, content, StandardOpenOption.CREATE_NEW, StandardOpenOption.WRITE);
        return key;
    }

    @Override
    public byte[] read(String storageKey) throws IOException {
        Path path = root.resolve(storageKey).normalize();
        if (!path.startsWith(root) || !Files.exists(path)) throw new IOException("File not found");
        return Files.readAllBytes(path);
    }
}
