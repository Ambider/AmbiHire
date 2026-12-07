package com.ambihire.screening;

import com.ambihire.config.RabbitConfig;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.amqp.rabbit.annotation.RabbitListener;
import org.springframework.stereotype.Component;
import java.util.UUID;

@Component
public class ScreeningQueueListener {
    private static final Logger log = LoggerFactory.getLogger(ScreeningQueueListener.class);
    private final ScreeningService screeningService;
    public ScreeningQueueListener(ScreeningService screeningService) { this.screeningService = screeningService; }

    @RabbitListener(queues = RabbitConfig.SCREENING_QUEUE)
    public void consume(String applicationId) {
        log.info("Processing AI screening for application {}", applicationId);
        screeningService.process(UUID.fromString(applicationId));
    }
}
