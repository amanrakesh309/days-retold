package com.twisteddiary.providers;

import static org.assertj.core.api.Assertions.assertThat;
import com.twisteddiary.story.StoryContracts.*;
import java.util.List;
import org.junit.jupiter.api.Test;

/** Prepared Blue Door examples never replace arbitrary diary inputs. */
class FictionalBookSequenceTest {
    @Test void exactFictionalSequenceOffersADoorRejectedTowerAndApprovedCallback() {
        var provider=new FictionalProviders.Story();
        var empty=new Context("A city where hidden doors appear at dusk.",null,List.of(),null,null,null);
        var first=provider.generate(new Request("I had three ideas. I chose one and called it the Blue Door.",Style.FANTASY,Language.EN_IN,empty));
        assertThat(first.proposal().detail()).isNotNull();
        assertThat(first.proposal().detail().name()).isEqualTo("Blue Door");
        assertThat(first.proposal().alias()).isEqualTo("The Architect");
        var approved=new Context(empty.setting(),"The Architect",List.of(new Fact(FactKind.PLACE,"Blue Door","It was chosen at dusk.")),"The Architect chose the Blue Door.",null,null);
        var tower=provider.generate(new Request("I drew a red tower on the back of an envelope.",Style.FANTASY,Language.EN_IN,approved));
        assertThat(tower.proposal().detail()).isNotNull();
        assertThat(tower.proposal().detail().name()).isEqualTo("Red Tower");
        var next=provider.generate(new Request("Aaj pehli baar kisi aur ne meri banayi hui kahani suni.",Style.FANTASY,Language.EN_IN,approved));
        assertThat(next.scene()).contains("The Architect","Blue Door").doesNotContain("Red Tower");
        assertThat(next.proposal().bookTitle()).isNull();assertThat(next.proposal().alias()).isNull();
    }
    @Test void unrelatedWordsNeverReceiveThePreparedBookAsPersonalOutput() {
        var story=new FictionalProviders.Story().generate(new Request("A different fictional afternoon.",Style.FANTASY,Language.EN_IN,
                new Context("A city.",null,List.of(),null,null,null)));
        assertThat(story.scene()).doesNotContain("Blue Door","Red Tower");
        assertThat(story.proposal().detail()).isNull();
    }
}
