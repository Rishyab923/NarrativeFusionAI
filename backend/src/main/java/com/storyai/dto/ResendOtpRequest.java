package com.storyai.dto; // Defines the package where this Data Transfer Object (DTO) belongs

import jakarta.validation.constraints.Email; // Imports the annotation to validate email format
import jakarta.validation.constraints.NotBlank; // Imports the annotation to check if a string is empty or null

// Class that acts as a container to receive data when a user asks to resend their OTP
public class ResendOtpRequest {

    // Ensures that the user provides an email (it cannot be blank)
    @NotBlank(message = "Email is required")
    // Ensures that the provided email follows a valid email format
    @Email(message = "Invalid email format")
    private String email; // Variable to store the email address needing a new OTP

    // Default constructor needed by the Spring framework to properly handle incoming JSON
    public ResendOtpRequest() {}

    // Getter method: allows other parts of the application to read the email
    public String getEmail() { return email; }
    // Setter method: allows the framework to set the email from the incoming request
    public void setEmail(String email) { this.email = email; }
}

/*
 * =====================================================================
 * SUMMARY OF ResendOtpRequest.java
 * =====================================================================
 * Purpose: This file is a Data Transfer Object (DTO) that holds the data 
 *          sent by a user who didn't receive their OTP and wants another one.
 * 
 * Main Functionality: It captures a single field, the user's email address, 
 *                     and validates that it is neither blank nor improperly 
 *                     formatted.
 * 
 * Connection: This class is used in the `AuthController` to safely accept 
 *             the resend-otp request from the frontend login/signup flow.
 * =====================================================================
 */
