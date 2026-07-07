package com.dev.UrlShortene.UrlShortene.controller;

import com.dev.UrlShortene.UrlShortene.Exceptions.UrlNotFoundException;
import com.dev.UrlShortene.UrlShortene.dto.UrlRequestDto;
import com.dev.UrlShortene.UrlShortene.dto.UrlResponseDto;
import com.dev.UrlShortene.UrlShortene.entity.UrlEntity;
import com.dev.UrlShortene.UrlShortene.repo.UrlRepo;
import com.dev.UrlShortene.UrlShortene.service.UrlService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.time.LocalDateTime;

@RestController
@CrossOrigin(origins = "http://localhost:5173")

public class OneController {

    @Autowired
    private UrlService urlService;



    @Value("${app.base-url}")
    private String baseUrl;

    @PostMapping("/url")
    public ResponseEntity<UrlResponseDto> createUrl(@Valid @RequestBody UrlRequestDto request) {

        UrlResponseDto response = urlService.shortCode(request);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/{shortUrl}")
    public ResponseEntity<?> redirect(@PathVariable String shortUrl) {


        String originalUrl = urlService.originalUrl(shortUrl);

        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(originalUrl))
                .build();


//        return ResponseEntity.status(302)
//                .header("Location", entity.getOriginalUrl())
//                .build();
//
    }




}
