package com.skyfence.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public class ZoneRequest {

    @NotBlank(message = "Name is required")
    @Size(max = 100, message = "Name must be at most 100 characters")
    private String name;
    @NotBlank(message = "Type is required")
    @Pattern(regexp = "AIRPORT|MILITARY|NUCLEAR", message = "Type must be AIRPORT, MILITARY or NUCLEAR")
    private String type;
    @NotNull(message = "Latitude is required")
    @DecimalMin(value = "-90", message = "Latitude must be between -90 and 90")
    @DecimalMax(value = "90", message = "Latitude must be between -90 and 90")
    private Double latitude;
    @NotNull(message = "Longitude is required")
    @DecimalMin(value = "-180", message = "Longitude must be between -180 and 180")
    @DecimalMax(value = "180", message = "Longitude must be between -180 and 180")
    private Double longitude;
    @NotNull(message = "Radius is required")
    @DecimalMin(value = "0.1", message = "Radius must be between 0.1 and 100 km")
    @DecimalMax(value = "100", message = "Radius must be between 0.1 and 100 km")
    private Double radiusKm;

    public ZoneRequest() {}

    public String getName()           { return name; }
    public void setName(String name)  { this.name = name; }
    public String getType()           { return type; }
    public void setType(String type)  { this.type = type; }
    public Double getLatitude()                   { return latitude; }
    public void setLatitude(Double latitude)      { this.latitude = latitude; }
    public Double getLongitude()                  { return longitude; }
    public void setLongitude(Double longitude)    { this.longitude = longitude; }
    public Double getRadiusKm()                   { return radiusKm; }
    public void setRadiusKm(Double radiusKm)      { this.radiusKm = radiusKm; }
}
