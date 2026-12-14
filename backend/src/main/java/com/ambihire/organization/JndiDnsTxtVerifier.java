package com.ambihire.organization;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;

import javax.naming.NamingException;
import javax.naming.directory.Attribute;
import javax.naming.directory.Attributes;
import javax.naming.directory.DirContext;
import javax.naming.directory.InitialDirContext;
import java.util.ArrayList;
import java.util.Hashtable;
import java.util.List;

/** DNS TXT lookup using the JDK JNDI provider (no extra dependency). Failures return an empty list. */
@Component
public class JndiDnsTxtVerifier implements DnsTxtVerifier {
    private static final Logger log = LoggerFactory.getLogger(JndiDnsTxtVerifier.class);

    @Override
    public List<String> lookupTxt(String domain) {
        if (domain == null || domain.isBlank()) return List.of();
        Hashtable<String, String> env = new Hashtable<>();
        env.put("java.naming.factory.initial", "com.sun.jndi.dns.DnsContextFactory");
        env.put("com.sun.jndi.dns.timeout.initial", "3000");
        env.put("com.sun.jndi.dns.timeout.retries", "2");
        DirContext context = null;
        try {
            context = new InitialDirContext(env);
            Attributes attributes = context.getAttributes("dns:/" + domain, new String[]{"TXT"});
            Attribute txt = attributes.get("TXT");
            List<String> values = new ArrayList<>();
            if (txt != null) {
                for (int i = 0; i < txt.size(); i++) {
                    Object value = txt.get(i);
                    if (value != null) values.add(unquote(value.toString()));
                }
            }
            return values;
        } catch (NamingException ex) {
            log.debug("DNS TXT lookup failed for {}: {}", domain, ex.getMessage());
            return List.of();
        } finally {
            if (context != null) {
                try { context.close(); } catch (NamingException ignored) { /* no-op */ }
            }
        }
    }

    private String unquote(String value) {
        return value.replace("\"", "").trim();
    }
}
