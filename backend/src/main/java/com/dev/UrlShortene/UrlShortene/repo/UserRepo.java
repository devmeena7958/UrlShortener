package com.dev.UrlShortene.UrlShortene.repo;

import ch.qos.logback.core.joran.conditional.IfAction;
import com.dev.UrlShortene.UrlShortene.entity.UrlEntity;
import com.dev.UrlShortene.UrlShortene.entity.UserEntity;
import org.apache.catalina.User;
import org.bson.types.ObjectId;
import org.springframework.data.mongodb.repository.MongoRepository;
import org.springframework.data.mongodb.repository.Query;
import org.springframework.stereotype.Repository;

@Repository
public interface UserRepo extends MongoRepository<UserEntity, ObjectId> {

    UserEntity findByUserName(String username);


//    UserEntity findByUserUrlsContains(UrlEntity url);

    @Query("{'userUrls.$id': ?0}")
    UserEntity findByUserUrlsId(ObjectId id);

}
