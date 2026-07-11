package com.dev.UrlShortene.UrlShortene.controller;


import com.dev.UrlShortene.UrlShortene.dto.UrlRequestDto;
import com.dev.UrlShortene.UrlShortene.dto.UrlResponseDto;

import com.dev.UrlShortene.UrlShortene.entity.UrlEntity;
import com.dev.UrlShortene.UrlShortene.entity.UserEntity;
import com.dev.UrlShortene.UrlShortene.service.UrlService;
import com.dev.UrlShortene.UrlShortene.service.UserService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.List;


@RestController
@CrossOrigin(origins = "http://localhost:5173")
@RequestMapping("/url")

public class OneController {

    @Autowired
    private UrlService urlService;

    @Autowired
    private UserService userService;



    @PostMapping("/createUrl")
    public ResponseEntity<UrlResponseDto> createUrl(@Valid @RequestBody UrlRequestDto request) {

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
        String userName = authentication.getName();

        UrlResponseDto response = urlService.shortCode(request, userName);

        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }
//
//    @GetMapping("/{shortUrl}")
//    public ResponseEntity<?> redirect(@PathVariable String shortUrl) {
//
//
//        String originalUrl = urlService.originalUrl(shortUrl);
//
//        return ResponseEntity.status(HttpStatus.FOUND)
//                .location(URI.create(originalUrl))
//                .build();
//
//
////        return ResponseEntity.status(302)
////                .header("Location", entity.getOriginalUrl())
////                .build();
////
//    }


    @GetMapping("get-all-urls")
    public ResponseEntity<List<UrlResponseDto>> getAllUrl(){

        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();

        String userName = authentication.getName();

        UserEntity user = userService.findByUserName(userName);

        List<UrlEntity> urlOfUser = user.getUserUrls();

        if (urlOfUser.isEmpty()){
            return ResponseEntity.noContent().build();
        }

        List<UrlResponseDto> response = urlOfUser.stream()
                .map(this::mapToDto)
                .toList();

//        List<UrlResponseDto> response = urlOfUser.stream()
//                .map(url -> {
//                    UrlResponseDto dto = new UrlResponseDto();
//                    dto.setShortUrl(url.getShortCode());
//                    dto.setOriginalUrl(url.getOriginalUrl());
//                    dto.setClickCount(url.getClickCount());
//                    dto.setCreatedAt(url.getCreatedAt());
//                    dto.setExpiryTime(url.getExpiryTime());
//
//                    return dto;
//                }).toList();

        return ResponseEntity.ok(response);

    }

    private UrlResponseDto mapToDto(UrlEntity url) {
        UrlResponseDto dto = new UrlResponseDto();
        dto.setShortUrl(url.getShortCode());
        dto.setOriginalUrl(url.getOriginalUrl());
        dto.setClickCount(url.getClickCount());
        dto.setCreatedAt(url.getCreatedAt());
        dto.setExpiryTime(url.getExpiryTime());
        return dto;
    }




}
