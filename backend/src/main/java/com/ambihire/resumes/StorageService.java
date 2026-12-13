package com.ambihire.resumes;

import java.io.IOException;

public interface StorageService {
    String store(byte[] content, String extension) throws IOException;
    byte[] read(String storageKey) throws IOException;
}
