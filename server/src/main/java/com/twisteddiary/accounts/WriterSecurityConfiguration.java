package com.twisteddiary.accounts;

import com.twisteddiary.access.OriginAndRateFilter;
import java.util.Map;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.annotation.Order;
import org.springframework.security.authentication.dao.DaoAuthenticationProvider;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.crypto.password.DelegatingPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.crypto.password.Pbkdf2PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;

@Configuration(proxyBeanMethods = false)
public class WriterSecurityConfiguration {
    @Bean org.springframework.boot.web.servlet.ServletContextInitializer writerCookieSecurity(GoogleSignIn google) {
        return servletContext -> { if (google.requiresSecureCookie()) servletContext.getSessionCookieConfig().setSecure(true); };
    }
    @Bean("writerPasswords") static PasswordEncoder passwords() {
        return new DelegatingPasswordEncoder("pbkdf2-sha256", Map.of("pbkdf2-sha256", new Pbkdf2PasswordEncoder("", 16, 600_000,
                Pbkdf2PasswordEncoder.SecretKeyFactoryAlgorithm.PBKDF2WithHmacSHA256)));
    }
    @Bean @Order(1)
    SecurityFilterChain writerSecurity(HttpSecurity http, WriterAccountStore accounts, WriterSessions sessions,
                                      @org.springframework.beans.factory.annotation.Qualifier("writerPasswords") PasswordEncoder passwords,
                                      GoogleSignIn google) throws Exception {
        var provider = new DaoAuthenticationProvider(accounts::load); provider.setPasswordEncoder(passwords);
        // This chain owns writer providers only; never fall back to the global operator user service.
        http.getSharedObject(org.springframework.security.config.annotation.authentication.builders.AuthenticationManagerBuilder.class)
                .parentAuthenticationManager(null);
        http.securityMatcher("/auth/**", "/oauth2/**", "/login/oauth2/**")
                .authenticationProvider(provider)
                .requestCache(cache -> cache.disable())
                .securityContext(context -> context.securityContextRepository(sessions.repository()))
                .csrf(csrf -> csrf.csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
                .addFilterBefore(new OriginAndRateFilter(), CsrfFilter.class)
                .addFilterBefore(new WriterFormFilter(), org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter.class)
                .authorizeHttpRequests(auth -> auth.anyRequest().permitAll())
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((request, response, error) -> AccountResponses.failure(response, 401, "SIGN_IN_FAILED"))
                        .accessDeniedHandler((request, response, error) -> AccountResponses.failure(response, 403,
                                error instanceof org.springframework.security.web.csrf.CsrfException ? "CSRF_REQUIRED" : "ACCESS_DENIED")))
                .formLogin(form -> form.loginPage("/login").loginProcessingUrl("/auth/login")
                        .successHandler((request, response, authentication) -> {
                            WriterSessions.clearOperator(request); AccountResponses.session(response, true);
                        }).failureHandler((request, response, error) -> AccountResponses.failure(response,
                                error instanceof org.springframework.security.authentication.InternalAuthenticationServiceException ? 503 : 401,
                                error instanceof org.springframework.security.authentication.InternalAuthenticationServiceException ? "AUTHENTICATION_UNAVAILABLE" : "SIGN_IN_FAILED")))
                .logout(logout -> logout.logoutUrl("/auth/logout").deleteCookies("JSESSIONID")
                        .logoutSuccessHandler((request, response, authentication) -> AccountResponses.session(response, false)))
                .sessionManagement(session -> session.sessionFixation(fixation -> fixation.changeSessionId()))
                .headers(headers -> headers.frameOptions(frame -> frame.deny()));
        if (google.available()) {
            var resolver = new org.springframework.security.oauth2.client.web.DefaultOAuth2AuthorizationRequestResolver(google.registrations());
            resolver.setAuthorizationRequestCustomizer(org.springframework.security.oauth2.client.web.OAuth2AuthorizationRequestCustomizers.withPkce());
            var users = new org.springframework.security.oauth2.client.oidc.userinfo.OidcUserService();
            users.setRetrieveUserInfo(request -> false);
            http.oauth2Login(oauth -> oauth.clientRegistrationRepository(google.registrations())
                    .authorizedClientRepository(new TransientGoogleTokens())
                    .authorizationEndpoint(endpoint -> endpoint.authorizationRequestResolver(resolver))
                    .userInfoEndpoint(endpoint -> endpoint.oidcUserService(request -> {
                        var user = users.loadUser(request);
                        try { return new GoogleSignIn.GoogleWriter(user, accounts.google(user.getIssuer().toString(), user.getSubject(), user.getFullName())); }
                        catch (WriterAccountException error) { throw new org.springframework.security.oauth2.core.OAuth2AuthenticationException("account_unavailable"); }
                    }))
                    .successHandler((request, response, authentication) -> {
                        sessions.googleSession(((GoogleSignIn.GoogleWriter) authentication.getPrincipal()).account(), request, response);
                        response.setHeader("Cache-Control", "no-store"); response.sendRedirect("/home");
                    })
                    .failureHandler((request, response, error) -> {
                        response.setHeader("Cache-Control", "no-store"); response.sendRedirect("/login?error=google");
                    }));
        }
        return http.build();
    }
}
