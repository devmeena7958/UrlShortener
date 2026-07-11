package com.dev.UrlShortene.UrlShortene.config;


import com.dev.UrlShortene.UrlShortene.entity.UserEntity;
import com.dev.UrlShortene.UrlShortene.service.UserService;
import com.dev.UrlShortene.UrlShortene.utils.JwtUtil;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.core.Authentication;
import org.springframework.security.oauth2.core.user.OAuth2User;
import org.springframework.security.web.authentication.SimpleUrlAuthenticationSuccessHandler;
import org.springframework.stereotype.Component;
import org.springframework.web.util.UriComponentsBuilder;

import java.io.IOException;

@Component
public class OAuth2AuthenticationSuccessHandler extends SimpleUrlAuthenticationSuccessHandler {

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private UserService userService;

    @Override
    public void onAuthenticationSuccess(HttpServletRequest request, HttpServletResponse response,
                                        Authentication authentication) throws IOException, ServletException {
        OAuth2User oAuth2User = (OAuth2User) authentication.getPrincipal();
        String email = oAuth2User.getAttribute("email");
        String name = oAuth2User.getAttribute("name");
        if (name == null && email != null) {
            name = email.split("@")[0];
        }

        // Find or auto-register the user in MongoDB
        UserEntity user = userService.findByUserName(name);
        if (user == null) {
            user = new UserEntity();
            user.setUserName(name);
            user.setEmail(email);
            user.setPassword(""); // Empty password since they authenticate via Google OAuth
            userService.createUser(user);
        }

        // Generate JWT
        String token = jwtUtil.generateToken(user.getUserName());
        String rolesJson = user.getRoles().contains("ADMIN") ? "[\"USER\",\"ADMIN\"]" : "[\"USER\"]";

        // Redirect back to frontend with parameters
        String targetUrl = UriComponentsBuilder.fromUriString("http://localhost:5173")
                .queryParam("token", token)
                .queryParam("username", user.getUserName())
                .queryParam("roles", rolesJson)
                .build().toUriString();

        getRedirectStrategy().sendRedirect(request, response, targetUrl);
    }
}
