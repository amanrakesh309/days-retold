package com.twisteddiary.speech;

import java.util.ArrayList;
import java.util.List;
import java.util.HashMap;
import java.util.HashSet;
import java.util.Set;
import java.util.regex.Pattern;

/** Pure text planning only. This class creates no provider client and dispatches no audio. */
public final class NarrationPlanner {
    private NarrationPlanner() {}
    private static final Set<String> EMOTIONS = Set.of("happy", "sad", "angry", "fear", "confused", "lust", "whisper", "shout");
    private static final Set<String> SOUNDS = Set.of("LAUGH", "CRY", "SIGH", "COUGH");
    private static final String WS = "[\\x09-\\x0D\\x20\\xA0\\x{1680}\\x{2000}-\\x{200A}\\x{2028}\\x{2029}\\x{202F}\\x{205F}\\x{3000}\\x{FEFF}]";
    private static final Pattern ABBREVIATION = Pattern.compile("(?:\\b(?:Mr|Mrs|Ms|Dr|Prof|Sr|Jr|St|vs|etc)|\\b[A-Z])\\." + WS + "+\\p{L}");
    public record Cue(int sentence, String emotion, String soundAfter) {}

    /** Spans include trailing whitespace so joining them reconstructs the original. */
    public static List<String> splitSentences(String text) {
        var spans = new ArrayList<String>();
        int start = 0;
        for (int i = 0; i < text.length(); i++) {
            if (!isPunctuation(text.charAt(i))) continue;
            int runStart = i;
            while (i + 1 < text.length() && isPunctuation(text.charAt(i + 1))) i++;
            int runEnd = i + 1;
            int end = runEnd;
            while (end < text.length() && "\"'”’»)]}".indexOf(text.charAt(end)) >= 0) end++;
            if (end < text.length() && !isWhitespace(text.charAt(end))) continue;
            while (end < text.length() && isWhitespace(text.charAt(end))) end++;
            if (text.substring(runStart, runEnd).matches("\\.{2,}") && end < text.length() && (Character.isLetter(text.codePointAt(end)) && !Character.isUpperCase(text.codePointAt(end)))) continue;
            spans.add(text.substring(start, end));
            start = end;
            i = end - 1;
        }
        if (start < text.length()) spans.add(text.substring(start));
        return List.copyOf(spans);
    }
    private static boolean isPunctuation(char value) { return ".!?।॥".indexOf(value) >= 0; }
    private static boolean isWhitespace(char value) {
        return (value >= '\t' && value <= '\r') || value == ' ' || value == '\u00A0' || value == '\u1680'
                || (value >= '\u2000' && value <= '\u200A') || value == '\u2028' || value == '\u2029'
                || value == '\u202F' || value == '\u205F' || value == '\u3000' || value == '\uFEFF';
    }
    private static boolean isBlank(String text) { return text.chars().allMatch(value -> isWhitespace((char) value)); }

    private static final Pattern ELLIPSIS_CONTINUATION = Pattern.compile("\\.{2,}[\"'”’»)\\]\\}]*" + WS + "+(\\p{L})");
    private static boolean ambiguousBoundaries(String text) {
        if (ABBREVIATION.matcher(text).find()) return true;
        var matches = ELLIPSIS_CONTINUATION.matcher(text);
        while (matches.find()) {
            int letter = matches.group(1).codePointAt(0);
            if (!Character.isLowerCase(letter) && !Character.isUpperCase(letter)) return true;
        }
        return false;
    }
    public static List<Cue> validateCues(String text, List<Cue> cues) {
        if (cues == null || cues.size() > 8 || ambiguousBoundaries(text)) return List.of();
        int count = splitSentences(text).size();
        int previous = -1;
        for (var cue : cues) {
            if (cue == null || cue.sentence() <= previous || cue.sentence() < 0 || cue.sentence() >= count
                    || (cue.emotion() != null && !EMOTIONS.contains(cue.emotion()))
                    || (cue.soundAfter() != null && !SOUNDS.contains(cue.soundAfter()))) return List.of();
            previous = cue.sentence();
        }
        return List.copyOf(cues);
    }
    public record Part(int index, String text, String finalScript, String emotion, String soundAfter) {}
    public record Plan(int rulesVersion, String delivery, List<Part> parts) {}
    public static final class PlanException extends IllegalArgumentException {
        private final String code;
        public PlanException(String code) { super("Narration unavailable for this text."); this.code = code; }
        public String getCode() { return code; }
    }
    private static final Pattern UNSAFE_TEXT = Pattern.compile("[<>\\x00-\\x08\\x0B\\x0C\\x0E-\\x1F\\x7F]|\\[(?:[A-Z][A-Z0-9_]*|happy|sad|angry|fear|confused|lust|whisper|shout)\\]");
    private static final Pattern GRAPHEME = Pattern.compile("\\X");
    private static String script(String text, String emotion, String sound) {
        return (emotion == null ? "" : "<" + emotion + ">") + text + (sound == null ? "" : " [" + sound + "]");
    }
    private static boolean fits(String text) { return text.length() <= 500 && text.codePointCount(0, text.length()) <= 500; }
    private static int safeCut(String text, String emotion) {
        var boundaries = new HashSet<Integer>();
        var graphemes = GRAPHEME.matcher(text);
        while (graphemes.find()) boundaries.add(graphemes.end());
        int result = 0;
        for (int index = 1; index < text.length(); index++) {
            boolean lexical = isWhitespace(text.charAt(index - 1)) || isWhitespace(text.charAt(index)) || ",;:—–".indexOf(text.charAt(index - 1)) >= 0;
            if (!fits(script(text.substring(0, index), emotion, null))) break;
            if (lexical && boundaries.contains(index) && !isBlank(text.substring(0, index)) && !isBlank(text.substring(index))) result = index;
        }
        return result;
    }
    private static boolean hasMalformedSurrogate(String text) {
        for (int index = 0; index < text.length(); index++) {
            char value = text.charAt(index);
            if (Character.isHighSurrogate(value)) {
                if (index + 1 >= text.length() || !Character.isLowSurrogate(text.charAt(index + 1))) return true;
                index++;
            } else if (Character.isLowSurrogate(value)) return true;
        }
        return false;
    }
    public static Plan plan(String text, List<Cue> cues, String delivery, int rulesVersion) {
        if (rulesVersion != 1) throw new PlanException("STALE_RULES");
        if (!"plain".equals(delivery) && !"directed".equals(delivery)) throw new PlanException("INVALID_DELIVERY");
        if (text == null || isBlank(text)) throw new PlanException("EMPTY_TEXT");
        if (UNSAFE_TEXT.matcher(text).find() || hasMalformedSurrogate(text)) throw new PlanException("UNSAFE_TEXT");
        var active = new HashMap<Integer, Cue>();
        if ("directed".equals(delivery)) for (var cue : validateCues(text, cues)) {
            if (cue.emotion() != null || cue.soundAfter() != null) active.put(cue.sentence(), cue);
        }
        var parts = new ArrayList<Part>();
        var sentences = splitSentences(text);
        boolean previousIsPlain = false;
        // Preserve a whole short sentence before considering word/clause cuts.
        for (int index = 0; index < sentences.size(); index++) {
            var cue = active.get(index);
            String emotion = cue == null ? null : cue.emotion();
            String sound = cue == null ? null : cue.soundAfter();
            String remaining = sentences.get(index);
            while (!remaining.isEmpty()) {
                boolean last = fits(script(remaining, emotion, sound));
                int cut = last ? remaining.length() : safeCut(remaining, emotion);
                if (cut == 0) throw new PlanException("NO_SAFE_SPLIT");
                String fragment = remaining.substring(0, cut);
                String soundAfter = last ? sound : null;
                Part previous = parts.isEmpty() ? null : parts.getLast();
                if (cue == null && previousIsPlain && previous != null && fits(previous.finalScript() + fragment)) {
                    String joined = previous.text() + fragment;
                    parts.set(parts.size() - 1, new Part(previous.index(), joined, joined, null, null));
                } else {
                    parts.add(new Part(parts.size(), fragment, script(fragment, emotion, soundAfter), emotion, soundAfter));
                }
                // Sound-only direction still isolates every fragment of that sentence.
                previousIsPlain = cue == null;
                if (parts.size() > 8) throw new PlanException("TOO_MANY_PARTS");
                remaining = remaining.substring(cut);
            }
        }
        return new Plan(1, active.isEmpty() ? "plain" : "directed", List.copyOf(parts));
    }
}
