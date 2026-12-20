package com.storyai.exception; // Declares the package for exception handling

import org.springframework.http.HttpStatus; // Import for HTTP status codes
import org.springframework.http.ResponseEntity; // Import for HTTP response wrapper
import org.springframework.validation.FieldError; // Import for validation field errors
import org.springframework.web.bind.MethodArgumentNotValidException; // Import for validation exception class
import org.springframework.web.bind.annotation.ControllerAdvice; // Import to mark class as global exception handler
import org.springframework.web.bind.annotation.ExceptionHandler; // Import to map exceptions to specific handler methods

import java.util.HashMap; // Import for HashMap data structure
import java.util.Map; // Import for Map interface

// Marks this class as a global error handler for all controllers in the application
@ControllerAdvice
public class GlobalExceptionHandler {

    // Specifies that this method should handle MethodArgumentNotValidException (validation errors)
    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidationExceptions(MethodArgumentNotValidException ex) {
        // Create a Map to store the field names and their corresponding error messages
        Map<String, String> errors = new HashMap<>();

        // Iterate over all validation errors caught during the request
        ex.getBindingResult().getAllErrors().forEach((error) -> {
            // Extract the name of the field that failed validation
            String fieldName = ((FieldError) error).getField();
            // Extract the default validation error message for that field
            String errorMessage = error.getDefaultMessage();
            // Put the field name and error message into the map
            errors.put(fieldName, errorMessage);
        });

        // Return the map of errors along with a BAD_REQUEST (400) HTTP status code
        return new ResponseEntity<>(errors, HttpStatus.BAD_REQUEST);
    }
}

/*
 * =====================================================================
 * SUMMARY OF GlobalExceptionHandler.java
 * =====================================================================
 * This class serves as a centralized, global error handler for the application.
 * Its primary responsibilities include:
 * 1. Catching specific exceptions (like validation errors) thrown by any controller.
 * 2. Processing `MethodArgumentNotValidException` to extract detailed validation errors
 *    from request bodies.
 * 3. Formatting the errors into a user-friendly key-value map (Field Name -> Error Message).
 * 4. Returning the formatted errors with an appropriate HTTP status code (400 Bad Request) 
 *    so the client understands what went wrong.
 * =====================================================================
 */
