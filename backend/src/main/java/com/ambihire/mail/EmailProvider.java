package com.ambihire.mail;

/** Provider-neutral email delivery contract. */
public interface EmailProvider {
    void send(String to, String subject, String body);
}
