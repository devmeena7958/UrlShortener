package com.dev.UrlShortene.UrlShortene.service;

import com.dev.UrlShortene.UrlShortene.Exceptions.UrlExpiredException;
import com.dev.UrlShortene.UrlShortene.Exceptions.UrlNotFoundException;
import com.dev.UrlShortene.UrlShortene.Exceptions.UserNotFoundException;
import com.dev.UrlShortene.UrlShortene.dto.UrlRequestDto;
import com.dev.UrlShortene.UrlShortene.dto.UrlResponseDto;
import com.dev.UrlShortene.UrlShortene.entity.UrlEntity;
import com.dev.UrlShortene.UrlShortene.entity.UserEntity;
import com.dev.UrlShortene.UrlShortene.repo.UrlRepo;
import com.dev.UrlShortene.UrlShortene.repo.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.data.annotation.CreatedDate;
import org.springframework.data.domain.Sort;
import org.springframework.security.authentication.AuthenticationProvider;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Service;
import org.springframework.web.util.InvalidUrlException;

import java.net.URI;
import java.net.URISyntaxException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.List;


@Service
public class UrlService {

    private static final String CHARACTERS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789";
    private static final int CODE_LENGTH = 6;
    private static final SecureRandom random = new SecureRandom();
    @Value("${app.base-url}")
    private String baseUrl;

    @Autowired
    private UserRepo userRepo;
    @Autowired
    private UrlRepo urlRepo;

    public String generateCode() {

        StringBuilder sb = new StringBuilder();

        for (int i = 0; i < CODE_LENGTH; i++) {
            sb.append(CHARACTERS.charAt(random.nextInt(CHARACTERS.length())));
        }

        return sb.toString();
    }


    public UrlResponseDto shortCode(UrlRequestDto request, String userName) {


        try {
            UserEntity verifiedUser = userRepo.findByUserName(userName);
            if (verifiedUser == null) {
                throw new UserNotFoundException("This user Does not exist");
            }

            UrlEntity url = new UrlEntity();

            url.setExpiryHours(request.getExpiryHours());

            url.setCreatedAt(LocalDateTime.now());
            url.setClickCount(0);
            String originalUrl = request.getOriginalUrl();

//      Protocol assign
            if (!originalUrl.startsWith("http://") && !originalUrl.startsWith("https://")) {
                originalUrl = "https://" + originalUrl;
            }

            url.setOriginalUrl(originalUrl);

            String uriCheck = url.getOriginalUrl();

//        try {
//            new URI(uriCheck);
//        } catch (Exception e) {
//            throw new InvalidUrlException("Invalid URL.");
//        }
//
//        try {
//            URI uri = new URI(uriCheck);
//            if (uri.getHost() == null || uri.getScheme() == null){
//                throw new InvalidUrlException("Invalid URL.");
//            }
//        }catch (URISyntaxException e){
//            throw new InvalidUrlException("Error, Invalid URL or something Else");
//        }

//        URL Check
            try {
                URI uri = new URI(uriCheck);

                if (uri.getScheme() == null || uri.getHost() == null) {
                    throw new InvalidUrlException("Invalid URL.");
                }

            } catch (URISyntaxException e) {
                throw new InvalidUrlException("Invalid URL.");
            }


//       Generate shortCode


            String shortCode;


            do {
                shortCode = generateCode();
            } while (urlRepo.existsByShortCode(shortCode));
            url.setShortCode(shortCode);

//      Set expiry logic
            if (url.getExpiryHours() != null) {
                url.setExpiryTime(
                        LocalDateTime.now().plusHours(url.getExpiryHours())
                );
            } else {
                // default expiry (example: 1 days)
                url.setExpiryTime(LocalDateTime.now().plusDays(1));
            }

            UrlEntity savedUrl = urlRepo.save(url);

            verifiedUser.getUserUrls().add(savedUrl);
            userRepo.save(verifiedUser);

            UrlResponseDto response = new UrlResponseDto();


            String fullShortUrl = baseUrl + "/" + shortCode;
            response.setShortUrl(fullShortUrl);

            response.setOriginalUrl(url.getOriginalUrl());
            response.setCreatedAt(url.getCreatedAt());
            response.setExpiryTime(url.getExpiryTime());
            response.setClickCount(url.getClickCount());

            return response;
        } catch (Exception e) {
            System.out.println(e);
            throw new RuntimeException("An error occurred while saving entry :" + e);
        }
    }

    public String originalUrl(String shortUrl) {


//        if you store the obj in optional then you have to this

//        Optional<UrlEntity> fullUrl = urlRepo.findByShortCode(shortUrl);
//        UrlEntity entity = fullUrl.get(); // Throws NoSuchElementException if empty
//        entity.getExpiryTime();



        UrlEntity entity = urlRepo.findByShortCode(shortUrl)
                .orElseThrow(() ->
                        new UrlNotFoundException("URL not found"));

        // Check expiry
        if (entity.getExpiryTime() != null &&
                entity.getExpiryTime().isBefore(LocalDateTime.now())) {

            throw new UrlExpiredException("URL has expired");
        }

        // Increment click count
        entity.setClickCount(entity.getClickCount() + 1);
        urlRepo.save(entity);

        return entity.getOriginalUrl();

    }

    public List<UrlResponseDto> getAllUrl() {

        List<UrlEntity> urls = urlRepo.findAll(Sort.by(Sort.Direction.DESC,"createdAt"));

        return urls.stream().map(url -> {
                    UrlResponseDto dto = new UrlResponseDto();
                    dto.setOriginalUrl(url.getOriginalUrl());
                    dto.setShortUrl(url.getShortCode());
                    dto.setCreatedAt(url.getCreatedAt());
                    dto.setExpiryTime(url.getExpiryTime());
                    dto.setClickCount(url.getClickCount());
                    return dto;
                }
        ).toList();


    }
//    public Re findUrl(String shortUrl) {
//        Entities byUrl = urlRepo.findByUrl(shortUrl);
//        String originalUrl = byUrl.getOriginalUrl();
//        return;
//    }
}