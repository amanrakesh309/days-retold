package com.twisteddiary.speech;

import com.twisteddiary.providers.sarvam.SarvamRehearsal.VoicePair;
import com.twisteddiary.story.StoryContracts.*;
import com.twisteddiary.story.StoryFailure;
import com.twisteddiary.story.StoryPayloadValidator;
import com.twisteddiary.text.PlainText;
import java.util.Set;
import java.util.UUID;
import java.util.Locale;
import tools.jackson.databind.JsonNode;

public final class NarrationRequestValidator {
    private NarrationRequestValidator() {}
    public static Narrator.Request request(byte[] bytes) {
        var value=new StoryPayloadValidator().json(bytes,false);
        var fields=Set.of("playbackId","partIndex","partCount","language","voiceId","delivery","text","emotion","soundAfter","rulesVersion");
        if (!value.isObject() || value.size()!=10 || !fields.containsAll(value.propertyNames())) throw invalid();
        try {
            String id=text(value,"playbackId");
            UUID playback=UUID.fromString(id);
            if (!playback.toString().equals(id.toLowerCase(Locale.ROOT))) throw invalid();
            Language language=switch(text(value,"language")) { case "en-IN"->Language.EN_IN; case "hi-IN"->Language.HI_IN; default->throw invalid(); };
            Narrator.Delivery delivery=switch(text(value,"delivery")) {case "plain"->Narrator.Delivery.PLAIN;case "directed"->Narrator.Delivery.DIRECTED;default->throw invalid();};
            Emotion emotion=value.get("emotion").isNull()?null:Emotion.valueOf(text(value,"emotion").toUpperCase(Locale.ROOT));
            Sound sound=value.get("soundAfter").isNull()?null:Sound.valueOf(text(value,"soundAfter"));
            // The wire vocabulary is exact; case variants cannot introduce a new direction.
            if (emotion!=null && !text(value,"emotion").equals(emotion.name().toLowerCase(Locale.ROOT))) throw invalid();
            return new Narrator.Request(playback,integer(value,"partIndex"),integer(value,"partCount"),language,text(value,"voiceId"),delivery,text(value,"text"),emotion,sound,integer(value,"rulesVersion"));
        } catch (IllegalArgumentException | NullPointerException ignored) { throw invalid(); }
    }
    public static String validate(Narrator.Request request, Set<VoicePair> voices, String model) {
        if (request==null || request.playbackId()==null || request.rulesVersion()!=1
                || request.partCount()<1 || request.partCount()>8 || request.partIndex()<0 || request.partIndex()>=request.partCount()
                || request.language()==null || request.delivery()==null
                || !Set.of("bulbul:v4-pro","bulbul:v4-flash").contains(model)) throw invalid();
        if (!voices.contains(new VoicePair(model,request.voiceId(),request.language()))) throw new StoryFailure(422,"UNSUPPORTED_VOICE",false);
        if (request.delivery()==Narrator.Delivery.PLAIN && (request.emotion()!=null || request.soundAfter()!=null)
                || model.equals("bulbul:v4-flash") && request.delivery()!=Narrator.Delivery.PLAIN) throw invalid();
        String text=request.text();
        if (!PlainText.valid(text,500) || text.indexOf('<')>=0 || text.indexOf('>')>=0
                || text.matches("(?s).*\\[(?:[A-Z][A-Z0-9_]*|happy|sad|angry|fear|confused|lust|whisper|shout)\\].*")) throw invalid();
        String script=(request.emotion()==null?"":"<"+request.emotion().name().toLowerCase(Locale.ROOT)+">")+text
                +(request.soundAfter()==null?"":" ["+request.soundAfter().name()+"]");
        if (script.length()>500 || script.codePointCount(0,script.length())>500) throw invalid();
        return script;
    }
    private static String text(JsonNode value,String field) {var node=value.get(field);if(node==null || !node.isString()) throw invalid();return node.stringValue();}
    private static int integer(JsonNode value,String field) {var node=value.get(field);if(node==null || !node.isIntegralNumber() || !node.canConvertToInt()) throw invalid();return node.intValue();}
    private static StoryFailure invalid() {return new StoryFailure(422,"INVALID_NARRATION_REQUEST",false);}
}
