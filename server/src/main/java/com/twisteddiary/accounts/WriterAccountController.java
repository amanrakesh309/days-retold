package com.twisteddiary.accounts;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.Set;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.web.csrf.CsrfToken;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public final class WriterAccountController {
    private final WriterAccountStore accounts;
    private final WriterSessions sessions;
    private final GoogleSignIn google;
    public WriterAccountController(WriterAccountStore accounts, WriterSessions sessions, GoogleSignIn google) { this.accounts = accounts; this.sessions = sessions; this.google = google; }
    public record Session(int schemaVersion, boolean authenticated, WriterAccount account,
                          boolean registrationAvailable, boolean googleAvailable, String csrfToken) {}
    @GetMapping("/auth/session")
    ResponseEntity<Session> session(HttpServletRequest request, CsrfToken csrf) {
        WriterAccount account = WriterSessions.account(request);
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).body(new Session(1, account != null, account,
                accounts.registrationAvailable(), google.available(), csrf.getToken()));
    }
    @PostMapping(value = "/auth/register", consumes = "application/x-www-form-urlencoded")
    ResponseEntity<java.util.Map<String, Boolean>> register(HttpServletRequest request, HttpServletResponse response) {
        if (WriterSessions.account(request) != null) throw new WriterAccountException(409, "ALREADY_SIGNED_IN");
        if (request.getContentLengthLong() > 8192 || !Set.of("username", "password", "confirmation", "displayName").containsAll(request.getParameterMap().keySet()))
            throw new WriterAccountException(400, "INVALID_ACCOUNT");
        var writer = accounts.register(request.getParameter("username"), request.getParameter("displayName"),
                request.getParameter("password"), request.getParameter("confirmation"));
        sessions.registerSession(writer, request, response);
        return ResponseEntity.status(201).cacheControl(CacheControl.noStore()).body(java.util.Map.of("authenticated", true));
    }
    @ExceptionHandler(WriterAccountException.class)
    ResponseEntity<AccountResponses.Error> failure(WriterAccountException error) {
        return ResponseEntity.status(error.status).cacheControl(CacheControl.noStore()).body(AccountResponses.error(error.code));
    }
}
