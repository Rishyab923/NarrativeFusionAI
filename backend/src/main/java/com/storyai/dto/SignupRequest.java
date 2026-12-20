package com.storyai.dto; // Defines the package where this Data Transfer Object (DTO) belongs

import jakarta.validation.constraints.Email; // Imports the annotation to validate email format
import jakarta.validation.constraints.NotBlank; // Imports the annotation to check if a string is empty or null
import jakarta.validation.constraints.Size; // Imports the annotation to enforce a specific length for a string

// Class that acts as a container to receive registration (signup) data from a new user
public class SignupRequest {
    
    // Ensures the user provides their name (it cannot be empty)
    @NotBlank(message = "Name is required")
    // Ensures the name length is reasonable (between 2 and 50 characters)
    @Size(min = 2, max = 50, message = "Name must be between 2 and 50 characters")
    private String name; // Variable to store the user's full name

    // Ensures the user provides an email
    @NotBlank(message = "Email is required")
    // Validates that the input is an actual email address
    @Email(message = "Invalid email format")
    private String email; // Variable to store the user's email address

    // Ensures the user provides a password
    @NotBlank(message = "Password is required")
    // Ensures the password is between 6 and 40 characters for security
    @Size(min = 6, max = 40, message = "Password must be between 6 and 40 characters")
    private String password; // Variable to store the user's chosen password

    // Default constructor needed by Spring/Jackson to convert JSON to this object
    public SignupRequest() {}

    // Getter method to retrieve the user's name
    public String getName() { return name; }
    // Setter method to assign the user's name
    public void setName(String name) { this.name = name; }

    // Getter method to retrieve the user's email
    public String getEmail() { return email; }
    // Setter method to assign the user's email
    public void setEmail(String email) { this.email = email; }

    // Getter method to retrieve the user's password
    public String getPassword() { return password; }
    // Setter method to assign the user's password
    public void setPassword(String password) { this.password = password; }
}

/*
 * =====================================================================
 * SUMMARY OF SignupRequest.java
 * =====================================================================
 * Purpose: This file is a Data Transfer Object (DTO) used to capture the 
 *          details of a new user trying to register an account.
 * 
 * Main Functionality: It collects the user's name, email, and password from 
 *                     the frontend and applies strict validation rules to 
 *                     ensure the data is complete and secure before creating 
 *                     the account in the database.
 * 
 * Connection: It is primarily used by the `AuthController`'s registration 
 *             endpoint to receive the initial payload when the user clicks 
 *             "Sign Up" in the React frontend.
 * =====================================================================
 */
