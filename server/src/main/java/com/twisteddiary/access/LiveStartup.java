package com.twisteddiary.access;

import com.twisteddiary.budget.SpendingLedger;
import com.twisteddiary.live.LiveSession;
import com.twisteddiary.live.LiveSessionFailure;
import java.nio.file.Path;
import java.time.Clock;
import java.util.Arrays;
import java.util.function.Supplier;

/** Startup admission reads a provider key last. Environment flags are not an approval source. */
final class LiveStartup {
    record Result(PaidProcessing processing, String code) {}
    @FunctionalInterface interface Factory { PaidProcessing create(LiveSession session, SpendingLedger ledger, String credential); }
    static Result configure(String profile, String[] arguments, boolean operatorConfigured, Supplier<String> credential,
            Factory factory, Clock clock) {
        return configure(profile, arguments, operatorConfigured, false, credential, factory, clock);
    }
    static Result configure(String profile, String[] arguments, boolean operatorConfigured, boolean hosted,
            Supplier<String> credential, Factory factory, Clock clock) {
        if (!"sarvam".equals(profile)) return disabled("OFFLINE_PROFILE");
        var options=Arrays.stream(arguments).filter(value->value.equals("--live-session") || value.startsWith("--live-session=")).toList();
        if(options.isEmpty()) return disabled("LIVE_SESSION_REQUIRED");
        if(options.size()!=1 || !options.getFirst().startsWith("--live-session=") || options.getFirst().length()==15) return disabled("LIVE_SESSION_INVALID");
        if(!operatorConfigured && !hosted) return disabled("LIVE_OPERATOR_REQUIRED");
        SpendingLedger ledger=null;
        try {
            LiveSession session=LiveSession.load(Path.of(options.getFirst().substring("--live-session=".length())),clock);
            if (session.writerTranscription() && !hosted) return disabled("LIVE_HOST_REQUIRED");
            if (!session.writerTranscription() && !operatorConfigured) return disabled("LIVE_OPERATOR_REQUIRED");
            ledger=session.openLedger();
            String key=credential.get();
            if(key==null || key.isBlank()) {ledger.close();return disabled("LIVE_KEY_NOT_CONFIGURED");}
            session.requireActive();
            return new Result(factory.create(session,ledger,key),"LIVE_SESSION_READY");
        } catch(LiveSessionFailure failure) {if(ledger!=null)ledger.close();return disabled(failure.code());}
        catch(RuntimeException failure) {if(ledger!=null)ledger.close();return disabled("LIVE_CONFIGURATION_UNAVAILABLE");}
    }
    private static Result disabled(String code) {return new Result(PaidProcessing.disabled(),code);}
}
