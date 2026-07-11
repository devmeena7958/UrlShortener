package com.dev.UrlShortene.UrlShortene.controller;

import com.dev.UrlShortene.UrlShortene.entity.UserEntity;
import com.dev.UrlShortene.UrlShortene.service.UrlService;
import com.dev.UrlShortene.UrlShortene.service.UserDetailServiceImpl;
import com.dev.UrlShortene.UrlShortene.service.UserService;
import com.dev.UrlShortene.UrlShortene.utils.JwtUtil;
import lombok.experimental.Accessors;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.AuthenticationException;
import org.springframework.security.core.parameters.P;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;

import java.net.URI;
import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/public")
@CrossOrigin(origins = "http://localhost:5173")
@Slf4j
public class PublicController {

    @Autowired
    private UserService userService;
    @Autowired
    private UrlService urlService;

    @Autowired
    private AuthenticationManager authenticationManager;

    @Autowired
    private UserDetailServiceImpl userDetailServiceImpl;

    @Autowired
    private JwtUtil jwtUtil;

    @GetMapping("/health-check")
    public String healthCheck() {
        return "OK";
    }

    @PostMapping("/create-user")
    public ResponseEntity<UserEntity> createUser(@RequestBody UserEntity user){

        userService.createUser(user);
        return ResponseEntity.status(HttpStatus.CREATED).body(user);
    }

    @PostMapping("/bootstrap-admin")
    public ResponseEntity<?> bootstrapAdmin(@RequestBody UserEntity user) {
        // Only allow if no admins exist yet (first-time setup)
        boolean adminExists = userService.getAll().stream()
                .anyMatch(u -> u.getRoles() != null && u.getRoles().contains("ADMIN"));
        if (adminExists) {
            return ResponseEntity.status(HttpStatus.FORBIDDEN)
                    .body("An admin already exists. Use the admin panel to create more.");
        }
        userService.saveAdmin(user);
        return ResponseEntity.status(HttpStatus.CREATED).body("First admin created successfully.");
    }

    @PostMapping("/login")
    public ResponseEntity<?> login (@RequestBody UserEntity user){

        try {
            authenticationManager.authenticate(
                    new UsernamePasswordAuthenticationToken(user.getUserName(), user.getPassword()));
            UserDetails userDetails = userDetailServiceImpl.loadUserByUsername(user.getUserName());
            String jwtToken = jwtUtil.generateToken(userDetails.getUsername());

            UserEntity dbUser = userService.findByUserName(user.getUserName());

            Map<String, Object> response = new HashMap<>();
            response.put("token", jwtToken);
            response.put("username", user.getUserName());
            response.put("roles", dbUser.getRoles());

            return new ResponseEntity<>(response, HttpStatus.CREATED);

        } catch (AuthenticationException e) {
            log.error("Exception while Login" + e);
            return new ResponseEntity<>("Invalid Username and Password.",HttpStatus.BAD_REQUEST);
        }

    }


    @GetMapping("/{shortUrl}")
    public ResponseEntity<?> redirect(@PathVariable String shortUrl) {


        String originalUrl = urlService.originalUrl(shortUrl);

        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(originalUrl))
                .build();


//        return ResponseEntity.status(302)
//                .header("Location", entity.getOriginalUrl())
//                .build();
//
    }

}
