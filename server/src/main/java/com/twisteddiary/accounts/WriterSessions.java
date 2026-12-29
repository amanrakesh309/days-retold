package com.twisteddiary.accounts;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.List;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.authentication.session.ChangeSessionIdAuthenticationStrategy;
import org.springframework.security.web.authentication.session.CompositeSessionAuthenticationStrategy;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.csrf.CsrfAuthenticationStrategy;
import org.springframework.security.web.csrf.HttpSessionCsrfTokenRepository;
import org.springframework.stereotype.Component;

@Component
public final class WriterSessions {
    public static final String CONTEXT_KEY = "DAYS_RETOLD_WRITER_CONTEXT";
    private final HttpSessionSecurityContextRepository repository = new HttpSessionSecurityContextRepository();
    public WriterSessions() { repository.setSpringSecurityContextKey(CONTEXT_KEY); }
    HttpSessionSecurityContextRepository repository() { return repository; }
    public static WriterAccount account(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session == null || !(session.getAttribute(CONTEXT_KEY) instanceof SecurityContext context)) return null;
        Authentication authentication = context.getAuthentication();
        return authentication != null && authentication.isAuthenticated() && authentication.getPrincipal() instanceof WriterPrincipal writer
                ? writer.account() : null;
    }
    static void clearOperator(HttpServletRequest request) {
        var session = request.getSession(false);
        if (session != null) session.removeAttribute(HttpSessionSecurityContextRepository.SPRING_SECURITY_CONTEXT_KEY);
    }
    void registerSession(WriterPrincipal writer, HttpServletRequest request, HttpServletResponse response) {
        Authentication authentication = UsernamePasswordAuthenticationToken.authenticated(writer, null, writer.getAuthorities());
        new CompositeSessionAuthenticationStrategy(List.of(new ChangeSessionIdAuthenticationStrategy(),
                new CsrfAuthenticationStrategy(new HttpSessionCsrfTokenRepository()))).onAuthentication(authentication, request, response);
        clearOperator(request); writer.eraseCredentials();
        save(writer, request, response);
    }
    void googleSession(WriterAccount account, HttpServletRequest request, HttpServletResponse response) {
        clearOperator(request);
        var writer = new WriterPrincipal(account, ""); writer.eraseCredentials();
        save(writer, request, response);
    }
    private void save(WriterPrincipal writer, HttpServletRequest request, HttpServletResponse response) {
        Authentication authentication = UsernamePasswordAuthenticationToken.authenticated(writer, null, writer.getAuthorities());
        var context = SecurityContextHolder.createEmptyContext(); context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context); repository.saveContext(context, request, response);
    }
}
