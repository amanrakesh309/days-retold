package com.twisteddiary.access;

import com.twisteddiary.config.RuntimeMode;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.security.crypto.factory.PasswordEncoderFactories;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.csrf.CsrfFilter;
import org.springframework.security.web.csrf.CsrfTokenRequestAttributeHandler;

@Configuration(proxyBeanMethods=false)
public class SecurityConfiguration {
    @Bean PasswordEncoder operatorPasswordEncoder() { return PasswordEncoderFactories.createDelegatingPasswordEncoder(); }
    @Bean UserDetailsService operatorUsers(OperatorAccess operator) {
        return username -> {
            if (!operator.available() || !operator.username().equals(username)) throw new UsernameNotFoundException("Operator unavailable.");
            return User.withUsername(operator.username()).password(operator.passwordHash()).roles("OPERATOR").build();
        };
    }
    @Bean SecurityFilterChain applicationSecurity(HttpSecurity http, RuntimeMode runtime, PaidProcessing paid) throws Exception {
        http.requestCache(cache -> cache.disable())
                .csrf(csrf -> csrf.csrfTokenRequestHandler(new CsrfTokenRequestAttributeHandler()))
                .addFilterBefore(new OriginAndRateFilter(), CsrfFilter.class)
                .addFilterAfter(new ProcessingAvailabilityFilter(runtime, paid), AuthorizationFilter.class)
                .authorizeHttpRequests(auth -> {
                    if (runtime.profile().equals("sarvam")) auth.requestMatchers(HttpMethod.POST, "/api/v1/**").hasRole("OPERATOR");
                    auth.anyRequest().permitAll();
                })
                .exceptionHandling(errors -> errors
                        .authenticationEntryPoint((request, response, error) -> SecurityResponses.error(request, response, 401, "UNAUTHENTICATED"))
                        .accessDeniedHandler((request, response, error) -> SecurityResponses.error(request, response, 403, error instanceof org.springframework.security.web.csrf.CsrfException ? "CSRF_REQUIRED" : "ACCESS_DENIED")))
                .formLogin(form -> form.loginPage("/operator").loginProcessingUrl("/session/login")
                        .successHandler((request, response, auth) -> SecurityResponses.session(response, true))
                        .failureHandler((request, response, error) -> SecurityResponses.error(request, response, 401, "UNAUTHENTICATED")))
                .logout(logout -> logout.logoutUrl("/session/logout").deleteCookies("JSESSIONID")
                        .logoutSuccessHandler((request, response, auth) -> SecurityResponses.session(response, false)))
                .sessionManagement(session -> session.sessionFixation(fixation -> fixation.changeSessionId()))
                .headers(headers -> headers.frameOptions(frame -> frame.deny()));
        return http.build();
    }
}
