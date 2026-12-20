package com.storyai.service; // Defines the package for business logic services

import org.springframework.stereotype.Service; // Imports the annotation to mark this class as a Spring Service

import java.util.concurrent.ConcurrentHashMap; // Imports a thread-safe map for storing data in memory

// Marks this class as a Spring Service, allowing Spring to manage it
@Service
public class LoginAttemptService {

    // The maximum number of failed login attempts allowed before a user is blocked
    private final int MAX_ATTEMPT = 5;
    // The duration of the block in milliseconds (15 minutes)
    private final long BLOCK_DURATION_MS = 15 * 60 * 1000; 

    // A thread-safe cache (in-memory storage) to track failed login attempts per email address
    private final ConcurrentHashMap<String, AttemptData> attemptsCache = new ConcurrentHashMap<>();

    // Method called when a user successfully logs in
    public void loginSucceeded(String key) {
        // If they succeed, we remove their record from the failed attempts cache
        attemptsCache.remove(key);
    }

    // Method called when a user enters the wrong password
    public void loginFailed(String key) {
        // Get their current attempt data, or create a fresh one starting at 0 if they aren't in the cache yet
        AttemptData attempt = attemptsCache.getOrDefault(key, new AttemptData(0, System.currentTimeMillis()));
        // Increase their failure count by 1
        attempt.count++;
        // Update the timestamp to the current time
        attempt.lastAttempt = System.currentTimeMillis();
        // Save the updated record back into the cache
        attemptsCache.put(key, attempt);
    }

    // Method to check if an email address is currently blocked from logging in
    public boolean isBlocked(String key) {
        // If the email is not in the cache, they are definitely not blocked
        if (!attemptsCache.containsKey(key)) {
            return false;
        }
        
        // Retrieve the user's attempt data
        AttemptData attempt = attemptsCache.get(key);
        // Check if they have reached or exceeded the maximum allowed failed attempts
        if (attempt.count >= MAX_ATTEMPT) {
            // If they are blocked, check if 15 minutes have passed since their last failed attempt
            if (System.currentTimeMillis() - attempt.lastAttempt > BLOCK_DURATION_MS) {
                // The block duration has expired, so we remove them from the cache (unblock them)
                attemptsCache.remove(key);
                return false; // Not blocked anymore
            }
            return true; // Still blocked
        }
        // If they haven't reached 5 attempts, they are not blocked
        return false;
    }

    // A private helper class to bundle the fail count and the timestamp together
    private static class AttemptData {
        int count; // Number of failed attempts
        long lastAttempt; // Timestamp of the most recent failure

        // Constructor to easily create a new AttemptData object
        AttemptData(int count, long lastAttempt) {
            this.count = count;
            this.lastAttempt = lastAttempt;
        }
    }
}

/*
 * =====================================================================
 * SUMMARY OF LoginAttemptService.java
 * =====================================================================
 * Purpose: This service implements brute-force protection for the login system.
 * 
 * Main Functionality: It tracks how many times an email address fails to log in. 
 *                     If an email fails 5 times, this service temporarily blocks 
 *                     that email from trying again for 15 minutes. It uses an 
 *                     in-memory `ConcurrentHashMap` for fast, thread-safe tracking.
 * 
 * Connection: This is used directly by the `AuthController` inside the `login` 
 *             endpoint to check if a user is blocked before verifying their password.
 * =====================================================================
 */
