package com.twisteddiary.providers.sarvam;

import static org.junit.jupiter.api.Assertions.*;
import java.net.*;
import java.util.Map;
import javax.net.ssl.SSLHandshakeException;
import org.junit.jupiter.api.Test;

class SarvamFailureClassifierTest {
    @Test void networkCategoriesNeverRetainExceptionMessagesOrCauses() {
        var cases=Map.of(new UnknownHostException("PRIVATE_MARKER"),"PROVIDER_DNS_FAILED",
            new SSLHandshakeException("PRIVATE_MARKER"),"PROVIDER_TLS_FAILED",
            new ConnectException("PRIVATE_MARKER"),"PROVIDER_CONNECT_FAILED",
            new SocketTimeoutException("PRIVATE_MARKER"),"PROVIDER_TIMEOUT",
            new java.io.EOFException("PRIVATE_MARKER"),"PROVIDER_CONNECTION_FAILED");
        cases.forEach((cause,code)->{
            var failure=SarvamFailureClassifier.network(new RuntimeException("PRIVATE_MARKER",cause),false);
            assertEquals(code,failure.code());assertEquals(code.equals("PROVIDER_TIMEOUT")?504:503,failure.status());
            assertTrue(failure.uncertainDebit());assertEquals(0,failure.upstreamStatus());assertNull(failure.getCause());
            assertFalse(failure.toString().contains("PRIVATE_MARKER"));
        });
        assertEquals("PROVIDER_TIMEOUT",SarvamFailureClassifier.network(new RuntimeException("PRIVATE_MARKER"),true).code());
    }
}
