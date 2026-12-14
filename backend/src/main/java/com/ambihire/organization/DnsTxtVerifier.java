package com.ambihire.organization;

import java.util.List;

/** DNS TXT lookup abstraction so tests never need network access. */
public interface DnsTxtVerifier {
    List<String> lookupTxt(String domain);
}
