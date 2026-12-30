package br.com.diogin.printOps.config;

import io.swagger.v3.oas.models.OpenAPI;
import io.swagger.v3.oas.models.info.Contact;
import io.swagger.v3.oas.models.info.Info;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class OpenApiConfig {

    @Bean
    public OpenAPI openApi() {
        return new OpenAPI().info(new Info()
                .title("PrintOps API")
                .description("API para contagem mensal de impressões via SNMP, com relatórios de consumo das impressoras.")
                .version("1.0.0")
                .contact(new Contact()
                        .name("Diogenes Cassimiro")
                        .email("diogenes.cassimiro.dev@gmail.com")
                        .url("https://github.com/devdiogin")));
    }
}
