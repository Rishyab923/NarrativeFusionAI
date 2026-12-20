package com.storyai; // Defines the main root package of the project

import org.springframework.boot.SpringApplication; // Imports the class that launches Spring Boot
import org.springframework.boot.autoconfigure.SpringBootApplication; // Imports the annotation that enables auto-configuration

// This powerful annotation marks this class as the starting point of the Spring Boot app.
// It automatically scans for components, services, and configurations in the com.storyai package.
@SpringBootApplication
public class BackendApplication {
    
    // The main method: this is where the Java program starts executing
    public static void main(String[] args) {
        // Launches the Spring application context, starts the built-in Tomcat server, 
        // and begins listening for web requests
        SpringApplication.run(BackendApplication.class, args);
    }
}

/*
 * =====================================================================
 * SUMMARY OF BackendApplication.java
 * =====================================================================
 * Purpose: This is the entry point (main class) for the entire backend application.
 * 
 * Main Functionality: It uses `SpringApplication.run()` to bootstrap the project. 
 *                     When you start the backend, this file initializes the 
 *                     Spring framework, connects to MongoDB, starts the web server 
 *                     (Tomcat) on port 8080, and loads all your configurations 
 *                     and controllers.
 * 
 * Connection: It is the foundation that loads and connects every single other 
 *             file in the `backend/src/main/java` directory.
 * =====================================================================
 */

