package com.storyai.service; // Defines the package for business logic services

import org.springframework.stereotype.Service; // Imports the annotation to mark this class as a Spring Service

import java.util.Random; // Imports the Random class to generate random numbers
import java.util.concurrent.ConcurrentHashMap; // Imports a thread-safe map for in-memory storage

// Marks this class as a Spring Service to handle OTP (One Time Password) logic
@Service
public class OtpService {

    // A thread-safe, in-memory cache to store OTPs mapped to user email addresses
    private final ConcurrentHashMap<String, OtpData> otpCache = new ConcurrentHashMap<>();
    
    // Defines how long an OTP is valid in milliseconds (5 minutes)
    private final long OTP_VALID_DURATION_MS = 5 * 60 * 1000; 

    // Method to generate a random 6-digit OTP for a given email
    public String generateOtp(String email) {
        // Generates a random integer up to 999999 and formats it to always be exactly 6 digits (pads with leading zeros if needed)
        String otp = String.format("%06d", new Random().nextInt(999999));
        
        // Save the newly generated OTP and the current time to the cache under the user's email
        otpCache.put(email, new OtpData(otp, System.currentTimeMillis()));
        
        // Return the OTP so it can be emailed
        return otp;
    }

    // Method to check if the user provided the correct OTP
    public boolean validateOtp(String email, String otp) {
        // Retrieve the stored OTP data for this email
        OtpData otpData = otpCache.get(email);
        
        // If there is no OTP data (they never requested one, or the server restarted), return false
        if (otpData == null) {
            return false;
        }
        
        // Check if 5 minutes have passed since the OTP was generated
        if (System.currentTimeMillis() - otpData.timestamp > OTP_VALID_DURATION_MS) {
            // The OTP expired, so we delete it from the cache
            otpCache.remove(email); 
            return false; // Return false because it's no longer valid
        }

        // Compare the OTP provided by the user with the one stored in the cache
        if (otpData.otp.equals(otp)) {
            // The OTP is correct! Remove it so it cannot be used again
            otpCache.remove(email); 
            return true; // Return true indicating successful verification
        }
        
        // If the OTP doesn't match, return false
        return false;
    }

    // A private helper class to bundle the actual OTP string and its creation time
    private static class OtpData {
        String otp; // The 6-digit code
        long timestamp; // The exact time it was created

        // Constructor to easily create a new OtpData object
        OtpData(String otp, long timestamp) {
            this.otp = otp;
            this.timestamp = timestamp;
        }
    }
}

/*
 * =====================================================================
 * SUMMARY OF OtpService.java
 * =====================================================================
 * Purpose: This service manages the creation, storage, and validation of 
 *          One-Time Passwords (OTPs) used for email verification.
 * 
 * Main Functionality: 
 * 1. `generateOtp()` creates a random 6-digit string and saves it in memory 
 *    with a timestamp.
 * 2. `validateOtp()` checks if a user-submitted OTP matches the stored one 
 *    and ensures it hasn't expired (valid for 5 minutes).
 * 
 * Connection: Heavily used by `AuthController` during user registration and 
 *             OTP verification.
 * =====================================================================
 */
