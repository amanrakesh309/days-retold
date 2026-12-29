package com.twisteddiary.live;

import com.twisteddiary.providers.sarvam.SarvamRehearsal;
import com.twisteddiary.story.StoryContracts.*;
import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import tools.jackson.databind.json.JsonMapper;

/** Pure offline forecast: no Spring context, environment access, credential, ledger or provider client. */
public final class LivePreflight {
    private LivePreflight() {}
    public static void main(String[] arguments) {
        var fact=new Fact(FactKind.PLACE,"क".repeat(80),"क".repeat(160));
        var request=new Request("क".repeat(2000),Style.FANTASY,Language.HI_IN,
            new Context("क".repeat(500),"क".repeat(80),List.of(fact,fact,fact),"क".repeat(240),"क".repeat(160),"क".repeat(80)));
        long input=SarvamRehearsal.storyBound(request);
        BigDecimal story=BigDecimal.valueOf(input*10+768*25L).divide(BigDecimal.valueOf(1_000_000),6,RoundingMode.CEILING);
        BigDecimal stories=story.multiply(BigDecimal.valueOf(5));
        BigDecimal transcription=new BigDecimal("0.49").multiply(BigDecimal.valueOf(120)).divide(BigDecimal.valueOf(60),6,RoundingMode.CEILING);
        BigDecimal translation=new BigDecimal("2").multiply(BigDecimal.valueOf(1600)).divide(BigDecimal.valueOf(1000),6,RoundingMode.CEILING);
        BigDecimal total=stories.add(transcription).add(translation);
        Map<String,Object> report=new LinkedHashMap<>();
        report.put("status","OFFLINE_FORECAST_NOT_SPENDING_AUTHORISATION");
        report.put("priceSource","https://docs.sarvam.ai/api/getting-started/pricing");
        report.put("publicPriceBasis","PAYG INR excluding GST; checked 2026-12-25; account conversion/taxes still need confirmation");
        report.put("plannedCalls",Map.of("stories",5,"transcriptions",4,"translations",1,"narrations",0));
        report.put("storyInputTokenUpperBoundPerCall",input);report.put("billedOutputTokenCapPerCall",768);
        report.put("transcriptionSecondsUpperBound",120);report.put("translationBillingUnitsUpperBound",1600);
        report.put("maximumINRExGST",Map.of("stories",stories.toPlainString(),"transcription",transcription.toPlainString(),"translation",translation.toPlainString(),"total",total.toPlainString()));
        report.put("twicePublicRateReservationINR",total.multiply(BigDecimal.valueOf(2)).toPlainString());
        report.put("proAccessAndRate","UNCONFIRMED; narration remains disabled; no automatic Flash substitution");
        report.put("neededBeforeSpending",List.of("Owner-approved session cap","Private key set by owner in launching terminal","Account credit-to-INR conversion and billing terms confirmed","Private operator login and existing ledger with independent anchor","Approved fictional inputs"));
        report.put("sarvamRequestsMade",0);report.put("sarvamCreditsUsed",0);
        System.out.println(JsonMapper.builder().build().writerWithDefaultPrettyPrinter().writeValueAsString(report));
    }
}
