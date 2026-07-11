package com.dev.UrlShortene.UrlShortene.controller;

import com.dev.UrlShortene.UrlShortene.entity.UserEntity;
import com.dev.UrlShortene.UrlShortene.service.UserService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/admin")
@CrossOrigin(origins = "http://localhost:5173")
public class AdminController {
    @Autowired
    private UserService userService;

    @GetMapping("/all-user")
    public ResponseEntity<?> getAllUser(){
        List<UserEntity> allUser = userService.getAll();
        if(allUser != null && !allUser.isEmpty()){
            return ResponseEntity.ok(allUser);
        }
        return ResponseEntity.ok(List.of());
    }

    @PostMapping("/create-admin")
    public ResponseEntity<?> createAdmin(@RequestBody UserEntity user) {
        if (user != null){
            userService.saveAdmin(user);
            return ResponseEntity.ok(user);
        }
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/promote/{userName}")
    public ResponseEntity<?> promoteToAdmin(@PathVariable String userName) {
        userService.promoteToAdmin(userName);
        return ResponseEntity.ok("User promoted to admin successfully.");
    }

    @PutMapping("/demote/{userName}")
    public ResponseEntity<?> demoteFromAdmin(@PathVariable String userName) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String currentUser = auth.getName();

        if (currentUser.equals(userName)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("You cannot demote yourself.");
        }

        userService.demoteFromAdmin(userName);
        return ResponseEntity.ok("User demoted from admin successfully.");
    }

    @DeleteMapping("/delete-user/{userName}")
    public ResponseEntity<?> deleteUser(@PathVariable String userName) {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        String currentUser = auth.getName();

        if (currentUser.equals(userName)) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body("You cannot delete yourself.");
        }

        userService.deleteUser(userName);
        return ResponseEntity.ok("User deleted successfully.");
    }

}
