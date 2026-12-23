package com.skyfence.repository;

import com.skyfence.model.Alert;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.ActiveProfiles;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import static org.junit.jupiter.api.Assertions.assertEquals;

/**
 * El resto de tests usa H2 sin Flyway, así que no detectaría una migración rota.
 * Aquí se aplican todas en un PostgreSQL 16 real y Hibernate valida que las
 * entidades coinciden con el resultado. Sin Docker, se omite.
 */
@SpringBootTest(properties = {
        "spring.flyway.enabled=true",
        "spring.jpa.hibernate.ddl-auto=validate",
        "spring.jpa.database-platform=org.hibernate.dialect.PostgreSQLDialect",
        "spring.jpa.properties.hibernate.dialect=org.hibernate.dialect.PostgreSQLDialect",
        "flightdata.api.enabled=false"
})
@ActiveProfiles("test")
@Testcontainers(disabledWithoutDocker = true)
class PostgresMigrationTest {

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    @Autowired RestrictedZoneRepository zoneRepository;
    @Autowired AlertRepository alertRepository;

    @Test
    void migrationsCreateTheInitialZones() {
        assertEquals(14, zoneRepository.count());
    }

    @Test
    void alertsAreSavedAndFilteredBySeverity() {
        alertRepository.save(new Alert("abc123", "TEST01", "Aeropuerto Bilbao", "AIRPORT", 1.2, "HIGH"));

        assertEquals(1, alertRepository
                .findBySeverityOrderByDetectedAtDesc("HIGH", PageRequest.of(0, 10))
                .getTotalElements());
    }
}
