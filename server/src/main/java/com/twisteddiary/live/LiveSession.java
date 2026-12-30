package com.twisteddiary.live;

import com.twisteddiary.budget.Allowance;
import com.twisteddiary.budget.PriceBounds;
import com.twisteddiary.budget.Service;
import com.twisteddiary.budget.SpendingLedger;
import com.twisteddiary.providers.sarvam.SarvamRehearsal.VoicePair;
import com.twisteddiary.providers.sarvam.VerifiedFlashVoices;
import com.twisteddiary.story.StoryContracts.Language;
import java.nio.file.Files;
import java.nio.file.LinkOption;
import java.nio.file.Path;
import java.nio.file.attribute.PosixFilePermission;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.EnumMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;
import java.util.UUID;
import tools.jackson.core.StreamReadFeature;
import tools.jackson.databind.DeserializationFeature;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

/** Owner-created private session metadata. Loading it never reads a key or makes a network request. */
public final class LiveSession {
    private static final Set<String> FIELDS = Set.of("schemaVersion", "approved", "sessionId", "issuedAt", "expiresAt", "allowance",
        "databaseBase", "anchor", "ledgerId", "baselineReservedSubunits", "sessionLimitSubunits", "baselineOperationCount", "operationLimit", "services", "pricesConfirmed", "priceReview", "rates", "narration", "writerTranscription", "storyComparison");
    private static final Set<Service> SUPPORTED = Set.of(Service.STORY, Service.TRANSCRIPTION, Service.TRANSLATION, Service.NARRATION);
    private static final int MAX_BYTES = 16_384;
    private final Path file, databaseBase, anchor;
    private final byte[] fingerprint;
    private final UUID sessionId, ledgerId;
    private final Instant issuedAt, expiresAt;
    private final Allowance allowance;
    private final long baseline, ceiling;
    private final long baselineOperations, operationCeiling;
    private final Set<Service> services;
    private final String narrationModel;
    private final Set<VoicePair> narrationVoices;
    private final PriceBounds prices;
    private final boolean writerTranscription;
    private final boolean storyComparison;
    private final Clock clock;

    private LiveSession(Path file, byte[] bytes, JsonNode node, Clock clock) {
        this.file = file; this.clock = clock;
        try {
            fingerprint = MessageDigest.getInstance("SHA-256").digest(bytes);
            requireObject(node, FIELDS);
            long version = integer(node,"schemaVersion");
            if (!Set.of(1L,2L,3L).contains(version) || !node.path("approved").isBoolean() || !node.path("approved").booleanValue()) throw fail("LIVE_APPROVAL_REQUIRED");
            writerTranscription = version == 3 && node.path("writerTranscription").isBoolean() && node.path("writerTranscription").booleanValue();
            if (version == 3 && !writerTranscription || version != 3 && node.has("writerTranscription")) throw fail("LIVE_SESSION_INVALID");
            sessionId = UUID.fromString(text(node, "sessionId")); ledgerId = UUID.fromString(text(node, "ledgerId"));
            issuedAt = Instant.parse(text(node, "issuedAt")); expiresAt = Instant.parse(text(node, "expiresAt"));
            if (!expiresAt.isAfter(issuedAt) || Duration.between(issuedAt, expiresAt).compareTo(writerTranscription ? Duration.ofDays(30) : Duration.ofHours(2)) > 0) throw fail("LIVE_SESSION_INVALID");
            allowance = Allowance.valueOf(text(node, "allowance"));
            // P7 preparation cannot turn the demonstration reserve into an integration allowance.
            if (allowance != Allowance.INTEGRATION) throw fail("LIVE_ALLOWANCE_NOT_APPROVED");
            databaseBase = absolute(text(node, "databaseBase")); anchor = absolute(text(node, "anchor"));
            baseline = integer(node, "baselineReservedSubunits"); long limit = integer(node, "sessionLimitSubunits");
            ceiling = Math.addExact(baseline, limit);
            if (baseline < 0 || limit <= 0 || ceiling > allowance.ceiling()) throw fail("LIVE_SESSION_INVALID");
            if (writerTranscription && (limit > 10_000_000 || !node.has("baselineOperationCount") || !node.has("operationLimit"))) throw fail("LIVE_SESSION_INVALID");
            if (node.has("baselineOperationCount") != node.has("operationLimit")) throw fail("LIVE_SESSION_INVALID");
            baselineOperations=node.has("baselineOperationCount")?integer(node,"baselineOperationCount"):0;
            long operations=node.has("operationLimit")?integer(node,"operationLimit"):Long.MAX_VALUE;
            if (baselineOperations<0 || operations<=0) throw fail("LIVE_SESSION_INVALID");
            operationCeiling=Math.addExact(baselineOperations,operations);
            JsonNode selected = node.get("services");
            if (selected == null || !selected.isArray() || selected.isEmpty() || selected.size() > SUPPORTED.size()) throw fail("LIVE_SERVICES_INVALID");
            Set<Service> allowed = new HashSet<>();
            for (JsonNode value : selected) {
                if (!value.isString()) throw fail("LIVE_SERVICES_INVALID");
                Service service = Service.valueOf(value.stringValue());
                if (!SUPPORTED.contains(service) || service==Service.NARRATION && version!=2) throw fail("NARRATION_NOT_VERIFIED");
                if (!allowed.add(service)) throw fail("LIVE_SERVICES_INVALID");
            }
            services = Set.copyOf(allowed);
            if (node.has("storyComparison") && (!node.get("storyComparison").isBoolean() || !services.contains(Service.STORY))) throw fail("LIVE_SESSION_INVALID");
            storyComparison = node.path("storyComparison").asBoolean(false);
            if (writerTranscription && (!services.equals(Set.of(Service.TRANSCRIPTION)) || operations > 1_000)) throw fail("LIVE_SERVICES_INVALID");
            if(services.contains(Service.NARRATION)) {
                JsonNode narration=node.get("narration");requireObject(narration,Set.of("model","catalogueRevision","voices"));
                if(!VerifiedFlashVoices.MODEL.equals(text(narration,"model")) || !VerifiedFlashVoices.REVISION.equals(text(narration,"catalogueRevision"))) throw fail("NARRATION_NOT_VERIFIED");
                JsonNode voices=narration.get("voices");
                if(voices==null || !voices.isArray() || voices.isEmpty() || voices.size()>VerifiedFlashVoices.voices().size()) throw fail("NARRATION_NOT_VERIFIED");
                Set<VoicePair> verified=new HashSet<>();
                for(JsonNode voice:voices) {
                    requireObject(voice,Set.of("speaker","language"));
                    Language language;
                    try {language=com.twisteddiary.language.LanguageSupport.language(text(voice,"language"));}
                    catch(IllegalArgumentException ignored){throw fail("NARRATION_NOT_VERIFIED");}
                    var pair=new VoicePair(VerifiedFlashVoices.MODEL,text(voice,"speaker"),language);
                    if(!VerifiedFlashVoices.supports(pair) || !verified.add(pair)) throw fail("NARRATION_NOT_VERIFIED");
                }
                narrationModel=VerifiedFlashVoices.MODEL;narrationVoices=Set.copyOf(verified);
            } else {
                if(node.has("narration")) throw fail("NARRATION_NOT_VERIFIED");
                narrationModel="bulbul:v4-pro";narrationVoices=Set.of();
            }
            if (!node.path("pricesConfirmed").isBoolean() || !node.path("pricesConfirmed").booleanValue()
                    || text(node, "priceReview").length() > 240) throw fail("LIVE_PRICES_NOT_CONFIRMED");
            JsonNode rates = node.get("rates"); requireObject(rates, services.contains(Service.NARRATION)
                ? Set.of("storyInput","storyOutput","transcription","translation","narrationFlash")
                : Set.of("storyInput", "storyOutput", "transcription", "translation"));
            var byService = new EnumMap<Service, PriceBounds.Rate>(Service.class);
            if (services.contains(Service.TRANSCRIPTION)) byService.put(Service.TRANSCRIPTION, rate(rates, "transcription"));
            if (services.contains(Service.TRANSLATION)) byService.put(Service.TRANSLATION, rate(rates, "translation"));
            if (services.contains(Service.NARRATION)) byService.put(Service.NARRATION,rate(rates,"narrationFlash"));
            prices = new PriceBounds(byService, services.contains(Service.STORY) ? rate(rates, "storyInput") : null,
                services.contains(Service.STORY) ? rate(rates, "storyOutput") : null);
            if (!activeTime()) throw fail("LIVE_SESSION_EXPIRED");
        } catch (LiveSessionFailure failure) { throw failure; }
        catch (Exception ignored) { throw fail("LIVE_SESSION_INVALID"); }
    }
    public static LiveSession load(Path file, Clock clock) {
        try {
            Path checked = absolute(file.toString()); byte[] bytes = privateBytes(checked);
            JsonNode node = JsonMapper.builder().enable(StreamReadFeature.STRICT_DUPLICATE_DETECTION)
                .enable(DeserializationFeature.FAIL_ON_TRAILING_TOKENS).build().readTree(bytes);
            return new LiveSession(checked, bytes, node, clock);
        } catch (LiveSessionFailure failure) { throw failure; }
        catch (Exception ignored) { throw fail("LIVE_SESSION_INVALID"); }
    }
    public boolean active() {
        try { return activeTime() && MessageDigest.isEqual(fingerprint, MessageDigest.getInstance("SHA-256").digest(privateBytes(file))); }
        catch (Exception ignored) { return false; }
    }
    public void requireActive() { if (!active()) throw fail("LIVE_SESSION_ENDED"); }
    public void require(Service service) {
        requireActive(); if (!services.contains(service)) throw fail("LIVE_SERVICE_NOT_APPROVED");
    }
    public SpendingLedger openLedger() {
        requireActive();
        SpendingLedger ledger = SpendingLedger.open(databaseBase, anchor, ledgerId);
        try {
            checkLedger(ledger);
            return ledger;
        } catch (RuntimeException failure) { ledger.close(); throw fail("LIVE_LEDGER_UNAVAILABLE"); }
    }
    public void checkLedger(SpendingLedger ledger) {
        requireActive();
        if(ledger==null || !ledger.identifies(ledgerId)) throw fail("LIVE_LEDGER_UNAVAILABLE");
        var status=ledger.status();long reserved=status.allowances().get(allowance).reserved();
        if(!status.available() || status.stopped() || reserved<baseline || reserved>=ceiling
                || status.operationCount()<baselineOperations || status.operationCount()>=operationCeiling) throw fail("LIVE_LEDGER_UNAVAILABLE");
    }
    public Set<Service> services() { return services; }
    public boolean writerTranscription() { return writerTranscription; }
    public boolean storyComparison() { return storyComparison; }
    public String narrationModel() { return narrationModel; }
    public Set<VoicePair> narrationVoices() { return narrationVoices; }
    public PriceBounds prices() { return prices; }
    public Allowance allowance() { return allowance; }
    public long absoluteCeiling() { return ceiling; }
    public long operationCeiling() { return operationCeiling; }
    public UUID sessionId() { return sessionId; }
    public Instant expiresAt() { return expiresAt; }
    private boolean activeTime() { Instant now = clock.instant(); return !now.isBefore(issuedAt) && now.isBefore(expiresAt); }
    private static byte[] privateBytes(Path file) throws Exception {
        if (!Files.isRegularFile(file, LinkOption.NOFOLLOW_LINKS) || Files.size(file) < 2 || Files.size(file) > MAX_BYTES) throw fail("LIVE_SESSION_INVALID");
        Set<PosixFilePermission> permissions = Files.getPosixFilePermissions(file, LinkOption.NOFOLLOW_LINKS);
        if (!Set.of(PosixFilePermission.OWNER_READ, PosixFilePermission.OWNER_WRITE).containsAll(permissions)
                || !permissions.contains(PosixFilePermission.OWNER_READ)) throw fail("LIVE_SESSION_NOT_PRIVATE");
        try (var stream = Files.newInputStream(file, LinkOption.NOFOLLOW_LINKS)) {
            byte[] bytes = stream.readNBytes(MAX_BYTES + 1); if (bytes.length > MAX_BYTES) throw fail("LIVE_SESSION_INVALID"); return bytes;
        }
    }
    private static Path absolute(String text) {
        Path path = Path.of(text);
        if (!path.isAbsolute() || !path.normalize().equals(path)) throw fail("LIVE_SESSION_INVALID");
        return path;
    }
    private static void requireObject(JsonNode node, Set<String> fields) {
        if (node == null || !node.isObject()) throw fail("LIVE_SESSION_INVALID");
        for (String field : node.propertyNames()) if (!fields.contains(field)) throw fail("LIVE_SESSION_INVALID");
    }
    private static String text(JsonNode node, String name) {
        JsonNode value = node.get(name);
        if (value == null || !value.isString() || value.stringValue().isBlank() || value.stringValue().length() > 4096
                || value.stringValue().chars().anyMatch(c -> c < 32 || c == 127)) throw fail("LIVE_SESSION_INVALID");
        return value.stringValue();
    }
    private static long integer(JsonNode node, String name) {
        JsonNode value = node.get(name);
        if (value == null || !value.isIntegralNumber() || !value.canConvertToLong()) throw fail("LIVE_SESSION_INVALID");
        return value.longValue();
    }
    private static PriceBounds.Rate rate(JsonNode rates, String name) {
        JsonNode rate = rates.get(name); requireObject(rate, Set.of("numeratorSubunits", "denominatorUnits", "minimumSubunits"));
        return new PriceBounds.Rate(integer(rate, "numeratorSubunits"), integer(rate, "denominatorUnits"), integer(rate, "minimumSubunits"));
    }
    private static LiveSessionFailure fail(String code) { return new LiveSessionFailure(code); }
}
