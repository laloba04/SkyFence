package com.skyfence.security;

import com.skyfence.model.RestrictedZone;
import com.skyfence.model.Role;
import com.skyfence.model.User;
import com.skyfence.repository.RestrictedZoneRepository;
import com.skyfence.repository.UserRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

/** Quién puede hacer qué, con la cadena de seguridad real y tokens de verdad. */
@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class AuthorizationIntegrationTest {

    private static final String ZONE =
            "{\"name\":\"Editada\",\"type\":\"NUCLEAR\",\"latitude\":43.0,\"longitude\":-2.9,\"radiusKm\":3.0}";

    @Autowired MockMvc mockMvc;
    @Autowired JwtService jwtService;
    @Autowired UserRepository userRepository;
    @Autowired RestrictedZoneRepository zoneRepository;

    private User operator;
    private User admin;
    private RestrictedZone zone;

    @BeforeEach
    void setUp() {
        operator = userRepository.save(new User("authz-operator", "x", Role.OPERATOR, "op@example.com"));
        admin = userRepository.save(new User("authz-admin", "x", Role.ADMIN, "ad@example.com"));
        zone = zoneRepository.save(new RestrictedZone("Original", "AIRPORT", 40.0, -3.0, 2.0));
    }

    @AfterEach
    void tearDown() {
        userRepository.delete(operator);
        userRepository.delete(admin);
        userRepository.findByUsername("authz-intruder").ifPresent(userRepository::delete);
        zoneRepository.findById(zone.getId()).ifPresent(zoneRepository::delete);
    }

    // IP propia para no compartir el cupo de escrituras con RateLimitingIntegrationTest
    private MockHttpServletRequestBuilder from(String ip, MockHttpServletRequestBuilder request) {
        return request.with(r -> {
            r.setRemoteAddr(ip);
            return r;
        });
    }

    private MockHttpServletRequestBuilder as(User user, MockHttpServletRequestBuilder request) {
        return from("10.0.0.1", request).header("Authorization", "Bearer " + jwtService.generateToken(user));
    }

    @Test
    void publicRegistration_cannotCreateAdmin() throws Exception {
        mockMvc.perform(from("10.0.0.2", post("/api/auth/register"))
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"authz-intruder\",\"email\":\"intruder@example.com\","
                                + "\"password\":\"mock-input\",\"role\":\"ADMIN\"}"))
                .andExpect(status().isOk());

        assertEquals(Role.OPERATOR, userRepository.findByUsername("authz-intruder").orElseThrow().getRole());
    }

    @Test
    void deleteZone_dependsOnRole() throws Exception {
        String url = "/api/zones/" + zone.getId();

        mockMvc.perform(from("10.0.0.3", delete(url))).andExpect(status().isUnauthorized());
        mockMvc.perform(as(operator, delete(url))).andExpect(status().isForbidden());
        assertTrue(zoneRepository.existsById(zone.getId()));

        mockMvc.perform(as(admin, delete(url))).andExpect(status().isOk());
        assertFalse(zoneRepository.existsById(zone.getId()));
    }

    @Test
    void updateZone_dependsOnRole() throws Exception {
        String url = "/api/zones/" + zone.getId();

        mockMvc.perform(as(operator, put(url)).contentType(MediaType.APPLICATION_JSON).content(ZONE))
                .andExpect(status().isForbidden());
        mockMvc.perform(as(admin, put(url)).contentType(MediaType.APPLICATION_JSON).content(ZONE))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Editada"));
    }

    @Test
    void createZone_outOfRangeCoordinates_returns400() throws Exception {
        mockMvc.perform(as(admin, post("/api/zones")).contentType(MediaType.APPLICATION_JSON)
                        .content(ZONE.replace("43.0", "430.0")))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error").value("Latitude must be between -90 and 90"));
    }

    @Test
    void currentUser_withoutToken_returns401() throws Exception {
        mockMvc.perform(from("10.0.0.4", get("/api/users/me"))).andExpect(status().isUnauthorized());
    }
}
