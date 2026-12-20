package com.storyai.config;
// Declares the package for configuration classes

import jakarta.servlet.http.HttpServletRequest;
// Import for handling incoming HTTP requests

import jakarta.servlet.http.HttpServletResponse;
// Import for handling HTTP responses

import org.springframework.beans.factory.annotation.Autowired;
// Import for Spring's dependency injection

import org.springframework.stereotype.Component;
// Import to mark this class as a Spring-managed component

import org.springframework.web.servlet.HandlerInterceptor;
// Import the interceptor interface for intercepting requests

// Marks this class as a Spring Bean so it is automatically instantiated and managed by Spring
@Component
// Defines a class that intercepts HTTP requests
public class JwtInterceptor implements HandlerInterceptor {

    // Instructs Spring to automatically inject an instance of JwtUtil here
    @Autowired
    // The utility class used for generating and validating JWT tokens
    private JwtUtil jwtUtil;

    // Indicates that we are overriding a method from the HandlerInterceptor interface
    @Override
    // Method that runs before the controller handles the request
    public boolean preHandle(HttpServletRequest request, HttpServletResponse response, Object handler) throws Exception {

        // Checks if the HTTP request is an OPTIONS request (CORS preflight)
        if ("OPTIONS".equalsIgnoreCase(request.getMethod())) {
            // Allows the OPTIONS request to proceed without any token validation
            return true;
        }

        // Retrieves the 'Authorization' header from the incoming request
        String authHeader = request.getHeader("Authorization");

        // Checks if the header is present and starts with the "Bearer " prefix
        if (authHeader != null && authHeader.startsWith("Bearer ")) {

            // Extracts the actual JWT token by ignoring the first 7 characters ("Bearer ")
            String token = authHeader.substring(7);

            // Validates the extracted token using the injected JwtUtil
            if (jwtUtil.validateToken(token)) {

                // If valid, extracts the user's email address from the token
                String email = jwtUtil.extractEmail(token);

                // Stores the extracted user email in the request attributes for later use by controllers
                request.setAttribute("userEmail", email);

                // Authorizes the request to proceed to the controller
                return true;
            }
        }

        // If token is missing/invalid, sets HTTP response status to 401 (Unauthorized)
        response.setStatus(HttpServletResponse.SC_UNAUTHORIZED);
        
        // Blocks the request from reaching the controller
        return false;
    }
}
