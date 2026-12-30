package com.twisteddiary.story;

import com.twisteddiary.story.StoryContracts.*;
import java.text.Normalizer;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

/** Request-aware rejection only: never edits prose or invents replacement memory. */
final class StoryQuality {
    private StoryQuality() {}
    private static final Pattern SOUNDS = Pattern.compile("(?<![\\p{L}\\p{N}_])(?:LAUGH|CRY|SIGH|COUGH)(?![\\p{L}\\p{N}_])");
    private static final List<String> UNITS = List.of("second", "minute", "hour", "day", "week", "month", "year");
    private static final Map<String, String> NUMBERS = numbers();
    private static final Pattern PROPOSAL = Pattern.compile("(?<![\\p{L}\\p{M}])प्रस्ताव(?![\\p{L}\\p{M}])");
    private static final Pattern PAST_UNSENT = Pattern.compile("(?U)(?:नहीं\\s+भेज[ाीे](?![\\p{L}\\p{M}])"
        + "|भेज[ाीे]\\s+(?:ही\\s+)?नहीं(?![\\p{L}\\p{M}])"
        + "|अनभेज[ाीे]\\s+(?:रहा|रही|रहे|था|थी|थे)(?![\\p{L}\\p{M}]))");
    private static final Pattern ENGLISH_PROPOSAL = Pattern.compile("\\bproposal\\b");
    private static final Pattern ENGLISH_PAST_UNSENT = Pattern.compile("\\b(?:(?:did\\s+not|didn['’]t|had\\s+not|hadn['’]t)\\s+send|(?:was|were)\\s+not\\s+sent|remained\\s+unsent)\\b");
    private static final Pattern DURATIONS = Pattern.compile("(?iuU)(?<![\\p{L}\\p{N}_])(?<quantity>[0-9०-९]+|"
        + NUMBERS.keySet().stream().sorted((a, b) -> Integer.compare(b.length(), a.length())).map(Pattern::quote).collect(Collectors.joining("|"))
        + ")[\\s-]+(?:(?<second>seconds?|सेकंड|सेकण्ड|सेकेंड)|(?<minute>minutes?|मिनट)"
        + "|(?<hour>hours?|घंटा|घंटे|घंटों)|(?<day>days?|दिन|दिनों|din)"
        + "|(?<week>weeks?|सप्ताह|हफ्ता|हफ्ते|हफ्तों|hafta|hafte)"
        + "|(?<month>months?|महीना|महीने|महीनों|mahina|mahine)|(?<year>years?|साल|वर्ष|saal))(?![\\p{L}\\p{N}_])");

    static void require(Response response, Request request) {
        Context context = request.context();
        if (request.style() == Style.FANTASY && (response.proposal().recap().codePoints().noneMatch(Character::isLetterOrDigit)
                || response.proposal().thread() != null && response.proposal().thread().codePoints().noneMatch(Character::isLetterOrDigit)))
            throw failure("STORY_MEMORY_UNUSABLE");
        if (request.style() == Style.FANTASY && context != null && context.recap() != null && !context.recap().isBlank()
                && normalized(response.proposal().recap()).equals(normalized(context.recap()))) {
            throw failure("STORY_RECAP_UNCHANGED");
        }
        if (request.style() == Style.FANTASY && context != null) {
            String nextThread = response.proposal().thread();
            if (nextThread != null && context.resolvedThreads() != null
                    && context.resolvedThreads().stream().anyMatch(thread -> normalized(thread).equals(normalized(nextThread)))) throw failure("STORY_THREAD_REOPENED");
            if (response.proposal().resolvesPreviousThread() && (context.thread() == null || context.thread().isBlank()
                    || nextThread != null && normalized(nextThread).equals(normalized(context.thread())))) throw failure("STORY_THREAD_RESOLUTION_INVALID");
            String key = openingKey(response.scene());
            if (key.split(" ").length >= 5 && context.recentChapters() != null
                    && context.recentChapters().stream().anyMatch(chapter -> openingKey(chapter.opening()).equals(key))) throw failure("STORY_OPENING_REPEATED");
        }
        StringBuilder reviewed = new StringBuilder(request.excerpt());
        if (context != null) {
            reviewed.append('\n').append(context.setting()).append('\n').append(context.alias())
                .append('\n').append(context.recap()).append('\n').append(context.thread()).append('\n').append(context.nameHint());
            if (context.requiredDetail() != null) reviewed.append('\n').append(context.requiredDetail().name());
            if (context.facts() != null) for (Fact fact : context.facts()) reviewed.append('\n').append(fact.name()).append('\n').append(fact.fact());
            if (context.recentChapters() != null) for (RecentChapter chapter : context.recentChapters()) reviewed.append('\n').append(chapter.title()).append('\n').append(chapter.opening());
            if (context.resolvedThreads() != null) context.resolvedThreads().forEach(thread -> reviewed.append('\n').append(thread));
            if (context.lastSceneEnding() != null) reviewed.append('\n').append(context.lastSceneEnding());
        }
        StringBuilder core = new StringBuilder(response.title()).append('\n').append(response.scene());
        Proposal proposal = response.proposal();
        if (proposal != null) {
            core.append('\n').append(proposal.bookTitle()).append('\n').append(proposal.alias())
                .append('\n').append(proposal.recap()).append('\n').append(proposal.thread());
            if (proposal.detail() != null) core.append('\n').append(proposal.detail().name()).append('\n').append(proposal.detail().fact());
        }
        Set<String> reviewedSounds = soundWords(reviewed.toString());
        if (!reviewedSounds.containsAll(soundWords(core.toString()))) throw failure("STORY_CUE_TEXT_UNEXPECTED");
        if (request.style() == Style.COMEDY && !durations(request.excerpt()).containsAll(durations(core.toString()))) {
            throw failure("STORY_UNREVIEWED_DETAIL");
        }
        if(request.language()!=Language.EN_IN && request.language()!=Language.HI_IN) {
            var names=new java.util.ArrayList<String>();
            if(context!=null){if(context.alias()!=null)names.add(context.alias());if(context.nameHint()!=null)names.add(context.nameHint());if(context.requiredDetail()!=null)names.add(context.requiredDetail().name());if(context.facts()!=null)context.facts().forEach(fact->names.add(fact.name()));}
            if(!com.twisteddiary.language.LanguageSupport.title(response.title(),request.language(),names)
                || proposal!=null && proposal.bookTitle()!=null && !com.twisteddiary.language.LanguageSupport.title(proposal.bookTitle(),request.language(),names)) throw failure("STORY_LANGUAGE_MISMATCH");
        }
        if (request.language() == Language.HI_IN) {
            var names = new HashSet<String>();
            if (context != null) {
                if (context.alias() != null) names.add(context.alias());
                if (context.nameHint() != null) names.add(context.nameHint());
                if (context.requiredDetail() != null) names.add(context.requiredDetail().name());
                if (context.facts() != null) context.facts().forEach(fact -> names.add(fact.name()));
            }
            if (!com.twisteddiary.text.HindiText.title(response.title(), names))
                throw StoryFailure.hindiTitleMismatch(StoryFailure.HindiTitleField.SCENE_TITLE);
            if (proposal != null && proposal.bookTitle() != null && !com.twisteddiary.text.HindiText.title(proposal.bookTitle(), names))
                throw StoryFailure.hindiTitleMismatch(StoryFailure.HindiTitleField.BOOK_TITLE);
            if (reviewedPastProposalNotSent(request.excerpt()) && (!pastProposalNotSent(response.scene())
                    || proposal != null && !pastProposalNotSent(proposal.recap()))) throw failure("STORY_MEANING_CHANGED");
        }
    }
    // Deliberately bounded to the explicit negative-past sending predicate. Other meaning still needs review.
    private static boolean reviewedPastProposalNotSent(String text) {
        if (pastProposalNotSent(text)) return true;
        for (String clause : normalized(text).split("[।.!?;,\\n]"))
            if (ENGLISH_PROPOSAL.matcher(clause).find() && ENGLISH_PAST_UNSENT.matcher(clause).find()) return true;
        return false;
    }
    private static boolean pastProposalNotSent(String text) {
        for (String clause : normalized(text).split("[।.!?;,\\n]"))
            if (PROPOSAL.matcher(clause).find() && PAST_UNSENT.matcher(clause).find()) return true;
        return false;
    }
    private static String normalized(String text) {
        return Normalizer.normalize(text, Normalizer.Form.NFKC).replaceAll("(?U)\\s+", " ").strip().toLowerCase(Locale.ROOT);
    }
    private static String openingKey(String text) {
        return Pattern.compile("[\\p{L}\\p{M}\\p{N}]+").matcher(normalized(text)).results().limit(5).map(java.util.regex.MatchResult::group).collect(Collectors.joining(" "));
    }
    private static Set<String> soundWords(String text) {
        var result = new HashSet<String>();
        var matcher = SOUNDS.matcher(text);
        while (matcher.find()) result.add(matcher.group());
        return result;
    }
    private static Set<String> durations(String text) {
        var result = new HashSet<String>();
        var matcher = DURATIONS.matcher(normalized(text));
        while (matcher.find()) {
            String raw = matcher.group("quantity");
            String quantity = NUMBERS.get(raw);
            if (quantity == null) {
                var digits = new StringBuilder();
                for (char digit : raw.toCharArray()) digits.append(digit >= '०' && digit <= '९' ? (char) ('0' + digit - '०') : digit);
                quantity = digits.toString().replaceFirst("^0+(?!$)", "");
            }
            for (String unit : UNITS) if (matcher.group(unit) != null) result.add(quantity + ":" + unit);
        }
        return result;
    }
    private static Map<String, String> numbers() {
        var values = new HashMap<String, String>();
        String[] english = {"zero", "one", "two", "three", "four", "five", "six", "seven", "eight", "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen", "sixteen", "seventeen", "eighteen", "nineteen", "twenty"};
        String[] hindi = {"शून्य", "एक", "दो", "तीन", "चार", "पाँच", "छह", "सात", "आठ", "नौ", "दस"};
        for (int i = 0; i < english.length; i++) values.put(english[i], Integer.toString(i));
        for (int i = 0; i < hindi.length; i++) values.put(hindi[i], Integer.toString(i));
        values.put("पांच", "5");
        return Map.copyOf(values);
    }
    private static StoryFailure failure(String code) { return new StoryFailure(502, code, false); }
}
