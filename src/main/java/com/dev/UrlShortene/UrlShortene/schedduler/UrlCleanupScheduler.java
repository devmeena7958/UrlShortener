package com.dev.UrlShortene.UrlShortene.schedduler;

import com.dev.UrlShortene.UrlShortene.repo.UrlRepo;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;

@Component
@Slf4j
public class UrlCleanupScheduler {

    @Autowired
    private  UrlRepo urlRepo;

    @Scheduled(fixedRate = 3600000) // every hour
    public void deleteExpiredUrl(){
        urlRepo.deleteByExpiryTimeBefore(LocalDateTime.now());

        log.atInfo().setMessage("Expired Url are deleted.").log();
        // OR
//        System.out.println("Expired Url are deleted.");
//        log.info("Expired URL are deleted.");
    }

}
