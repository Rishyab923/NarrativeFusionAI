package com.storyai.dto; // Declares the package for Data Transfer Objects

import com.storyai.model.User; // Import the User model class

// Class used to transfer user data securely without exposing sensitive fields (like passwords)
public class UserDTO {
    // Unique identifier for the user
    private String id;
    // Full name of the user
    private String name;
    // Email address of the user
    private String email;
    // Role assigned to the user (e.g., ADMIN, USER)
    private String role;
    // Flag indicating whether the user has verified their email
    private boolean verified;

    // Constructor that accepts a User model and maps its fields to the DTO
    public UserDTO(User user) {
        // Check if the provided user is not null to avoid NullPointerException
        if (user != null) {
            // Copy the ID from the User model
            this.id = user.getId();
            // Copy the name from the User model
            this.name = user.getName();
            // Copy the email from the User model
            this.email = user.getEmail();
            // Copy the role from the User model
            this.role = user.getRole();
            // Copy the verification status from the User model
            this.verified = user.isVerified();
        }
    }

    // Getter method to retrieve the user ID
    public String getId() { return id; }
    // Setter method to update the user ID
    public void setId(String id) { this.id = id; }

    // Getter method to retrieve the user's name
    public String getName() { return name; }
    // Setter method to update the user's name
    public void setName(String name) { this.name = name; }

    // Getter method to retrieve the user's email
    public String getEmail() { return email; }
    // Setter method to update the user's email
    public void setEmail(String email) { this.email = email; }

    // Getter method to retrieve the user's role
    public String getRole() { return role; }
    // Setter method to update the user's role
    public void setRole(String role) { this.role = role; }

    // Getter method to check if the user is verified
    public boolean isVerified() { return verified; }
    // Setter method to update the user's verification status
    public void setVerified(boolean verified) { this.verified = verified; }
}

/*
 * =====================================================================
 * SUMMARY OF UserDTO.java
 * =====================================================================
 * This class is a Data Transfer Object (DTO) used to represent user information.
 * Its primary responsibilities include:
 * 1. Filtering sensitive information: It maps data from the core `User` model but 
 *    intentionally omits sensitive fields like passwords.
 * 2. Providing a clean, structured JSON response format for APIs returning user details.
 * 3. Converting a `User` entity to a `UserDTO` easily through its constructor.
 * =====================================================================
 */

