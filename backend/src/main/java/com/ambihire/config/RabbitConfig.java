package com.ambihire.config;

import org.springframework.amqp.core.Binding;
import org.springframework.amqp.core.BindingBuilder;
import org.springframework.amqp.core.DirectExchange;
import org.springframework.amqp.core.Queue;
import org.springframework.amqp.core.QueueBuilder;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class RabbitConfig {
    public static final String SCREENING_QUEUE = "ambihire.screening.requested";
    public static final String SCREENING_EXCHANGE = "ambihire.events";
    public static final String SCREENING_ROUTING_KEY = "screening.requested";

    public static final String MATCHING_QUEUE = "ambihire.matching.requested";
    public static final String MATCHING_ROUTING_KEY = "matching.requested";

    @Bean Queue screeningQueue() {
        return QueueBuilder.durable(SCREENING_QUEUE).withArgument("x-queue-type", "quorum").build();
    }
    @Bean DirectExchange applicationEventsExchange() { return new DirectExchange(SCREENING_EXCHANGE, true, false); }
    @Bean Binding screeningBinding(Queue screeningQueue, DirectExchange applicationEventsExchange) {
        return BindingBuilder.bind(screeningQueue).to(applicationEventsExchange).with(SCREENING_ROUTING_KEY);
    }

    @Bean Queue matchingQueue() {
        return QueueBuilder.durable(MATCHING_QUEUE).withArgument("x-queue-type", "quorum").build();
    }
    @Bean Binding matchingBinding(Queue matchingQueue, DirectExchange applicationEventsExchange) {
        return BindingBuilder.bind(matchingQueue).to(applicationEventsExchange).with(MATCHING_ROUTING_KEY);
    }
}
