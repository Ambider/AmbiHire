package com.ambihire.common;

import java.io.Serializable;
import java.time.Instant;

public record ApiResponse<T>(boolean success, String message, T data, Instant timestamp) implements Serializable {
    public static <T> ApiResponse<T> success(String message, T data) {
        return new ApiResponse<>(true, message, data, Instant.now());
    }

    public static ApiResponse<Void> failure(String message) {
        return new ApiResponse<>(false, message, null, Instant.now());
    }
}
