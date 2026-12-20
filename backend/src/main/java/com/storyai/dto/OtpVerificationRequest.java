package com.storyai.dto; // Declares the package for Data Transfer Objects

import jakarta.validation.constraints.Email; // Import for email validation annotation
import jakarta.validation.constraints.NotBlank; // Import for not-blank validation annotation
import jakarta.validation.constraints.Size; // Import for size validation annotation

// Class representing the incoming request payload for OTP verification
public class OtpVerificationRequest {

    // Validates that the email field is not null or empty
    @NotBlank(message = "Email is required")
    // Validates that the email field has a proper email format
    @Email(message = "Invalid email format")
    private String email; // Stores the user's email address

    // Validates that the OTP field is not null or empty
    @NotBlank(message = "OTP is required")
    // Validates that the OTP is exactly 6 characters long
    @Size(min = 6, max = 6, message = "OTP must be exactly 6 digits")
    private String otp; // Stores the 6-digit One-Time Password

    // Default, no-argument constructor required by Spring/Jackson for deserialization
    public OtpVerificationRequest() {}

    // Getter method to retrieve the email
    public String getEmail() { return email; }
    // Setter method to set the email
    public void setEmail(String email) { this.email = email; }

    // Getter method to retrieve the OTP
    public String getOtp() { return otp; }
    // Setter method to set the OTP
    public void setOtp(String otp) { this.otp = otp; }
}

/*
 * =====================================================================
 * SUMMARY OF OtpVerificationRequest.java
 * =====================================================================
 * This class is a Data Transfer Object (DTO) used to capture the request payload 
 * when a user submits an OTP for verification.
 * Its primary responsibilities include:
 * 1. Defining the structure of the incoming JSON data (email and otp).
 * 2. Applying validation constraints (using Jakarta Validation) to ensure the email 
 *    is valid and not empty.
 * 3. Applying validation constraints to ensure the OTP is exactly a 6-character string.
 * 4. Providing getters and setters for the framework to automatically parse the JSON.
 * =====================================================================
 */
