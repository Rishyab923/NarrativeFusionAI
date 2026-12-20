package com.storyai.repository; // Defines the package for database repositories

import com.storyai.model.User; // Imports the User model class
import org.springframework.data.mongodb.repository.MongoRepository; // Imports the interface for MongoDB operations
import java.util.Optional; // Imports Optional to handle cases where a user might not exist

// This interface allows the application to interact with the "users" collection in MongoDB
public interface UserRepository extends MongoRepository<User, String> { // Inherits standard database commands for the User model
  
  // Custom query method: Spring automatically writes a query to find a user by their email address.
  // Returns an Optional<User> which safely handles if no user is found (avoids NullPointerException)
  Optional<User> findByEmail(String email);
}

/*
 * =====================================================================
 * SUMMARY OF UserRepository.java
 * =====================================================================
 * Purpose: This interface manages all database operations for user accounts.
 * 
 * Main Functionality: It extends `MongoRepository` to provide ready-to-use 
 *                     database commands (save, delete, find). It includes a 
 *                     custom method `findByEmail` to quickly check if an 
 *                     email is already registered or to fetch user details 
 *                     during login.
 * 
 * Connection: It is heavily utilized by the `AuthController`, `LoginAttemptService`, 
 *             and `OtpService` to verify user existence and update passwords/verification status.
 * =====================================================================
 */

