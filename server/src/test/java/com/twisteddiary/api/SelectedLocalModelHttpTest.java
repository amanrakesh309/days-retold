package com.twisteddiary.api;

import static com.twisteddiary.api.FixtureRequests.post;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

import com.twisteddiary.story.StoryContracts;
import com.twisteddiary.story.StoryGenerator;
import java.util.List;
import java.util.UUID;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

@SpringBootTest(properties={"spring.profiles.active=local", "twisted-diary.ollama.model=muse-glimmer-1.5:30b", "twisted-diary.ollama.base-url=http://127.0.0.1:19551"})
@AutoConfigureMockMvc
class SelectedLocalModelHttpTest {
    @Autowired MockMvc mvc;
    @MockitoBean StoryGenerator generator;
    @Test void capabilitiesAndStoryHeaderNameTheSameExplicitModel() throws Exception {
        mvc.perform(get("/api/v1/capabilities")).andExpect(status().isOk())
                .andExpect(jsonPath("$.serverProfile").value("local"))
                .andExpect(jsonPath("$.story.provider").value("ollama"))
                .andExpect(jsonPath("$.story.model").value("muse-glimmer-1.5:30b"));
        when(generator.generate(any())).thenReturn(new StoryContracts.Response("The List", "The writer finished. The list disagreed.", List.of(), null));
        mvc.perform(post("/api/v1/stories").contentType(MediaType.APPLICATION_JSON)
                .header("X-Expected-Mode", "local").header("Idempotency-Key", UUID.randomUUID().toString())
                .content("{\"excerpt\":\"A fictional list waited.\",\"style\":\"comedy\",\"language\":\"en-IN\"}"))
                .andExpect(status().isOk()).andExpect(header().string("X-Provider", "ollama"))
                .andExpect(header().string("X-Model", "muse-glimmer-1.5:30b"));
    }
}
