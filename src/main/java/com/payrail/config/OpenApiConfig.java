package com.payrail.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(info = @Info(
        title = "PayRail public sandbox API",
        version = "1.0",
        description = "Educational sandbox: public, read-only service status. No account, credentials or real money are required."))
public class OpenApiConfig {
}
