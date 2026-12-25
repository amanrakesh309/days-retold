package com.twisteddiary.api;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

/** Existing fixture contract tests cross CSRF; dedicated security cases exercise missing/stale tokens. */
final class FixtureRequests {
    private FixtureRequests() {}
    static MockHttpServletRequestBuilder post(String uri, Object... variables) {
        return MockMvcRequestBuilders.post(uri, variables).with(csrf().asHeader());
    }
}
