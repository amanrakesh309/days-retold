package com.twisteddiary.api;

import com.twisteddiary.access.PaidProcessing;
import com.twisteddiary.access.ProcessingMode;
import com.twisteddiary.speech.NarrationRequestValidator;
import com.twisteddiary.story.StoryFailure;
import jakarta.servlet.http.HttpServletRequest;
import java.io.IOException;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
public final class NarrationController {
    private final PaidProcessing paid;
    private final ProcessingMode mode;
    public NarrationController(PaidProcessing paid, ProcessingMode mode) { this.paid=paid; this.mode=mode; }
    @PostMapping(value="/api/v1/narrations", consumes=MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<byte[]> narrate(HttpServletRequest request) throws IOException {
        var operation=ReviewedOperation.action(request,mode.current());
        if (!request.getParameterMap().isEmpty()) throw new StoryFailure(400,"INVALID_REQUEST",false);
        var clip=paid.narrate(operation,NarrationRequestValidator.request(ReviewedOperation.body(request,8192)));
        var response=ResponseEntity.ok().contentType(MediaType.parseMediaType(clip.contentType()))
                .header("Cache-Control","no-store").header("X-Provider",clip.provider()).header("X-Model",clip.model())
                .header("X-Operation-Id",operation.toString());
        if (clip.warning()!=null && java.util.Set.of("adjusted-direction","incomplete-quality-checks").contains(clip.warning())) response.header("X-TTS-Warning",clip.warning());
        return response.body(clip.bytes());
    }
}
