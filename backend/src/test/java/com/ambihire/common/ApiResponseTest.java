package com.ambihire.common;

import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class ApiResponseTest {
    @Test
    void successEnvelopeContainsDataAndTimestamp() {
        ApiResponse<String> response = ApiResponse.success("ok", "payload");
        assertTrue(response.success());
        assertEquals("ok", response.message());
        assertEquals("payload", response.data());
        assertNotNull(response.timestamp());
    }
}
