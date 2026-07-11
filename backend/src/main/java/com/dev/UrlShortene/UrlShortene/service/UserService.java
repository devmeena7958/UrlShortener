package com.dev.UrlShortene.UrlShortene.service;

import com.dev.UrlShortene.UrlShortene.Exceptions.UserNotFoundException;
import com.dev.UrlShortene.UrlShortene.entity.UserEntity;
import com.dev.UrlShortene.UrlShortene.repo.UrlRepo;
import com.dev.UrlShortene.UrlShortene.repo.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Service
public class UserService {

    @Autowired
    private  UserRepo userRepo;

    @Autowired
    private UrlRepo urlRepo;

    private  final PasswordEncoder passwordEncoder= new BCryptPasswordEncoder();


    public void createUser(UserEntity user) {

        user.setPassword(passwordEncoder.encode(user.getPassword()));
        user.setRoles(new ArrayList<>(List.of("USER")));
        user.setCreatedAt(LocalDateTime.now());


        userRepo.save(user);

    }

    public List<UserEntity> getAll(){
        return userRepo.findAll();
    }


    public UserEntity findByUserName(String userName){
        UserEntity byUserName = userRepo.findByUserName(userName);
        return byUserName;
    }


    public void saveAdmin(UserEntity user) {

        user.setPassword(passwordEncoder.encode(user.getPassword()));
        user.setRoles(new ArrayList<>(List.of("USER", "ADMIN")));
        user.setCreatedAt(LocalDateTime.now());
        userRepo.save(user);

    }

    public void promoteToAdmin(String userName) {
        UserEntity user = userRepo.findByUserName(userName);
        if (user == null) {
            throw new UserNotFoundException("User not found: " + userName);
        }
        if (!user.getRoles().contains("ADMIN")) {
            user.getRoles().add("ADMIN");
            userRepo.save(user);
        }
    }

    public void demoteFromAdmin(String userName) {
        UserEntity user = userRepo.findByUserName(userName);
        if (user == null) {
            throw new UserNotFoundException("User not found: " + userName);
        }
        user.getRoles().remove("ADMIN");
        userRepo.save(user);
    }

    public void deleteUser(String userName) {
        UserEntity user = userRepo.findByUserName(userName);
        if (user == null) {
            throw new UserNotFoundException("User not found: " + userName);
        }
        // Delete the user's URLs first
        if (user.getUserUrls() != null && !user.getUserUrls().isEmpty()) {
            urlRepo.deleteAll(user.getUserUrls());
        }
        userRepo.delete(user);
    }
}
