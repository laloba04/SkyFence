package com.skyfence.config;

import io.swagger.v3.oas.models.Components;
import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Info;
import io.swagger.v3.oas.models.security.SecurityRequirement;
import io.swagger.v3.oas.models.security.SecurityScheme;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    private static final String BEARER = "bearerAuth";

    @Bean
    public OpenAPI skyFenceOpenAPI() {
        return new OpenAPI()
                .info(new Info()
                        .title("SkyFence API")
                        .description("Sistema de monitorización de aeronaves y detección de intrusiones en zonas restringidas")
                        .version("1.0.0"))
                // Botón «Authorize» de Swagger: envía el token en cada petición de prueba.
                // Solo es documentación; los permisos los decide SecurityConfig.
                .components(new Components().addSecuritySchemes(BEARER, new SecurityScheme()
                        .type(SecurityScheme.Type.HTTP)
                        .scheme("bearer")
                        .bearerFormat("JWT")
                        .description("Token que devuelve POST /api/auth/login")))
                .addSecurityItem(new SecurityRequirement().addList(BEARER));
    }
}
