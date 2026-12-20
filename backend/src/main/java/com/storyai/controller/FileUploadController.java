package com.storyai.controller; // Defines the package for API controllers

import com.storyai.service.FileService; // Imports the service that handles file processing
import org.springframework.beans.factory.annotation.Autowired; // Imports annotation for dependency injection
import org.springframework.http.ResponseEntity; // Imports wrapper for HTTP responses
import org.springframework.web.bind.annotation.*; // Imports Spring Web annotations (like @PostMapping)
import org.springframework.web.multipart.MultipartFile; // Imports class to handle uploaded files

import java.util.HashMap; // Imports HashMap for structuring JSON responses
import java.util.Map; // Imports Map interface

// Marks this class as a REST Controller to handle API requests
@RestController
// Sets the base URL for these endpoints to "/api"
@RequestMapping("/api")
public class FileUploadController {

    // Automatically injects the FileService to do the heavy lifting of reading files
    @Autowired
    private FileService fileService;

    // Defines an endpoint that listens for POST requests at "/api/upload-story-file"
    @PostMapping("/upload-story-file")
    public ResponseEntity<?> uploadFile(@RequestParam("file") MultipartFile file) {
        try {
            // Send the uploaded file to the FileService to extract the raw text
            String text = fileService.extractText(file);

            // Create a Map to represent our JSON response
            Map<String, String> response = new HashMap<>();
            // Put the extracted text inside the response under the key "text"
            response.put("text", text);

            // Send back a 200 OK response containing the text
            return ResponseEntity.ok(response);

        } catch (Exception e) {
            // If anything goes wrong (like a bad file type), return a 400 Bad Request with the error message
            return ResponseEntity.badRequest().body(e.getMessage());
        }
    }
}

/*
 * =====================================================================
 * SUMMARY OF FileUploadController.java
 * =====================================================================
 * Purpose: This controller provides an endpoint for users to upload PDF 
 *          or DOCX script files.
 * 
 * Main Functionality: It receives the file via an HTTP POST request, passes 
 *                     it to the `FileService` to extract the text, and then 
 *                     returns that text as a JSON response to the frontend.
 * 
 * Connection: This is used by the frontend's "Upload Script" feature so 
 *             users don't have to copy-paste their scripts manually.
 * =====================================================================
 */