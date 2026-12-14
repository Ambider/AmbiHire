package com.ambihire.common;

/** Thrown when a security-sensitive operation exceeds its configured rate/attempt budget. Maps to HTTP 429. */
public class TooManyRequestsException extends RuntimeException {
    public TooManyRequestsException(String message) { super(message); }
}
