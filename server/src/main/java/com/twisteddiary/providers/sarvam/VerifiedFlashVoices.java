package com.twisteddiary.providers.sarvam;

import com.twisteddiary.story.StoryContracts.Language;
import java.util.Set;

/** Reviewed model/language pairs from Sarvam's public voice catalogue; no voice or model fallback. */
public final class VerifiedFlashVoices {
    public static final String MODEL = "bulbul:v4-flash";
    public static final String REVISION = "sarvam-catalogue-2026-12-28";
    public static final String SOURCE = "https://docs.sarvam.ai/api/api-guides-tutorials/text-to-speech/voices";
    private static final Set<SarvamRehearsal.VoicePair> VOICES = Set.of(
        new SarvamRehearsal.VoicePair(MODEL,"sanchita_en_companion",Language.EN_IN),
        new SarvamRehearsal.VoicePair(MODEL,"aparna_en_edtech",Language.EN_IN),
        new SarvamRehearsal.VoicePair(MODEL,"anand_hi_documentary",Language.HI_IN),
        new SarvamRehearsal.VoicePair(MODEL,"roopa_hi_companion",Language.HI_IN),
        new SarvamRehearsal.VoicePair(MODEL,"arnab_bn_conversation",Language.BN_IN),
        new SarvamRehearsal.VoicePair(MODEL,"roopa_bn_conversational",Language.BN_IN),
        new SarvamRehearsal.VoicePair(MODEL,"bhavik_gu_conversation",Language.GU_IN),
        new SarvamRehearsal.VoicePair(MODEL,"pooja_gu_conversational",Language.GU_IN),
        new SarvamRehearsal.VoicePair(MODEL,"chaitra_kn_narration",Language.KN_IN),
        new SarvamRehearsal.VoicePair(MODEL,"prajwal_kn_narration",Language.KN_IN),
        new SarvamRehearsal.VoicePair(MODEL,"anagha_ml_companion",Language.ML_IN),
        new SarvamRehearsal.VoicePair(MODEL,"midhun_ml_companion",Language.ML_IN),
        new SarvamRehearsal.VoicePair(MODEL,"mrunal_mr_narration",Language.MR_IN),
        new SarvamRehearsal.VoicePair(MODEL,"mukul_mr_stories",Language.MR_IN),
        new SarvamRehearsal.VoicePair(MODEL,"debasish_or_narration",Language.OD_IN),
        new SarvamRehearsal.VoicePair(MODEL,"barsha_or_stories",Language.OD_IN),
        new SarvamRehearsal.VoicePair(MODEL,"harpreet_pa_narration",Language.PA_IN),
        new SarvamRehearsal.VoicePair(MODEL,"anand_pa_conversation",Language.PA_IN),
        new SarvamRehearsal.VoicePair(MODEL,"gokul_ta_narration",Language.TA_IN),
        new SarvamRehearsal.VoicePair(MODEL,"meenakshi_ta_narration",Language.TA_IN),
        new SarvamRehearsal.VoicePair(MODEL,"kavitha_te_narration",Language.TE_IN),
        new SarvamRehearsal.VoicePair(MODEL,"tarun_te_narration",Language.TE_IN));
    private VerifiedFlashVoices() {}
    public static boolean supports(SarvamRehearsal.VoicePair voice) { return VOICES.contains(voice); }
    public static Set<SarvamRehearsal.VoicePair> voices() { return VOICES; }
    public static String label(String speaker) {
        return switch(speaker) {
            case "sanchita_en_companion" -> "Sanchita";
            case "aparna_en_edtech" -> "Aparna";
            case "anand_hi_documentary" -> "Anand";
            case "roopa_hi_companion" -> "Roopa";
            default -> VOICES.stream().anyMatch(voice->voice.speaker().equals(speaker))
                ? Character.toUpperCase(speaker.charAt(0))+speaker.substring(1,speaker.indexOf('_')) : speaker;
        };
    }
}
