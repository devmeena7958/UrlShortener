package com.dev.UrlShortene.UrlShortene.dto;

import lombok.Data;
import lombok.Getter;
import lombok.Setter;

import java.time.LocalDateTime;

@Data

public class UrlResponseDto {
    private String shortUrl;
    private String originalUrl;
    private LocalDateTime createdAt;
    private LocalDateTime expiryTime;
    private Integer clickCount;
}