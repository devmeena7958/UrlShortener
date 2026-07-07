package com.dev.UrlShortene.UrlShortene.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import lombok.Data;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Positive;

@Data
public class UrlRequestDto {
    @NotBlank
    private String originalUrl;
    @Min(1)
    @Max(720)
    private Integer expiryHours;
}