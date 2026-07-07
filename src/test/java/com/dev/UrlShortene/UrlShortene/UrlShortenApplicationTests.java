package com.dev.UrlShortene.UrlShortene;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.SpringBootTest;

import java.time.LocalDateTime;

@SpringBootTest
class UrlShortenApplicationTests {

	@Test
	void contextLoads() {
		LocalDateTime now = LocalDateTime.now();
		System.out.println(now);
//		System.out.println(now + 1);
	}

}
