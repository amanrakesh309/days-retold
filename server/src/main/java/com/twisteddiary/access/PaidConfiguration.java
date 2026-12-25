package com.twisteddiary.access;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

/** P0–P6 hard fence. No property, profile or environment variable grants paid access. */
@Configuration(proxyBeanMethods=false)
public class PaidConfiguration {
    @Bean PaidProcessing paidProcessing() { return PaidProcessing.disabled(); }
}
