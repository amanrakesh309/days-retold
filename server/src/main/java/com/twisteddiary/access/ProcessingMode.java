package com.twisteddiary.access;

import com.twisteddiary.config.RuntimeMode;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;

@Component
public final class ProcessingMode {
    private final RuntimeMode runtime;
    private final PaidProcessing paid;
    public ProcessingMode(RuntimeMode runtime, PaidProcessing paid) { this.runtime=runtime; this.paid=paid; }
    public String current() {
        if (runtime.profile().equals("sarvam") && paid.available()
                && (OperatorAccess.authenticated(SecurityContextHolder.getContext().getAuthentication()) || writerTranscription())) return "sarvam";
        return runtime.effectiveMode();
    }
    private boolean writerTranscription() {
        var attributes = org.springframework.web.context.request.RequestContextHolder.getRequestAttributes();
        return attributes instanceof org.springframework.web.context.request.ServletRequestAttributes request
                && com.twisteddiary.accounts.WriterSessions.account(request.getRequest()) != null
                && paid.writerTranscriptionAvailable();
    }
}
