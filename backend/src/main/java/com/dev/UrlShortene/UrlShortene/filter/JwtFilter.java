package com.dev.UrlShortene.UrlShortene.filter;

import com.dev.UrlShortene.UrlShortene.utils.JwtUtil;
import io.jsonwebtoken.ExpiredJwtException;
import io.jsonwebtoken.JwtException;
import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.web.authentication.WebAuthenticationDetailsSource;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;

import java.io.IOException;

@Component
public class JwtFilter extends OncePerRequestFilter {

    @Autowired
    private JwtUtil jwtUtil;

    @Autowired
    private UserDetailsService userDetailsService;

    @Override
    protected void doFilterInternal(HttpServletRequest request,
                                    HttpServletResponse response,
                                    FilterChain filterChain)
            throws ServletException, IOException {

        String authHeader = request.getHeader("Authorization");

        System.out.println(">>> JwtFilter: Request URI: " + request.getRequestURI());
        System.out.println(">>> JwtFilter: Auth Header: " + authHeader);

        String jwt = null;
        String username = null;

        // Check for Bearer token
        if (authHeader != null && authHeader.startsWith("Bearer ")) {
            jwt = authHeader.substring(7);
            System.out.println(">>> JwtFilter: Extracted JWT: " + jwt);

            try {
                username = jwtUtil.extractUsername(jwt);
                System.out.println(">>> JwtFilter: Extracted Username: " + username);
            } catch (ExpiredJwtException e) {
                System.out.println(">>> JwtFilter: JWT Token Expired");
            } catch (JwtException e) {
                System.out.println(">>> JwtFilter: Invalid JWT Token: " + e.getMessage());
            }
        } else {
            System.out.println(">>> JwtFilter: No Bearer token found in header.");
        }

        // Authenticate user if not already authenticated
        if (username != null &&
                SecurityContextHolder.getContext().getAuthentication() == null) {

            try {
                UserDetails userDetails =
                        userDetailsService.loadUserByUsername(username);
                System.out.println(">>> JwtFilter: UserDetails loaded for username " + username);

                boolean isValid = jwtUtil.validateToken(jwt, userDetails);
                System.out.println(">>> JwtFilter: Token validation result: " + isValid);

                if (isValid) {
                    UsernamePasswordAuthenticationToken authentication =
                            new UsernamePasswordAuthenticationToken(
                                    userDetails,
                                    null,
                                    userDetails.getAuthorities());

                    authentication.setDetails(
                            new WebAuthenticationDetailsSource()
                                    .buildDetails(request));

                    SecurityContextHolder.getContext()
                            .setAuthentication(authentication);
                    System.out.println(">>> JwtFilter: SecurityContextHolder set with authentication.");
                }
            } catch (Exception e) {
                System.out.println(">>> JwtFilter: Exception loading or validating user: " + e.getMessage());
            }
        }

        filterChain.doFilter(request, response);
    }
}