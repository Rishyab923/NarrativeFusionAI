package com.storyai.controller; // Defines the package for API controllers

import com.storyai.model.User; // Imports the User data model
import com.storyai.repository.UserRepository; // Imports the interface for database operations on users
import com.storyai.dto.UserDTO; // Imports the Data Transfer Object for safely sending user data to the frontend
import com.storyai.dto.SignupRequest; // Imports the format for incoming signup data
import com.storyai.dto.LoginRequest; // Imports the format for incoming login data
import com.storyai.dto.OtpVerificationRequest; // Imports the format for OTP verification data
import com.storyai.dto.ResendOtpRequest; // Imports the format for requesting a new OTP
import com.storyai.service.LoginAttemptService; // Imports the brute-force protection service
import com.storyai.service.OtpService; // Imports the OTP generation/validation service
import com.storyai.service.EmailService; // Imports the email sending service
import org.springframework.beans.factory.annotation.Autowired; // Imports annotation for dependency injection
import org.springframework.http.HttpStatus; // Imports standard HTTP response codes
import org.springframework.http.ResponseEntity; // Imports wrapper for sending HTTP responses
import org.springframework.security.crypto.password.PasswordEncoder; // Imports tool to hash passwords
import org.springframework.web.bind.annotation.*; // Imports Spring Web annotations (like @PostMapping)
import jakarta.validation.Valid; // Imports validation tool to check incoming requests
import java.util.Optional; // Imports a container object that may or may not contain a non-null value
import java.util.Map; // Imports Map interface for key-value pair data structures
import java.util.HashMap; // Imports HashMap implementation for JSON responses
import com.storyai.config.JwtUtil; // Imports tool for generating JWT tokens

// Marks this class as a REST Controller that handles incoming HTTP requests
@RestController
// Maps all endpoints in this class to start with "/api/auth"
@RequestMapping("/api/auth")
public class AuthController {

  // Automatically injects the UserRepository
  @Autowired
  private UserRepository userRepository;

  // Automatically injects the JwtUtil for token creation
  @Autowired
  private JwtUtil jwtUtil;

  // Automatically injects the password encoder (BCrypt)
  @Autowired
  private PasswordEncoder passwordEncoder;

  // Automatically injects the login attempt tracking service
  @Autowired
  private LoginAttemptService loginAttemptService;

  // Automatically injects the OTP service
  @Autowired
  private OtpService otpService;

  // Automatically injects the email service
  @Autowired
  private EmailService emailService;

  // Endpoint to handle new user registration
  @PostMapping("/signup")
  public ResponseEntity<?> signup(@Valid @RequestBody SignupRequest request) {
    // Check if a user with this email already exists in the database
    Optional<User> existing = userRepository.findByEmail(request.getEmail());
    if (existing.isPresent()) {
      // If they exist, return a 400 Bad Request error
      return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", "User already exists"));
    }
    
    // Create a new user object. Passwords MUST be encoded before saving.
    // Notice that 'verified' is false by default in the User model.
    User user = new User(null, request.getName(), request.getEmail(), passwordEncoder.encode(request.getPassword()));
    // Save the user to the MongoDB database
    userRepository.save(user);
    
    // Try to generate and send OTP email. If email sending fails, signup still succeeds.
    try {
      // Generate a 6-digit OTP for this user
      String otp = otpService.generateOtp(user.getEmail());
      // Send the OTP via email
      emailService.sendVerificationEmail(user.getEmail(), otp);
    } catch (Exception emailEx) {
      // Log the email error but don't fail the signup
      System.err.println("Warning: Failed to send verification email to " + user.getEmail() + ": " + emailEx.getMessage());
      // Return success but with a warning about email
      return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", "Signup successful, but we couldn't send the verification email. Please use 'Resend OTP' on the verification page."));
    }
    
    // Return a 201 Created success message
    return ResponseEntity.status(HttpStatus.CREATED).body(Map.of("message", "Signup successful. Please verify your email with the OTP sent to you."));
  }

  // Endpoint to verify the OTP sent to the user's email
  @PostMapping("/verify-otp")
  public ResponseEntity<?> verifyOtp(@Valid @RequestBody OtpVerificationRequest request) {
    // Check if the OTP is correct and hasn't expired
    boolean isValid = otpService.validateOtp(request.getEmail(), request.getOtp());
    
    // If invalid, return a 400 Bad Request error
    if (!isValid) {
      return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", "Invalid or expired OTP"));
    }
    
    // Find the user in the database
    Optional<User> userOpt = userRepository.findByEmail(request.getEmail());
    if (userOpt.isPresent()) {
      User user = userOpt.get();
      // Set their verification status to true
      user.setVerified(true);
      // Save the updated user back to the database
      userRepository.save(user);
      // Return a 200 OK success message
      return ResponseEntity.ok(Map.of("message", "Email verified successfully"));
    }
    
    // If the user doesn't exist for some reason, return a 404 Not Found error
    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
  }

  // Endpoint to request a new OTP if the old one expired
  @PostMapping("/resend-otp")
  public ResponseEntity<?> resendOtp(@Valid @RequestBody ResendOtpRequest request) {
    // Find the user
    Optional<User> userOpt = userRepository.findByEmail(request.getEmail());
    
    // If user exists and is NOT verified yet
    if (userOpt.isPresent() && !userOpt.get().isVerified()) {
      // Generate a new OTP and send it
      String otp = otpService.generateOtp(request.getEmail());
      emailService.sendVerificationEmail(request.getEmail(), otp);
      return ResponseEntity.ok(Map.of("message", "A new OTP has been sent to your email"));
    } 
    // If user exists but is ALREADY verified
    else if (userOpt.isPresent() && userOpt.get().isVerified()) {
      return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", "Email is already verified"));
    }
    // If user doesn't exist
    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
  }

  // Endpoint to handle user login and issue JWT tokens
  @PostMapping("/login")
  public ResponseEntity<?> login(@Valid @RequestBody LoginRequest request) {
    // First, check if this email is temporarily blocked due to too many failed attempts
    if (loginAttemptService.isBlocked(request.getEmail())) {
      return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS).body(Map.of("message", "Too many failed login attempts. Please try again later."));
    }

    // Look for the user in the database
    Optional<User> dbUserOpt = userRepository.findByEmail(request.getEmail());
    if (dbUserOpt.isPresent()) {
      User dbUser = dbUserOpt.get();
      
      // Prevent login if the email address hasn't been verified with an OTP
      if (!dbUser.isVerified()) {
        return ResponseEntity.status(HttpStatus.FORBIDDEN).body(Map.of("message", "Please verify your email before logging in"));
      }

      // Check if the password they typed matches the hashed password in the database
      if (passwordEncoder.matches(request.getPassword(), dbUser.getPassword())) {
        // Correct password! Reset the failed attempt counter
        loginAttemptService.loginSucceeded(request.getEmail()); 
        
        // Generate a JWT token for secure API access
        String token = jwtUtil.generateToken(dbUser.getEmail());
        
        // Prepare the success response containing the token and user details
        Map<String, Object> response = new HashMap<>();
        response.put("token", token);
        response.put("user", new UserDTO(dbUser)); // Using UserDTO so we don't accidentally send the hashed password
        
        return ResponseEntity.ok(response);
      }
    }
    
    // If email isn't found OR password doesn't match, record a failed attempt
    loginAttemptService.loginFailed(request.getEmail()); 
    // Return a generic 401 Unauthorized error (generic so hackers don't know if the email exists)
    return ResponseEntity.status(HttpStatus.UNAUTHORIZED).body(Map.of("message", "Invalid credentials"));
  }

  // Endpoint to log a user out
  @PostMapping("/logout")
  public ResponseEntity<?> logout(@RequestHeader(value = "Authorization", required = false) String authHeader) {
    // Check if the request includes a valid Bearer token
    if (authHeader != null && authHeader.startsWith("Bearer ")) {
      // Extract the token (removing "Bearer ")
      String token = authHeader.substring(7);
      // Invalidate the token so it can no longer be used
      jwtUtil.invalidateToken(token);
      return ResponseEntity.ok(Map.of("message", "Logout successful"));
    }
    // If no valid token was provided
    return ResponseEntity.status(HttpStatus.BAD_REQUEST).body(Map.of("message", "Invalid or missing token"));
  }

  // Endpoint to fetch basic user profile data
  @GetMapping("/user/{email}")
  public ResponseEntity<?> getUser(@PathVariable String email) {
    // Look up the user by the email in the URL path
    Optional<User> userOpt = userRepository.findByEmail(email);
    if (userOpt.isPresent()) {
      // Return their data safely wrapped in a DTO
      return ResponseEntity.ok(new UserDTO(userOpt.get()));
    }
    // If they aren't found
    return ResponseEntity.status(HttpStatus.NOT_FOUND).body(Map.of("message", "User not found"));
  }
}

/*
 * =====================================================================
 * SUMMARY OF AuthController.java
 * =====================================================================
 * Purpose: This file handles all HTTP requests related to user authentication 
 *          and account management.
 * 
 * Main Functionality: 
 * 1. Provides API endpoints for `/signup`, `/login`, `/verify-otp`, 
 *    `/resend-otp`, and `/logout`.
 * 2. Connects the dots between the frontend React application and the backend 
 *    services (like the Database, Email, OTP, and Security services).
 * 3. Enforces business rules (e.g., users cannot log in without being verified, 
 *    passwords must be hashed, accounts get blocked after 5 failed logins).
 * 
 * Connection: This is the very first controller the React frontend interacts 
 *             with when a user tries to access the platform.
 * =====================================================================
 */


