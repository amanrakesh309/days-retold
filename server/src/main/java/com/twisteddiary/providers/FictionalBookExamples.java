package com.twisteddiary.providers;

import com.twisteddiary.story.StoryContracts.*;
import com.twisteddiary.story.StoryPayloadValidator;
import java.io.IOException;
import java.util.Map;
import org.springframework.core.io.ClassPathResource;
import tools.jackson.databind.json.JsonMapper;

/** Exact, labelled demonstration inputs; never stores or adapts a personal request. */
final class FictionalBookExamples {
    private static final Map<String,Response> EXAMPLES=load();
    private FictionalBookExamples() {}
    static Response match(Request request) {
        if (request.style()!=Style.FANTASY || request.language()!=Language.EN_IN || request.context()==null) return null;
        boolean established="The Architect".equals(request.context().alias()) && request.context().facts()!=null
                && request.context().facts().stream().anyMatch(fact->fact.kind()==FactKind.PLACE && fact.name().equals("Blue Door"));
        Response result=EXAMPLES.get(request.excerpt());
        if (result==null) return null;
        boolean first=result.proposal().bookTitle()!=null;
        return first ? request.context().alias()==null && (request.context().facts()==null || request.context().facts().isEmpty())?result:null
                : established?result:null;
    }
    private static Map<String,Response> load() {
        var mapper=JsonMapper.builder().build();var validator=new StoryPayloadValidator();
        try(var stream=new ClassPathResource("fixtures/book-sequence.json").getInputStream()) {
            var fixture=mapper.readTree(stream);
            if (!fixture.path("fictional").asBoolean(false) || fixture.path("fixtureVersion").asInt(0)!=1) throw new IllegalStateException();
            var result=new java.util.HashMap<String,Response>();
            for(String name:new String[]{"first","rejected","continuation"}) {
                String input=fixture.get("inputs").get(name).stringValue();
                result.put(input,validator.response(mapper.writeValueAsBytes(fixture.get("responses").get(name)),Style.FANTASY));
            }
            return Map.copyOf(result);
        } catch(IOException | RuntimeException ignored) {throw new IllegalStateException("The fictional book examples are unavailable.");}
    }
}
