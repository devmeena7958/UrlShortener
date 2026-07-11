package com.dev.UrlShortene.UrlShortene;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.scheduling.annotation.EnableScheduling;

@SpringBootApplication
@EnableScheduling
public class UrlShortenApplication {

	public static void main(String[] args) {
		SpringApplication.run(UrlShortenApplication.class, args);
	}

}
