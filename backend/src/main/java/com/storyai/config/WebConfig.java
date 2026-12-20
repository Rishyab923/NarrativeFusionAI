package com.storyai.config; // Package where this configuration class belongs

// Import to mark this class as a configuration class in Spring Boot
import org.springframework.context.annotation.Configuration;
// Import for configuring CORS (Cross-Origin Resource Sharing)
import org.springframework.web.servlet.config.annotation.CorsRegistry;
// Import for handling static resources like images/audio/files
import org.springframework.web.servlet.config.annotation.ResourceHandlerRegistry;
// Interface to customize Spring MVC configuration
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;
// Import for registering interceptors (like our custom JWT interceptor)
import org.springframework.web.servlet.config.annotation.InterceptorRegistry;
// Import for dependency injection
import org.springframework.beans.factory.annotation.Autowired;
// Import for handling file paths (uploads folder)
import java.io.File;

// Marks this class as a configuration class
@Configuration
public class WebConfig implements WebMvcConfigurer {

    // Automatically injects the JwtInterceptor we created to check tokens
    @Autowired
    private JwtInterceptor jwtInterceptor;

    // This method is used to register interceptors (security checkpoints)
    @Override
    public void addInterceptors(InterceptorRegistry registry) {

        // Add JwtInterceptor to the application to check for valid tokens
        registry.addInterceptor(jwtInterceptor)
                // Apply this security check to all API endpoints starting with /api/
                .addPathPatterns("/api/**")
                // Exclude specific public paths from needing a token (like login and signup)
                .excludePathPatterns(
                        "/api/auth/login", // Login API (user doesn't have token yet)
                        "/api/auth/signup", // Signup API (new user, no token yet)
                        "/api/auth/verify-otp", // OTP verification
                        "/api/auth/resend-otp", // Resend OTP
                        "/uploads/**", // Public files (images/audio/scripts must be accessible)
                        "/api/predict-revenue", // Film Decision AI
                        "/api/predict-popularity" // Film Decision AI
                );
    }

    // This method is used to serve static files (images, audio) directly from the server folder
    @Override
    public void addResourceHandlers(ResourceHandlerRegistry registry) {

        // Get the absolute path of the "uploads" folder on the server's hard drive
        String uploadDir = new File("uploads").getAbsolutePath() + "/";

        // Map the URL path "/uploads/**" to the actual physical folder location
        registry.addResourceHandler("/uploads/**")
                // Tell Spring Boot to serve files from this physical directory
                .addResourceLocations("file:" + uploadDir);
    }

    // This method configures CORS rules (allowing the frontend to talk to the backend)
    @Override
    public void addCorsMappings(CorsRegistry registry) {
        // Apply CORS rules to all endpoints (/**)
        registry.addMapping("/**")
                // Allow requests from any origin pattern to avoid CORS issues
                .allowedOriginPatterns("*")
                // Allow these specific HTTP methods
                .allowedMethods("GET", "POST", "PUT", "DELETE", "OPTIONS")
                // Allow all headers
                .allowedHeaders("*")
                // Allow credentials (like cookies or authorization headers)
                .allowCredentials(true);
    }
}

/*
 * =====================================================================
 * SUMMARY OF WebConfig.java
 * =====================================================================
 * Purpose: This file is the central nervous system for routing and security 
 *          rules in the Spring Boot application.
 * 
 * Main Functionality: 
 * 1. It registers the `JwtInterceptor`, telling Spring which API routes 
 *    require a login token (like generating stories) and which are public 
 *    (like signing up).
 * 2. It exposes the local `uploads` folder so the frontend can access 
 *    generated images and audio files via a URL.
 * 3. It configures CORS, explicitly allowing the React frontend (running on 
 *    port 5173) to communicate with this backend without browser security errors.
 * 
 * Connection: This bridges the gap between raw backend APIs, security 
 *             interceptors, local files, and the React frontend.
 * =====================================================================
 */
