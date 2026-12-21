
package com.ambihire.security;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;
import java.time.Instant;
import java.util.List;
import java.util.concurrent.TimeUnit;

@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Logger log =
            LoggerFactory.getLogger(RateLimitFilter.class);

    private final StringRedisTemplate redis;

    private static final long WINDOW_SECONDS = 60;

    private final long authLimit;
    private final long apiLimit;

    private static final RedisScript<Long> INCREMENT_WITH_TTL =
            new DefaultRedisScript<>(
                    "local count = redis.call('INCR', KEYS[1]); " +
                            "if count == 1 then redis.call('EXPIRE', KEYS[1], ARGV[1]); end; " +
                            "return count;",
                    Long.class
            );

    public RateLimitFilter(
            StringRedisTemplate redis,
            @Value("${ambihire.rate-limit.auth-limit:5}") long authLimit,
            @Value("${ambihire.rate-limit.api-limit:120}") long apiLimit
    ) {
        this.redis = redis;
        this.authLimit = authLimit;
        this.apiLimit = apiLimit;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();

        return path.startsWith("/actuator/health")
                || path.startsWith("/v3/api-docs")
                || path.startsWith("/swagger-ui");
    }

    @Override
    protected void doFilterInternal(
            HttpServletRequest request,
            HttpServletResponse response,
            FilterChain chain
    ) throws ServletException, IOException {

        String path = request.getRequestURI();

        boolean authSensitive =
                path.equals("/api/auth/login")
                        || path.equals("/api/auth/register")
                        || path.equals("/api/auth/refresh")
                        || path.equals("/api/auth/password/forgot")
                        || path.equals("/api/auth/password/reset");

        long limit = authSensitive ? authLimit : apiLimit;

        String identity = authSensitive ? null : authenticatedIdentity();

        if (identity == null) {
            identity = clientIp(request);
        }

        String bucket = authSensitive
                ? path.replace("/", ":")
                : "api";

        String key = "ambihire:rate:" + identity + ":" + bucket;

        try {
            Long count = redis.execute(
                    INCREMENT_WITH_TTL,
                    List.of(key),
                    Long.toString(WINDOW_SECONDS)
            );

            long currentCount = count == null ? 0 : count;

            long remaining = Math.max(0, limit - currentCount);

            response.setHeader(
                    "X-RateLimit-Limit",
                    Long.toString(limit)
            );

            response.setHeader(
                    "X-RateLimit-Remaining",
                    Long.toString(remaining)
            );

            if (currentCount > limit) {

                response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
                response.setContentType("application/json");

                Long ttl = redis.getExpire(key, TimeUnit.SECONDS);

                response.setHeader(
                        "Retry-After",
                        Long.toString(
                                Math.max(1, ttl == null ? WINDOW_SECONDS : ttl)
                        )
                );

                response.getWriter().write(
                        "{\"success\":false," +
                                "\"message\":\"Rate limit exceeded. Try again shortly.\"," +
                                "\"data\":null," +
                                "\"timestamp\":\"" + Instant.now() + "\"}"
                );

                return;
            }

        } catch (Exception ex) {
            log.warn(
                    "Redis rate limiter unavailable; request is being allowed: {}",
                    ex.getMessage()
            );
        }

        chain.doFilter(request, response);
    }

    private String authenticatedIdentity() {

        Authentication auth =
                SecurityContextHolder.getContext().getAuthentication();

        if (auth != null && auth.getPrincipal() instanceof Jwt jwt) {
            return "user:" + jwt.getSubject();
        }

        return null;
    }

    private String clientIp(HttpServletRequest request) {

        String forwarded = request.getHeader("X-Forwarded-For");

        if (forwarded != null && !forwarded.isBlank()) {
            return "ip:" + forwarded.split(",")[0].trim();
        }

        return "ip:" + request.getRemoteAddr();
    }
}
