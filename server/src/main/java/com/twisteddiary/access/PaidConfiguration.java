package com.twisteddiary.access;

import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import com.twisteddiary.config.RuntimeMode;
import org.springframework.boot.ApplicationArguments;
import java.time.Clock;
import org.slf4j.LoggerFactory;

/** P7 requires a private approved session, explicit CLI path, operator and intact ledger before key access. */
@Configuration(proxyBeanMethods=false)
public class PaidConfiguration {
    @Bean(destroyMethod="close") PaidProcessing paidProcessing(RuntimeMode runtime, ApplicationArguments arguments, OperatorAccess operator, org.springframework.core.env.Environment environment) {
        var result=LiveStartup.configure(runtime.profile(),arguments.getSourceArgs(),operator.available(),environment.getProperty("twisted-diary.hosting.enabled", Boolean.class, false),
            ()->System.getenv("SARVAM_API_KEY"),PaidProcessing::authorised,Clock.systemUTC());
        if(runtime.profile().equals("sarvam")) LoggerFactory.getLogger(PaidConfiguration.class).info("Live processing admission: {}",result.code());
        return result.processing();
    }
}
