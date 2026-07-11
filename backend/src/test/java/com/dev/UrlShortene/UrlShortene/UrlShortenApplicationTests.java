package com.dev.UrlShortene.UrlShortene;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.LocalDateTime;

import org.springframework.beans.factory.annotation.Autowired;
import com.dev.UrlShortene.UrlShortene.repo.UserRepo;
import com.dev.UrlShortene.UrlShortene.entity.UserEntity;

@SpringBootTest
class UrlShortenApplicationTests {

	@Autowired
	private UserRepo userRepo;

	@Test
	void contextLoads() {
		UserEntity user = userRepo.findByUserName("bikash");
		if (user != null) {
			System.out.println(">>> FOUND USER bikash: " + user.getUserName() + " with roles " + user.getRoles());
		} else {
			System.out.println(">>> USER bikash NOT FOUND IN DATABASE!");
		}
	}

}

