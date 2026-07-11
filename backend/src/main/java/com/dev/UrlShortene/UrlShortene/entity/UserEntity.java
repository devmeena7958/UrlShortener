package com.dev.UrlShortene.UrlShortene.entity;

import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.bson.types.ObjectId;
import org.springframework.data.annotation.Id;
import org.springframework.data.mongodb.core.index.Indexed;
import org.springframework.data.mongodb.core.mapping.DBRef;
import org.springframework.data.mongodb.core.mapping.Document;
import jakarta.validation.constraints.NotBlank;



import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Data
@Document(collection = "USERS")
@AllArgsConstructor
@NoArgsConstructor

public class UserEntity {

    @Id
    private ObjectId userId;
    @Indexed(unique = true)
    @NotBlank
    private String userName;
    @NotBlank
    private String password;
    private String email;
    private LocalDateTime createdAt;
    private List<String> roles = new ArrayList<>();
    @DBRef
    private List<UrlEntity> userUrls = new ArrayList<>();

}
