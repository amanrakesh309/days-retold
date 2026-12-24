package com.twisteddiary.api;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public final class FrontendController {
    @GetMapping({"/", "/today", "/diary", "/book", "/sample"})
    public String page() { return "forward:/index.html"; }
}
