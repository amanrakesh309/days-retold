package com.twisteddiary.story;

public interface StoryGenerator {
    StoryContracts.Response generate(StoryContracts.Request request);
}
