package com.twisteddiary.access;

import com.twisteddiary.budget.Allowance;
import com.twisteddiary.budget.BudgetFailure;
import com.twisteddiary.budget.PriceBounds;
import com.twisteddiary.budget.Service;
import com.twisteddiary.budget.SpendingLedger;
import com.twisteddiary.budget.StopReason;
import com.twisteddiary.providers.sarvam.ProviderFailure;
import com.twisteddiary.providers.sarvam.SarvamRehearsal;
import com.twisteddiary.providers.sarvam.SarvamLive;
import com.twisteddiary.live.LiveSession;
import com.twisteddiary.live.LiveSessionFailure;
import com.twisteddiary.speech.NarrationRequestValidator;
import com.twisteddiary.speech.Narrator;
import com.twisteddiary.speech.Transcriber;
import com.twisteddiary.speech.WavValidator;
import com.twisteddiary.story.StoryContracts;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.story.StoryPayloadValidator;
import com.twisteddiary.text.PlainText;
import com.twisteddiary.translation.TranslationValidator;
import com.twisteddiary.translation.Translator;
import java.net.URI;
import java.time.Duration;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.UUID;
import java.util.function.Supplier;
import java.util.stream.Collectors;
import tools.jackson.databind.json.JsonMapper;
import org.slf4j.LoggerFactory;

/** Explicit loopback-only spending rehearsal; the production bean remains disabled throughout P4. */
public final class PaidProcessing implements AutoCloseable {
    private final SarvamRehearsal.Adapters adapters;
    private final SpendingLedger ledger;
    private final PriceBounds prices;
    private final Allowance allowance;
    private final String narrationModel;
    private final Set<SarvamRehearsal.VoicePair> voices;
    private final LiveSession session;
    private final StoryPayloadValidator stories = new StoryPayloadValidator();
    private final JsonMapper mapper = JsonMapper.builder().build();

    private PaidProcessing(SarvamRehearsal.Adapters adapters, SpendingLedger ledger, PriceBounds prices,
            Allowance allowance, String narrationModel, Set<SarvamRehearsal.VoicePair> voices) {
        this(adapters,ledger,prices,allowance,narrationModel,voices,null);
    }
    private PaidProcessing(SarvamRehearsal.Adapters adapters, SpendingLedger ledger, PriceBounds prices,
            Allowance allowance, String narrationModel, Set<SarvamRehearsal.VoicePair> voices, LiveSession session) {
        this.adapters = adapters; this.ledger = ledger; this.prices = prices; this.session=session;
        this.allowance = allowance; this.narrationModel = narrationModel; this.voices = voices;
    }
    public static PaidProcessing disabled() {
        return new PaidProcessing(null, null, null, null, "bulbul:v4-pro", Set.of());
    }
    public static PaidProcessing authorised(LiveSession session, SpendingLedger ledger, String credential) {
        session.checkLedger(ledger);
        return new PaidProcessing(SarvamLive.create(session,credential),ledger,session.prices(),session.allowance(),session.narrationModel(),session.narrationVoices(),session);
    }
    /** Package-only fixture seam: exercises the same session gate without constructing any paid client. */
    static PaidProcessing authorisedFixture(LiveSession session, SpendingLedger ledger, SarvamRehearsal.Adapters adapters) {
        session.checkLedger(ledger);return new PaidProcessing(adapters,ledger,session.prices(),session.allowance(),session.narrationModel(),session.narrationVoices(),session);
    }
    /** This factory accepts no real host, external credential source or environment-based enablement. */
    public static PaidProcessing rehearse(URI endpoint, String fictionalKey, Set<SarvamRehearsal.VoicePair> voices,
            SpendingLedger ledger, PriceBounds prices, Allowance allowance, String narrationModel, Duration timeout) {
        Objects.requireNonNull(ledger); Objects.requireNonNull(prices); Objects.requireNonNull(allowance);
        if (!Set.of("bulbul:v4-pro", "bulbul:v4-flash").contains(narrationModel)) {
            throw new IllegalArgumentException("Only an explicit supported rehearsal model is allowed.");
        }
        Set<SarvamRehearsal.VoicePair> verified = Set.copyOf(voices);
        var adapters = SarvamRehearsal.create(endpoint, fictionalKey, verified, timeout);
        Set<SarvamRehearsal.VoicePair> selected = verified.stream().filter(voice -> voice.model().equals(narrationModel)).collect(Collectors.toUnmodifiableSet());
        return new PaidProcessing(adapters, ledger, prices, allowance, narrationModel, selected);
    }
    public boolean configured() { return adapters != null; }
    public boolean available() {
        if (!configured() || (session != null && !session.active())) return false;
        var status = ledger.status();
        return status.available() && !status.stopped() && (session==null || (status.allowances().get(allowance).reserved()<session.absoluteCeiling() && status.operationCount()<session.operationCeiling()));
    }
    public boolean supports(Service service) { return available() && (session==null || session.services().contains(service)); }
    /** A separate owner-approved hosted grant; writer login itself never creates an allowance or operator role. */
    public boolean writerTranscriptionAvailable() { return session != null && session.writerTranscription() && supports(Service.TRANSCRIPTION); }
    public Set<SarvamRehearsal.VoicePair> voices() { return voices; }
    public String narrationModel() { return narrationModel; }
    public boolean directionEnabled() { return supports(Service.NARRATION) && !voices.isEmpty() && narrationModel.equals("bulbul:v4-pro"); }
    public String codec() { return narrationModel.equals("bulbul:v4-pro") ? "audio/wav" : "audio/mpeg"; }

    public StoryContracts.Response story(UUID operation, StoryContracts.Request request) {
        requireConfigured(Service.STORY);
        StoryContracts.Request validated = validatedStory(request);
        long bound = bound(() -> prices.story(SarvamRehearsal.storyBound(validated), 768));
        return dispatch(operation, Service.STORY, bound,
            () -> stories.response(adapters.story().generate(validated), validated));
    }
    public Transcriber.Response transcribe(UUID operation, Transcriber.Request request) {
        requireConfigured(Service.TRANSCRIPTION);
        if (request == null || request.wav() == null || request.mode() == null || !com.twisteddiary.language.LanguageSupport.inputSpeech(request.languageCode())) throw new StoryFailure(422, "INVALID_AUDIO", false);
        // Own this bounded in-memory copy so validation, billing duration and forwarded bytes cannot diverge.
        Transcriber.Request validated = new Transcriber.Request(request.wav().clone(), request.mode(), request.languageCode());
        WavValidator.validate(validated.wav());
        long samples = (validated.wav().length - 44L) / 2;
        long milliseconds = (samples * 1000 + 15_999) / 16_000;
        // Public REST pricing bills whole seconds; partial seconds must round up before reservation.
        milliseconds = ((milliseconds + 999) / 1000) * 1000;
        final long billedMilliseconds = milliseconds;
        long bound = bound(() -> prices.charge(Service.TRANSCRIPTION, billedMilliseconds));
        return dispatch(operation, Service.TRANSCRIPTION, bound, () -> {
            var result = adapters.transcription().transcribe(validated);
            if (result == null || !PlainText.valid(result.transcript(), 8000)
                    || (result.detectedLanguage() != null && !com.twisteddiary.language.LanguageSupport.speech(result.detectedLanguage()))) throw invalid();
            return result;
        });
    }
    public Translator.Response translate(UUID operation, Translator.Request request) {
        requireConfigured(Service.TRANSLATION);
        Translator.Request validated = TranslationValidator.request(mapper.writeValueAsBytes(request));
        long units = com.twisteddiary.translation.TranslationContent.prepare(validated).units();
        long bound = bound(() -> prices.charge(Service.TRANSLATION, units));
        return dispatch(operation, Service.TRANSLATION, bound, () -> {
            var result = adapters.translation().translate(validated);
            if (result == null) throw invalid();
            return TranslationValidator.response(result, validated);
        });
    }
    public Narrator.Clip narrate(UUID operation, Narrator.Request request) {
        requireConfigured(Service.NARRATION);
        String script = NarrationRequestValidator.validate(request, voices, narrationModel);
        long units = Math.max(script.length(), script.codePointCount(0, script.length()));
        long bound = bound(() -> prices.charge(Service.NARRATION, units));
        return dispatch(operation, Service.NARRATION, bound, () -> {
            Narrator narrator = narrationModel.equals("bulbul:v4-pro") ? adapters.proNarrator() : adapters.flashNarrator();
            Narrator.Clip clip = narrator.narrate(request);
            if (clip == null || !"sarvam".equals(clip.provider()) || !narrationModel.equals(clip.model())
                    || !codec().equals(clip.contentType()) || clip.bytes() == null || clip.bytes().length == 0) throw invalid();
            return clip;
        });
    }

    private StoryContracts.Request validatedStory(StoryContracts.Request request) {
        if (request == null) throw new StoryFailure(422, "INVALID_STORY_REQUEST", false);
        Map<String, Object> input = new LinkedHashMap<>();
        input.put("excerpt", request.excerpt()); input.put("style", request.style()); input.put("language", request.language());
        if (request.context() != null) {
            StoryContracts.Context context = request.context();
            Map<String, Object> fields = new LinkedHashMap<>();
            fields.put("setting", context.setting());
            if (context.alias() != null) fields.put("alias", context.alias());
            if (context.facts() != null) fields.put("facts", context.facts());
            if (context.recap() != null) fields.put("recap", context.recap());
            if (context.thread() != null) fields.put("thread", context.thread());
            if (context.nameHint() != null) fields.put("nameHint", context.nameHint());
            if (context.requiredDetail() != null) fields.put("requiredDetail", context.requiredDetail());
            if (context.recentChapters() != null) fields.put("recentChapters", context.recentChapters());
            if (context.resolvedThreads() != null) fields.put("resolvedThreads", context.resolvedThreads());
            if (context.lastSceneEnding() != null) fields.put("lastSceneEnding", context.lastSceneEnding());
            // Keep an illegal comedy context visible to strict validation rather than silently dropping it.
            input.put("context", fields);
        }
        return stories.request(mapper.writeValueAsBytes(input));
    }

    private <T> T dispatch(UUID operation, Service service, long bound, Supplier<T> call) {
        try {
            if(session!=null) session.require(service);
            ledger.reserveWithin(operation, allowance, service, bound,session==null?allowance.ceiling():session.absoluteCeiling(),session==null?Long.MAX_VALUE:session.operationCeiling());
        }
        catch (LiveSessionFailure failure) { throw new StoryFailure(503,failure.code(),false); }
        catch (BudgetFailure failure) { throw mapped(failure); }
        try {
            T result = call.get();
            ledger.complete(operation);
            return result;
        } catch (ProviderFailure failure) {
            halt(operation, failure.status() == 402 || failure.code().equals("PROVIDER_QUOTA_EXHAUSTED")
                ? StopReason.PAYMENT_REQUIRED : StopReason.UNCERTAIN_DEBIT);
            // Fixed metadata only. Never attach the exception, request, credential or provider body.
            LoggerFactory.getLogger(PaidProcessing.class).warn(
                "Paid processing paused: service={}, category={}, upstreamStatus={}, providerCode={}, reservationRetained=true",
                service, failure.category(), failure.upstreamStatus(), failure.providerCode());
            throw new StoryFailure(failure.status(), failure.code(), false);
        } catch (BudgetFailure failure) {
            halt(operation, StopReason.UNCERTAIN_DEBIT);
            throw mapped(failure);
        } catch (StoryFailure failure) {
            halt(operation, StopReason.UNCERTAIN_DEBIT);
            throw failure;
        } catch (RuntimeException failure) {
            halt(operation, StopReason.UNCERTAIN_DEBIT);
            throw invalid();
        }
    }
    private void halt(UUID operation, StopReason reason) {
        // Preserve cancellation while allowing the durable uncertainty stop to reach disk.
        boolean interrupted = Thread.interrupted();
        try { ledger.stop(operation, reason); }
        catch (BudgetFailure ignored) { /* The ledger itself fails closed; the original reservation is retained. */ }
        finally { if (interrupted) Thread.currentThread().interrupt(); }
    }
    private long bound(Supplier<Long> estimate) {
        try { return estimate.get(); }
        catch (BudgetFailure failure) { throw mapped(failure); }
    }
    private void requireConfigured(Service service) {
        if (!configured()) throw new StoryFailure(503, "LIVE_PROCESSING_DISABLED", false);
        if(session!=null) try {session.require(service);}catch(LiveSessionFailure failure){throw new StoryFailure(503,failure.code(),false);}
    }
    @Override public void close() { if(ledger!=null) ledger.close(); }
    private static StoryFailure mapped(BudgetFailure failure) { return new StoryFailure(failure.status(), failure.code(), false); }
    private static StoryFailure invalid() { return new StoryFailure(502, "INVALID_PROVIDER_RESPONSE", false); }
}
