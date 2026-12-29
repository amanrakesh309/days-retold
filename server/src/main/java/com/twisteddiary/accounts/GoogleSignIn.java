package com.twisteddiary.accounts;

import java.net.URI;
import java.util.List;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.core.env.Environment;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.oauth2.client.registration.ClientRegistration;
import org.springframework.security.oauth2.client.registration.ClientRegistrationRepository;
import org.springframework.security.config.oauth2.client.CommonOAuth2Provider;
import org.springframework.security.oauth2.core.oidc.user.DefaultOidcUser;
import org.springframework.security.oauth2.core.oidc.user.OidcUser;
import org.springframework.stereotype.Component;

/** Fixed Google endpoints; constructing this configuration makes no network request. */
@Component
public final class GoogleSignIn {
    private final ClientRegistration registration;
    @Autowired public GoogleSignIn(Environment environment) { registration = configured(environment); }
    GoogleSignIn(ClientRegistration registration) { this.registration = registration; }
    public boolean available() { return registration != null; }
    boolean requiresSecureCookie() { return registration != null && registration.getRedirectUri().startsWith("https://"); }
    ClientRegistrationRepository registrations() { return id -> "google".equals(id) ? registration : null; }
    private static ClientRegistration configured(Environment environment) {
        if (!environment.getProperty("twisted-diary.accounts.google.enabled", Boolean.class, false)) return null;
        String id = environment.getProperty("twisted-diary.accounts.google.client-id", "");
        String secret = environment.getProperty("twisted-diary.accounts.google.client-secret", "");
        String base = environment.getProperty("twisted-diary.accounts.google.public-base-url", "");
        if (id.isBlank() || secret.isBlank() || !safeOrigin(base)) return null;
        return CommonOAuth2Provider.GOOGLE.getBuilder("google").clientId(id).clientSecret(secret)
                .scope("openid", "profile").issuerUri("https://accounts.google.com")
                .redirectUri(base.replaceAll("/$", "") + "/login/oauth2/code/google").build();
    }
    private static boolean safeOrigin(String base) {
        try {
            URI uri = URI.create(base);
            return uri.getHost() != null && uri.getUserInfo() == null && uri.getQuery() == null && uri.getFragment() == null
                    && (uri.getPath().isEmpty() || uri.getPath().equals("/"))
                    && (uri.getScheme().equals("https") || uri.getScheme().equals("http")
                    && List.of("localhost", "127.0.0.1", "[::1]").contains(uri.getHost()));
        } catch (RuntimeException ignored) { return false; }
    }
    static final class GoogleWriter extends DefaultOidcUser {
        private final WriterAccount account;
        GoogleWriter(OidcUser user, WriterAccount account) {
            super(List.of(new SimpleGrantedAuthority("ROLE_WRITER")), user.getIdToken()); this.account = account;
        }
        WriterAccount account() { return account; }
    }
}
