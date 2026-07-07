package com.dev.UrlShortene.UrlShortene.entity;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import lombok.NonNull;
import org.bson.types.ObjectId;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.Document;

import java.time.LocalDateTime;

@Data
@Document(collection = "URL_Collection")
@AllArgsConstructor
@NoArgsConstructor
public class UrlEntity {

    @Id
    private ObjectId id;
    @NotBlank
    private String originalUrl;
    @Indexed(unique = true)
    private String shortCode;
    private LocalDateTime createdAt;
    // user input: number of hours link should live
//    @Min(1)
//    @Max(720)
    private Integer expiryHours;

    // computed expiry timestamp
    private LocalDateTime expiryTime;


    private Integer clickCount = 0;


}
