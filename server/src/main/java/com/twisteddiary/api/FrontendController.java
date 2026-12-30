package com.twisteddiary.api;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public final class FrontendController {
    @GetMapping({"/", "/home", "/files", "/today", "/diary", "/book", "/sample", "/operator", "/settings", "/login", "/register", "/privacy", "/feedback"})
    public String page() { return "forward:/index.html"; }
}
