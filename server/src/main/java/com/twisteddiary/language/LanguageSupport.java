package com.twisteddiary.language;

import com.twisteddiary.story.StoryContracts.Language;
import java.util.Arrays;
import java.util.List;

/** Published coverage of the deliberately selected models, not a provider fallback list. */
public final class LanguageSupport {
    private LanguageSupport() {}
    public static final List<String> STORIES=Arrays.stream(Language.values()).map(Language::code).toList();
    public static final List<String> SPEECH=List.of("en-IN","hi-IN","bn-IN","gu-IN","kn-IN","ml-IN","mr-IN","od-IN","pa-IN","ta-IN","te-IN",
        "as-IN","brx-IN","doi-IN","kok-IN","ks-IN","mai-IN","mni-IN","ne-IN","sa-IN","sat-IN","sd-IN","ur-IN");
    public static final List<String> FIXTURES=List.of("en-IN","hi-IN");
    public static Language language(String code) { return Arrays.stream(Language.values()).filter(value->value.code().equals(code)).findFirst().orElseThrow(IllegalArgumentException::new); }
    public static boolean speech(String code) { return code!=null && SPEECH.contains(code); }
    public static boolean inputSpeech(String code) { return "unknown".equals(code) || speech(code); }
    public static boolean title(String text, Language language, List<String> names) {
        if(language==Language.EN_IN || names.contains(text.trim())) return true;
        if(language==Language.HI_IN) return com.twisteddiary.text.HindiText.title(text,names);
        return text.codePoints().anyMatch(point->Character.isLetter(point) && Character.UnicodeScript.of(point)==language.script());
    }
}
