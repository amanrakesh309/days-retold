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
        if (runtime.profile().equals("sarvam") && paid.configured()
                && OperatorAccess.authenticated(SecurityContextHolder.getContext().getAuthentication())) return "sarvam";
        return runtime.effectiveMode();
    }
}
