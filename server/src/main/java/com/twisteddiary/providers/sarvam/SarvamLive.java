package com.twisteddiary.providers.sarvam;

import com.twisteddiary.budget.Service;
import com.twisteddiary.live.LiveSession;
import com.twisteddiary.providers.DisabledProviders;
import com.twisteddiary.speech.Narrator;
import java.time.Duration;

/** Explicit P7 construction path. Fixed HTTPS host; no host override, fallback, retry or Pro client. */
public final class SarvamLive {
    private SarvamLive() {}
    public static SarvamRehearsal.Adapters create(LiveSession session, String credential) {
        session.requireActive();
        var story = session.services().contains(Service.STORY) ? SarvamTransport.authorised(session,credential,Duration.ofSeconds(30)) : null;
        var speech = session.services().contains(Service.TRANSCRIPTION) || session.services().contains(Service.TRANSLATION)
            ? SarvamTransport.authorised(session,credential,Duration.ofSeconds(20)) : null;
        Narrator flash = session.services().contains(Service.NARRATION)
            ? new SarvamNarrator(SarvamTransport.authorised(session,credential,Duration.ofSeconds(20)),session.narrationVoices(),VerifiedFlashVoices.MODEL) : new DisabledProviders.Narration();
        return new SarvamRehearsal.Adapters(
            story == null ? new DisabledProviders.Story() : request -> SarvamRehearsal.story(story,request,session.storyComparison()),
            session.services().contains(Service.TRANSCRIPTION) ? request -> SarvamRehearsal.transcribe(speech,request) : new DisabledProviders.Transcription(),
            session.services().contains(Service.TRANSLATION) ? request -> SarvamRehearsal.translate(speech,request) : new DisabledProviders.Translation(),
            new DisabledProviders.Narration(), flash);
    }
}
