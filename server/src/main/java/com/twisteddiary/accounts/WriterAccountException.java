package com.twisteddiary.accounts;

final class WriterAccountException extends RuntimeException {
    final int status;
    final String code;
    WriterAccountException(int status, String code) { super(code); this.status = status; this.code = code; }
}
