package com.storyai.config; // Defines the package for configuration files

import org.springframework.context.annotation.Bean; // Imports annotation to create Spring-managed objects
import org.springframework.context.annotation.Configuration; // Imports annotation to mark this as a setup class
import org.springframework.security.config.annotation.web.builders.HttpSecurity; // Imports security builder
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity; // Imports annotation to enable web security
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder; // Imports the BCrypt hashing algorithm
import org.springframework.security.crypto.password.PasswordEncoder; // Imports the interface for password encoding
import org.springframework.security.web.SecurityFilterChain; // Imports the class that chains security rules

// Tells Spring this class contains configuration settings
@Configuration
// Activates Spring Security for the web application
@EnableWebSecurity
public class SecurityConfig {

    // Defines a Bean that configures the main security filter chain
    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http) throws Exception {
        // Disable CSRF (Cross-Site Request Forgery) protection.
        // We do this because authentication is already handled manually by our custom JwtInterceptor.
        http.csrf(csrf -> csrf.disable())
                // Enable CORS (Cross-Origin Resource Sharing) to allow requests from the React frontend
                .cors(cors -> {
                }) 
                // Configure authorization: allow EVERY request to pass through Spring Security's default block
                // (Our JwtInterceptor will handle the actual route protection later)
                .authorizeHttpRequests(auth -> auth.anyRequest().permitAll());
                
        // Build and return the configured security chain
        return http.build();
    }

    // Defines a Bean for password encryption
    @Bean
    public PasswordEncoder passwordEncoder() {
        // Uses BCrypt, a strong hashing algorithm, to safely store user passwords
        return new BCryptPasswordEncoder();
    }
}

/*
 * =====================================================================
 * SUMMARY OF SecurityConfig.java
 * =====================================================================
 * Purpose: This file configures the basic Spring Security settings for the backend.
 * 
 * Main Functionality: 
 * 1. It turns off default strict security measures like CSRF so our custom 
 *    JWT logic can take over.
 * 2. It allows all requests through the initial security layer (relying on 
 *    `WebConfig` and `JwtInterceptor` to block unauthorized access).
 * 3. It provides a `PasswordEncoder` (BCrypt) used across the app to hash 
 *    passwords before saving them to the database.
 * 
 * Connection: Used throughout the app, specifically when the `AuthController` 
 *             needs to hash a new password during signup or verify a password 
 *             during login.
 * =====================================================================
 */
