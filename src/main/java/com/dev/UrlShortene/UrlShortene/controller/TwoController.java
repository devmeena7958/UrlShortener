package com.dev.UrlShortene.UrlShortene.controller;

import com.dev.UrlShortene.UrlShortene.dto.UrlResponseDto;
import com.dev.UrlShortene.UrlShortene.repo.UrlRepo;
import com.dev.UrlShortene.UrlShortene.service.UrlService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.web.bind.annotation.CrossOrigin;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
//@RequestMapping("/admin")
@CrossOrigin(origins = "http://localhost:5173")

public class TwoController {

    @Autowired
    private UrlService urlService;


    @GetMapping("get-all-urls")
    public List<UrlResponseDto> getAllUrl(){

        return urlService.getAllUrl();

    }
}
