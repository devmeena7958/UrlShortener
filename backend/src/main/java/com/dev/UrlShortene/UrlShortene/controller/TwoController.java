//package com.dev.UrlShortene.UrlShortene.controller;
//
//import com.dev.UrlShortene.UrlShortene.dto.UrlResponseDto;
//import com.dev.UrlShortene.UrlShortene.entity.UrlEntity;
//import com.dev.UrlShortene.UrlShortene.entity.UserEntity;
//import com.dev.UrlShortene.UrlShortene.repo.UserRepo;
//import com.dev.UrlShortene.UrlShortene.service.UrlService;
//import com.dev.UrlShortene.UrlShortene.service.UserService;
//import org.springframework.beans.factory.annotation.Autowired;
//import org.springframework.http.ResponseEntity;
//import org.springframework.security.core.Authentication;
//import org.springframework.security.core.context.SecurityContextHolder;
//import org.springframework.web.bind.annotation.CrossOrigin;
//import org.springframework.web.bind.annotation.GetMapping;
//import org.springframework.web.bind.annotation.RestController;
//
//import java.util.List;
//import java.util.Optional;
//
//@RestController
//
//public class TwoController {
//
//    @Autowired
//    private UrlService urlService;
//
//    @Autowired
//    private UserService userService;
//
//    @GetMapping("get-all-urls")
//    public ResponseEntity<List<UrlResponseDto>> getAllUrl(){
//
//        Authentication authentication = SecurityContextHolder.getContext().getAuthentication();
//
//        String userName = authentication.getName();
//
//        UserEntity user = userService.findByUserName(userName);
//
//        List<UrlEntity> urlOfUser = user.getUserUrls();
//
//        if (urlOfUser.isEmpty()){
//            return ResponseEntity.noContent().build();
//        }
//
//        List<UrlResponseDto> response = urlOfUser.stream()
//                .map(this::mapToDto)
//                .toList();
//
////        List<UrlResponseDto> response = urlOfUser.stream()
////                .map(url -> {
////                    UrlResponseDto dto = new UrlResponseDto();
////                    dto.setShortUrl(url.getShortCode());
////                    dto.setOriginalUrl(url.getOriginalUrl());
////                    dto.setClickCount(url.getClickCount());
////                    dto.setCreatedAt(url.getCreatedAt());
////                    dto.setExpiryTime(url.getExpiryTime());
////
////                    return dto;
////                }).toList();a
//
//        return ResponseEntity.ok(response);
//
//    }
//
//    private UrlResponseDto mapToDto(UrlEntity url) {
//        UrlResponseDto dto = new UrlResponseDto();
//        dto.setShortUrl(url.getShortCode());
//        dto.setOriginalUrl(url.getOriginalUrl());
//        dto.setClickCount(url.getClickCount());
//        dto.setCreatedAt(url.getCreatedAt());
//        dto.setExpiryTime(url.getExpiryTime());
//        return dto;
//    }
//}
