package com.twisteddiary.api;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties="twisted-diary.test-context=login-limit")
@AutoConfigureMockMvc
class LoginRateLimitHttpTest {
    @Autowired MockMvc mvc;
    @Test void repeatedLoginFailuresAreLimitedWithoutAnAccountOrRedirect() throws Exception {
        for(int attempt=0;attempt<5;attempt++) mvc.perform(post("/session/login").with(csrf().asHeader())
                .param("username","fictional").param("password","fictional"))
                .andExpect(status().isUnauthorized()).andExpect(header().doesNotExist("Location"));
        mvc.perform(post("/session/login").with(csrf().asHeader()).param("username","fictional").param("password","fictional"))
                .andExpect(status().isTooManyRequests()).andExpect(jsonPath("$.code").value("RATE_LIMITED"))
                .andExpect(header().string("Retry-After","60"));
    }
}
