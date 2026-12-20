package com.storyai.config; // Defines the package (configuration layer of backend)

// Import JWT classes for creating, parsing, and validating tokens
import io.jsonwebtoken.Claims; // Represents payload (data inside JWT)
import io.jsonwebtoken.Jwts; // Main class to build and parse JWT
import io.jsonwebtoken.SignatureAlgorithm; // Defines encryption algorithm
import io.jsonwebtoken.security.Keys; // Utility to generate secure keys

// Spring annotation to mark this class as a component (managed by Spring)
import org.springframework.stereotype.Component;

// Annotation to run a method after object creation
import jakarta.annotation.PostConstruct;

// Import for cryptographic key
import java.security.Key;

// Import for date/time handling
import java.util.Date;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

// Marks this class as a Spring Bean (auto-detected and used in project)
@Component
public class JwtUtil {

    // Secret key string used to sign the JWT (must be at least 32 bytes for HS256)
    private final String SECRET_KEY_STRING = "ThisIsASecretKeyForStoryAiThatNeedsToBeAtLeastThirtyTwoBytesLong";

    // Key object used internally for signing and verifying tokens
    private Key secretKey;

    // Token expiration time (in milliseconds) → 24 hours
    private final long EXPIRATION_TIME = 86400000; // 24 hours

    // Set to store invalidated (logged out) tokens
    private final Set<String> blacklistedTokens = ConcurrentHashMap.newKeySet();

    // This method runs automatically after the object is created by Spring
    @PostConstruct
    public void init() {
        // Convert the secret string into a secure Key object
        secretKey = Keys.hmacShaKeyFor(SECRET_KEY_STRING.getBytes());
    }

    // Method to generate a JWT token using user's email
    public String generateToken(String email) {

        return Jwts.builder() // Start building the JWT

                .setSubject(email) // Store email as "subject" inside token

                .setIssuedAt(new Date()) // Set current time as token creation time

                // Set expiration time → current time + 24 hours
                .setExpiration(new Date(System.currentTimeMillis() + EXPIRATION_TIME))

                // Sign the token using secret key and HS256 algorithm
                .signWith(secretKey, SignatureAlgorithm.HS256)

                .compact(); // Convert token to string format
    }

    // Method to extract email (subject) from token
    public String extractEmail(String token) {
        return getClaims(token).getSubject(); // Get subject (email) from claims
    }

    // Method to validate token
    public boolean validateToken(String token) {
        // First check if token is blacklisted
        if (blacklistedTokens.contains(token)) {
            return false;
        }
        try {
            // Try extracting claims (if invalid → exception will occur)
            getClaims(token);

            return true; // Token is valid

        } catch (Exception e) {
            // If any error occurs (expired, invalid, tampered token)
            return false; // Token is invalid
        }
    }

    // Method to invalidate a token (logout)
    public void invalidateToken(String token) {
        blacklistedTokens.add(token);
    }

    // Private method to extract all claims (data) from token
    private Claims getClaims(String token) {

        return Jwts.parserBuilder() // Create parser

                .setSigningKey(secretKey) // Use same secret key to verify token

                .build() // Build parser

                .parseClaimsJws(token) // Parse JWT string

                .getBody(); // Get payload (claims data)
    }
}

/*
 * =====================================================================
 * SUMMARY OF JwtUtil.java
 * =====================================================================
 * This class provides utility methods for managing JSON Web Tokens (JWT).
 * Its primary responsibilities include:
 * 1. Generating secure JWTs for authenticated users with a defined expiration time.
 * 2. Extracting information (such as the user's email/subject) from an existing token.
 * 3. Validating tokens to ensure they are authentic, not expired, and have the correct signature.
 * 4. Maintaining a blacklist of invalidated tokens (e.g., after a user logs out) to 
 *    prevent subsequent access using revoked tokens.
 * =====================================================================
 */
