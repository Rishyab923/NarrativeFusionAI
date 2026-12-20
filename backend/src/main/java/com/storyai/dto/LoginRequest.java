package com.storyai.dto; // Defines the package where this Data Transfer Object (DTO) belongs

import jakarta.validation.constraints.Email; // Imports the annotation to validate email format
import jakarta.validation.constraints.NotBlank; // Imports the annotation to check if a string is empty or null
import jakarta.validation.constraints.Size; // Imports the annotation to enforce a specific length for a string

// Class that acts as a container to receive login data from the frontend
public class LoginRequest {

    // Ensures that the user provides an email (it cannot be blank)
    @NotBlank(message = "Email is required")
    // Ensures that the provided email follows a valid email format (e.g., user@example.com)
    @Email(message = "Invalid email format")
    private String email; // Variable to store the user's email address

    // Ensures that the user provides a password (it cannot be blank)
    @NotBlank(message = "Password is required")
    // Ensures that the password is at least 6 characters long for security
    @Size(min = 6, message = "Password must be at least 6 characters long")
    private String password; // Variable to store the user's password

    // Default constructor needed by the Spring framework to create an object of this class
    public LoginRequest() {}

    // Getter method: retrieves the value of the email
    public String getEmail() { return email; }
    // Setter method: updates the value of the email
    public void setEmail(String email) { this.email = email; }

    // Getter method: retrieves the value of the password
    public String getPassword() { return password; }
    // Setter method: updates the value of the password
    public void setPassword(String password) { this.password = password; }
}

/*
 * =====================================================================
 * SUMMARY OF LoginRequest.java
 * =====================================================================
 * Purpose: This file represents the data structure (Data Transfer Object) 
 *          used when a user attempts to log into the application.
 * 
 * Main Functionality: It captures the "email" and "password" sent from the 
 *                     frontend and automatically validates them to ensure 
 *                     they are properly formatted and not empty before 
 *                     processing the login request.
 * 
 * Connection: It is used primarily by the `AuthController` to receive and 
 *             validate the raw JSON login data sent by the React frontend.
 * =====================================================================
 */
