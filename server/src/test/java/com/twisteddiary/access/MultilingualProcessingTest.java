package com.twisteddiary.access;

import static org.junit.jupiter.api.Assertions.*;
import com.sun.net.httpserver.HttpServer;
import com.twisteddiary.budget.*;
import com.twisteddiary.language.LanguageSupport;
import com.twisteddiary.live.LiveSession;
import com.twisteddiary.providers.sarvam.*;
import com.twisteddiary.speech.*;
import com.twisteddiary.story.*;
import com.twisteddiary.story.StoryContracts.Language;
import com.twisteddiary.translation.*;
import java.net.*;
import java.nio.*;
import java.nio.charset.StandardCharsets;
import java.nio.file.*;
import java.nio.file.attribute.PosixFilePermissions;
import java.time.*;
import java.util.*;
import java.util.concurrent.atomic.AtomicInteger;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import tools.jackson.databind.json.JsonMapper;

class MultilingualProcessingTest {
    @TempDir Path temporary;
    private static final JsonMapper JSON=JsonMapper.builder().build();
    @Test void tamilSpeechTranslationAndFlashPreserveTheirExactLanguageAcrossThePaidBoundary() throws Exception {
        var voices=VerifiedFlashVoices.voices();var calls=new AtomicInteger();
        byte[] silence;try(var input=getClass().getResourceAsStream("/com/twisteddiary/providers/sarvam/silence.mp3")){silence=input.readAllBytes();}
        var server=HttpServer.create(new InetSocketAddress("127.0.0.1",0),0);
        server.createContext("/",exchange->{
            calls.incrementAndGet();byte[] bytes=exchange.getRequestBody().readAllBytes();Map<String,Object> result;
            if(exchange.getRequestURI().getPath().equals("/speech-to-text")) {
                String multipart=new String(bytes,StandardCharsets.UTF_8);assertTrue(multipart.contains("name=\"language_code\"\r\n\r\nta-IN"));
                result=Map.of("transcript","கற்பனைப் பயணி காத்திருந்தார்.","language_code","ta-IN");
            } else {
                var request=JSON.readTree(bytes);assertEquals("ta-IN",request.get("target_language_code")!=null?request.get("target_language_code").stringValue():request.get("language_code").stringValue());
                if(exchange.getRequestURI().getPath().equals("/translate")) {
                    assertEquals("en-IN",request.get("source_language_code").stringValue());assertEquals("mayura:v1",request.get("model").stringValue());assertEquals("fully-native",request.get("output_script").stringValue());
                    result=Map.of("translated_text",request.get("input").stringValue().equals("The quiet path")?"அமைதியான பாதை":"கற்பனைப் பயணி காத்திருந்தார்.");
                } else {
                    assertEquals("bulbul:v4-flash",request.get("model").stringValue());assertEquals("gokul_ta_narration",request.get("speaker").stringValue());
                    result=Map.of("audios",List.of(Base64.getEncoder().encodeToString(silence)));
                }
            }
            byte[] response=JSON.writeValueAsBytes(result);exchange.getResponseHeaders().set("Content-Type","application/json");exchange.sendResponseHeaders(200,response.length);exchange.getResponseBody().write(response);exchange.close();
        });server.start();
        try {
            var session=session(voices);
            try(var ledger=session.openLedger();var processing=PaidProcessing.authorisedFixture(session,ledger,SarvamRehearsal.create(URI.create("http://127.0.0.1:"+server.getAddress().getPort()),"fictional-multilingual-key",voices,Duration.ofSeconds(2)))) {
                var result=processing.transcribe(UUID.randomUUID(),new Transcriber.Request(wav(),Transcriber.Mode.CODEMIX,"ta-IN"));assertEquals("ta-IN",result.detectedLanguage());assertEquals("கற்பனைப் பயணி காத்திருந்தார்.",result.transcript());
                var translated=processing.translate(UUID.randomUUID(),new Translator.Request("A fictional traveller waited.",Language.EN_IN,Language.TA_IN,"The quiet path",null));assertEquals("அமைதியான பாதை",translated.title());
                var clip=processing.narrate(UUID.randomUUID(),new Narrator.Request(UUID.randomUUID(),0,1,Language.TA_IN,"gokul_ta_narration",Narrator.Delivery.PLAIN,translated.text(),null,null,1));assertEquals("audio/mpeg",clip.contentType());assertArrayEquals(silence,clip.bytes());
                assertEquals(4,calls.get());assertEquals(3,ledger.status().operationCount());
                assertThrows(StoryFailure.class,()->processing.transcribe(UUID.randomUUID(),new Transcriber.Request(wav(),Transcriber.Mode.CODEMIX,"fr-FR")));
                assertThrows(StoryFailure.class,()->processing.narrate(UUID.randomUUID(),new Narrator.Request(UUID.randomUUID(),0,1,Language.TA_IN,"anand_hi_documentary",Narrator.Delivery.PLAIN,translated.text(),null,null,1)));
                assertEquals(4,calls.get());assertEquals(3,ledger.status().operationCount());
            }
        } finally {server.stop(0);}
    }
    @Test void serviceCoverageAndNativeTitlesDoNotInventExtraSupport() {
        assertEquals(23,LanguageSupport.SPEECH.size());assertEquals(11,LanguageSupport.STORIES.size());assertTrue(LanguageSupport.speech("ur-IN"));assertFalse(LanguageSupport.STORIES.contains("ur-IN"));
        assertEquals(22,VerifiedFlashVoices.voices().size());
        for(Language language:Language.values()) assertEquals(2,VerifiedFlashVoices.voices().stream().filter(voice->voice.language()==language).count());
        assertTrue(LanguageSupport.title("Blue Door அருகில்",Language.TA_IN,List.of("Blue Door")));assertFalse(LanguageSupport.title("The quiet path",Language.TA_IN,List.of("Blue Door")));
        assertThrows(IllegalArgumentException.class,()->LanguageSupport.language("or-IN"));assertEquals("od-IN",Language.OD_IN.code());
        var request=new Translator.Request("A fictional traveller waited.",Language.EN_IN,Language.TA_IN,"The quiet path",null);
        assertThrows(StoryFailure.class,()->TranslationValidator.response(new Translator.Response("கற்பனைப் பயணி காத்திருந்தார்.","The quiet path"),request));
    }
    private LiveSession session(Set<SarvamRehearsal.VoicePair> voices) throws Exception {
        Path database=Files.createDirectory(temporary.resolve("volume")).resolve("spending"),anchor=Files.createDirectory(temporary.resolve("independent")).resolve("state");UUID ledger=BudgetProvisioner.provision(database,anchor);Instant now=Instant.now();
        var rate=Map.of("numeratorSubunits",1,"denominatorUnits",1,"minimumSubunits",0);var fields=new LinkedHashMap<String,Object>();
        fields.put("schemaVersion",2);fields.put("approved",true);fields.put("sessionId",UUID.randomUUID().toString());fields.put("issuedAt",now.minusSeconds(1).toString());fields.put("expiresAt",now.plusSeconds(3600).toString());
        fields.put("allowance","INTEGRATION");fields.put("databaseBase",database.toString());fields.put("anchor",anchor.toString());fields.put("ledgerId",ledger.toString());fields.put("baselineReservedSubunits",0);fields.put("baselineOperationCount",0);fields.put("sessionLimitSubunits",100000);fields.put("operationLimit",10);
        fields.put("services",List.of("TRANSCRIPTION","TRANSLATION","NARRATION"));fields.put("pricesConfirmed",true);fields.put("priceReview","Fictional loopback rates; no external traffic.");fields.put("rates",Map.of("transcription",rate,"translation",rate,"narrationFlash",rate));
        fields.put("narration",Map.of("model",VerifiedFlashVoices.MODEL,"catalogueRevision",VerifiedFlashVoices.REVISION,"voices",voices.stream().map(voice->Map.of("speaker",voice.speaker(),"language",voice.language().code())).toList()));
        Path file=temporary.resolve("session.json");Files.write(file,JSON.writeValueAsBytes(fields));Files.setPosixFilePermissions(file,PosixFilePermissions.fromString("rw-------"));return LiveSession.load(file,Clock.systemUTC());
    }
    private static byte[] wav(){var b=ByteBuffer.allocate(364).order(ByteOrder.LITTLE_ENDIAN);b.put("RIFF".getBytes(StandardCharsets.US_ASCII)).putInt(356).put("WAVEfmt ".getBytes(StandardCharsets.US_ASCII)).putInt(16).putShort((short)1).putShort((short)1).putInt(16000).putInt(32000).putShort((short)2).putShort((short)16).put("data".getBytes(StandardCharsets.US_ASCII)).putInt(320);return b.array();}
}
