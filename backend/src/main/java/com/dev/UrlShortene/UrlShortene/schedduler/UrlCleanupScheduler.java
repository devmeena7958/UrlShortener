package com.dev.UrlShortene.UrlShortene.schedduler;

import com.dev.UrlShortene.UrlShortene.entity.UrlEntity;
import com.dev.UrlShortene.UrlShortene.entity.UserEntity;
import com.dev.UrlShortene.UrlShortene.repo.UrlRepo;
import com.dev.UrlShortene.UrlShortene.repo.UserRepo;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.w3c.dom.stylesheets.LinkStyle;

import java.time.LocalDateTime;
import java.util.List;

@Component
@Slf4j
public class UrlCleanupScheduler {

    @Autowired
    private  UrlRepo urlRepo;

    @Autowired
    private UserRepo userRepo;
    @Scheduled(fixedRate = 1000 * 10) // every hour
    public void deleteExpiredUrl(){

        List<UrlEntity> expiredUrls =
                urlRepo.findByExpiryTimeBefore(LocalDateTime.now());

        for (UrlEntity url : expiredUrls) {

            UserEntity user = userRepo.findByUserUrlsId(url.getId());

            if (user != null) {

                user.getUserUrls()
                        .removeIf(u -> u.getId().equals(url.getId()));

                userRepo.save(user);
            }
        }


//        List<UrlEntity> expiredUrls = urlRepo.findByExpiryTimeBefore(LocalDateTime.now());
//
//        for (UrlEntity url : expiredUrls) {
//            UserEntity user = userRepo.findByUserUrlsContains(url);
//
//            if (user != null) {
//                user.getUserUrls().remove(url);
//                userRepo.save(user);
//            }
//        }
//
//        urlRepo.deleteAll(expiredUrls);

//        for (int i = 0; i < expiredUrls.size(); i++) {
//
//            UrlEntity url = expiredUrls.get(i);
//
//            UserEntity user = userRepo.findByUserUrlsContains(url);
//
//            if (user != null) {
//                user.getUserUrls().remove(url);
//                userRepo.save(user);
//            }
//        }



        log.atInfo().setMessage("Expired Url are deleted.").log();
        // OR
//        System.out.println("Expired Url are deleted.");
//        log.info("Expired URL are deleted.");
    }

}
