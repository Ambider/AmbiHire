package com.ambihire.matching;

import com.ambihire.config.RabbitConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;

import java.util.UUID;

/** Consumes idempotent matching recalculation requests. Duplicate delivery simply upserts again. */
@Component
public class MatchingQueueListener {
    private static final Logger log = LoggerFactory.getLogger(MatchingQueueListener.class);
    private final MatchingService matchingService;

    public MatchingQueueListener(MatchingService matchingService) {
        this.matchingService = matchingService;
    }

    @RabbitListener(queues = RabbitConfig.MATCHING_QUEUE)
    public void consume(String payload) {
        if (payload == null || !payload.contains(":")) {
            log.warn("Ignoring malformed matching event");
            return;
        }
        try {
            String[] parts = payload.split(":", 2);
            UUID id = UUID.fromString(parts[1]);
            if ("JOB".equals(parts[0])) {
                matchingService.recalculateForJob(id);
            } else if ("CANDIDATE".equals(parts[0])) {
                matchingService.recalculateForCandidate(id);
            } else {
                log.warn("Ignoring unknown matching event type {}", parts[0]);
            }
        } catch (IllegalArgumentException ex) {
            log.warn("Ignoring malformed matching event payload: {}", ex.getMessage());
        }
    }
}
