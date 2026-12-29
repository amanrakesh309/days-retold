package com.twisteddiary.accounts;

import java.io.Serializable;

/** Public identity metadata only; credentials and OAuth tokens never belong here. */
public record WriterAccount(String id, String username, String displayName, String provider) implements Serializable {}
