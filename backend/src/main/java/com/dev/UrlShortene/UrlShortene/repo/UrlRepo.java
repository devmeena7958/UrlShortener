package com.dev.UrlShortene.UrlShortene.repo;

import com.dev.UrlShortene.UrlShortene.dto.UrlResponseDto;
import com.dev.UrlShortene.UrlShortene.entity.UrlEntity;
import com.dev.UrlShortene.UrlShortene.entity.UserEntity;
import org.bson.types.ObjectId;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface UrlRepo extends MongoRepository<UrlEntity, ObjectId> {

    Optional<UrlEntity> findByShortCode(String shortUrl);

    boolean existsByShortCode(String shortUrl);

    void deleteByExpiryTimeBefore(LocalDateTime time);

    List<UrlEntity> findByExpiryTimeBefore(LocalDateTime now);

//    1. Your method name is not random
//    deleteByExpiryTimeBefore(LocalDateTime now)
//
//    Spring parses it like this:
//
//    delete → operation = DELETE
//    ByExpiryTime → field = expiryTime
//    Before → condition = < (less than)
//
//    So it becomes:
//
//    Delete all documents where expiryTime < givenDate
}