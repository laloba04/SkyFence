package com.skyfence.controller;

import com.skyfence.model.Alert;
import com.skyfence.repository.AlertRepository;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.endsWith;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Lo que los clientes esperan recibir de la API. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class ApiContractTest {

    @Autowired MockMvc mockMvc;
    @Autowired AlertRepository alertRepository;

    @Test
    void alertDatesIncludeTheTimeZone() throws Exception {
        Alert alert = alertRepository.save(
                new Alert("tz0001", "TESTTZ", "Aeropuerto Bilbao", "AIRPORT", 1.2, "HIGH"));
        try {
            // Sin la Z, el navegador la interpreta como hora local y sale desplazada
            mockMvc.perform(get("/api/alerts").param("hours", "1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content[0].detectedAt", endsWith("Z")));
        } finally {
            alertRepository.delete(alert);
        }
    }

    @Test
    void openApiOffersBearerAuthentication() throws Exception {
        mockMvc.perform(get("/api-docs"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.components.securitySchemes.bearerAuth.scheme").value("bearer"))
                .andExpect(jsonPath("$.security[0].bearerAuth").exists());
    }
}
