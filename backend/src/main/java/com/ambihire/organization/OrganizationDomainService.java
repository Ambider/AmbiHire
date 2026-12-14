package com.ambihire.organization;

import java.util.List;
import java.util.Locale;
import java.util.Set;

import org.springframework.stereotype.Service;

/**
 * Business email / website / lookalike domain analysis. It never rejects an organisation on its
 * own; it produces explainable evidence for the verification evaluator.
 */
@Service
public class OrganizationDomainService {
    private static final Set<String> PUBLIC_EMAIL_DOMAINS = Set.of(
            "gmail.com", "googlemail.com", "yahoo.com", "yahoo.co.in", "yahoo.co.uk", "outlook.com",
            "hotmail.com", "live.com", "msn.com", "icloud.com", "me.com", "aol.com", "protonmail.com",
            "proton.me", "zoho.com", "yandex.com", "mail.com", "gmx.com", "rediffmail.com");

    private static final Set<String> PUBLIC_SUFFIXES = Set.of(
            "co.in", "com.au", "co.uk", "co.nz", "co.za", "com.br", "com.mx", "co.jp", "com.sg");

    public DomainAssessment assess(String officialEmail, String website) {
        String emailDomain = emailDomain(officialEmail);
        if (emailDomain == null) {
            return new DomainAssessment(null, websiteDomain(website), DomainAssessment.DomainRelation.INVALID,
                    List.of("OFFICIAL_EMAIL_MISSING_OR_INVALID"));
        }
        if (isPublicEmailDomain(emailDomain)) {
            return new DomainAssessment(emailDomain, websiteDomain(website), DomainAssessment.DomainRelation.PUBLIC_EMAIL,
                    List.of("PUBLIC_EMAIL_DOMAIN"));
        }
        String siteDomain = websiteDomain(website);
        if (siteDomain == null) {
            return new DomainAssessment(emailDomain, null, DomainAssessment.DomainRelation.MISSING_WEBSITE,
                    List.of("WEBSITE_MISSING"));
        }
        if (siteDomain.equals(emailDomain)) {
            return new DomainAssessment(emailDomain, siteDomain, DomainAssessment.DomainRelation.EXACT,
                    List.of("DOMAIN_EXACT_MATCH"));
        }
        if (siteDomain.endsWith("." + emailDomain)) {
            return new DomainAssessment(emailDomain, siteDomain, DomainAssessment.DomainRelation.SUBDOMAIN,
                    List.of("WEBSITE_IS_SUBDOMAIN_OF_EMAIL_DOMAIN"));
        }
        if (emailDomain.endsWith("." + siteDomain)) {
            return new DomainAssessment(emailDomain, siteDomain, DomainAssessment.DomainRelation.SUBDOMAIN,
                    List.of("EMAIL_IS_SUBDOMAIN_OF_WEBSITE_DOMAIN"));
        }
        if (isLookalike(emailDomain, siteDomain)) {
            return new DomainAssessment(emailDomain, siteDomain, DomainAssessment.DomainRelation.LOOKALIKE,
                    List.of("LOOKALIKE_DOMAIN"));
        }
        return new DomainAssessment(emailDomain, siteDomain, DomainAssessment.DomainRelation.MISMATCH,
                List.of("DOMAIN_MISMATCH"));
    }

    public String emailDomain(String email) {
        if (email == null) return null;
        int at = email.lastIndexOf('@');
        if (at < 1 || at == email.length() - 1) return null;
        String domain = email.substring(at + 1).trim().toLowerCase(Locale.ROOT);
        return isValidDomain(domain) ? domain : null;
    }

    /** Extracts a normalised registrable host from a website URL or bare domain. */
    public String websiteDomain(String website) {
        if (website == null || website.isBlank()) return null;
        String value = website.trim().toLowerCase(Locale.ROOT);
        try {
            if (!value.contains("://")) value = "https://" + value;
            java.net.URI uri = java.net.URI.create(value);
            String host = uri.getHost();
            if (host == null) return null;
            host = host.toLowerCase(Locale.ROOT);
            if (host.startsWith("www.")) host = host.substring(4);
            return isValidDomain(host) ? host : null;
        } catch (IllegalArgumentException ex) {
            return null;
        }
    }

    public boolean isValidDomain(String domain) {
        if (domain == null || domain.length() < 4 || domain.length() > 253) return false;
        if (domain.startsWith(".") || domain.endsWith(".") || domain.contains("..")) return false;
        if (!domain.matches("[a-z0-9]([a-z0-9-]*[a-z0-9])?(\\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+")) return false;
        return domain.contains(".");
    }

    public boolean isPublicEmailDomain(String domain) {
        if (domain == null) return false;
        if (PUBLIC_EMAIL_DOMAINS.contains(domain)) return true;
        return PUBLIC_EMAIL_DOMAINS.stream().anyMatch(publicDomain -> domain.endsWith("." + publicDomain));
    }

    private boolean isLookalike(String emailDomain, String siteDomain) {
        String emailBase = baseDomain(emailDomain);
        String siteBase = baseDomain(siteDomain);
        if (emailBase.equals(siteBase)) return true;
        int distance = levenshtein(emailBase, siteBase);
        int threshold = emailBase.length() <= 5 ? 1 : 2;
        return distance <= threshold;
    }

    private String baseDomain(String domain) {
        String[] parts = domain.split("\\.");
        if (parts.length <= 2) return domain;
        String lastTwo = parts[parts.length - 2] + "." + parts[parts.length - 1];
        if (PUBLIC_SUFFIXES.contains(lastTwo) && parts.length >= 3) {
            return parts[parts.length - 3] + "." + lastTwo;
        }
        return lastTwo;
    }

    private int levenshtein(String a, String b) {
        int[] previous = new int[b.length() + 1];
        int[] current = new int[b.length() + 1];
        for (int j = 0; j <= b.length(); j++) previous[j] = j;
        for (int i = 1; i <= a.length(); i++) {
            current[0] = i;
            for (int j = 1; j <= b.length(); j++) {
                int cost = a.charAt(i - 1) == b.charAt(j - 1) ? 0 : 1;
                current[j] = Math.min(Math.min(current[j - 1] + 1, previous[j] + 1), previous[j - 1] + cost);
            }
            int[] swap = previous;
            previous = current;
            current = swap;
        }
        return previous[b.length()];
    }
}
