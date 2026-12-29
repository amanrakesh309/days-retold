package com.twisteddiary.accounts;

import static org.assertj.core.api.Assertions.assertThat;
import org.junit.jupiter.api.Test;
import org.springframework.mock.env.MockEnvironment;

class GoogleConfigurationTest {
    @Test void googleNeedsAnExplicitEnableAndCompleteSafeConfiguration() {
        assertThat(new GoogleSignIn(new MockEnvironment()).available()).isFalse();
        var environment = new MockEnvironment().withProperty("twisted-diary.accounts.google.client-id", "fictional-client")
                .withProperty("twisted-diary.accounts.google.client-secret", "fictional-secret")
                .withProperty("twisted-diary.accounts.google.public-base-url", "http://localhost:8087");
        assertThat(new GoogleSignIn(environment).available()).isFalse();
        environment.withProperty("twisted-diary.accounts.google.enabled", "true");
        assertThat(new GoogleSignIn(environment).available()).isTrue();
        environment.withProperty("twisted-diary.accounts.google.public-base-url", "http://public-fictional.example");
        assertThat(new GoogleSignIn(environment).available()).isFalse();
        environment.withProperty("twisted-diary.accounts.google.public-base-url", "https://fictional.example/path?callback=other");
        assertThat(new GoogleSignIn(environment).available()).isFalse();
    }
    @Test void callbacksUseTheConfiguredOriginAndFixedGoogleEndpoints() {
        var google = new GoogleSignIn(new MockEnvironment().withProperty("twisted-diary.accounts.google.enabled", "true")
                .withProperty("twisted-diary.accounts.google.client-id", "fictional-client")
                .withProperty("twisted-diary.accounts.google.client-secret", "fictional-secret")
                .withProperty("twisted-diary.accounts.google.public-base-url", "https://fictional.example"));
        var registration = google.registrations().findByRegistrationId("google");
        assertThat(registration.getRedirectUri()).isEqualTo("https://fictional.example/login/oauth2/code/google");
        assertThat(registration.getProviderDetails().getAuthorizationUri()).isEqualTo("https://accounts.google.com/o/oauth2/v2/auth");
        assertThat(registration.getProviderDetails().getIssuerUri()).isEqualTo("https://accounts.google.com");
        assertThat(google.registrations().findByRegistrationId("unrecognised")).isNull();
    }
}
