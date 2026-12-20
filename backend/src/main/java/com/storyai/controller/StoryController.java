package com.storyai.controller; // Defines the package for API controllers

import com.storyai.model.Story; // Imports the Story data model
import com.storyai.repository.StoryRepository; // Imports the database repository for Stories
import org.springframework.http.ResponseEntity; // Imports wrapper for HTTP responses
import org.springframework.web.bind.annotation.*; // Imports Spring Web annotations
import org.springframework.web.multipart.MultipartFile; // Imports class to handle file uploads
import jakarta.servlet.http.HttpServletRequest; // Imports class to read HTTP request details

import java.io.File; // Imports class to handle files
import java.nio.file.Files; // Imports utility for file operations
import java.nio.file.Path; // Imports class to represent file paths
import java.nio.file.Paths; // Imports utility to create Paths
import java.nio.file.StandardCopyOption; // Imports rule for copying files
import java.util.*; // Imports standard Java utilities

// Marks this class as a REST Controller
@RestController
@RequestMapping("/api/stories") // Base URL for all endpoints in this class
public class StoryController {

    // Automatically injected repository for database operations
    private final StoryRepository storyRepository;

    // Constructor injection: Spring provides the repository when creating this controller
    public StoryController(StoryRepository storyRepository) {
        this.storyRepository = storyRepository;
        
        // When the server starts, ensure the physical folders for file uploads exist
        createDir("uploads/scripts");
        createDir("uploads/images");
        createDir("uploads/audio");
    }

    // Helper method to create a directory if it doesn't already exist on the hard drive
    private void createDir(String pathStr) {
        File dir = new File(pathStr);
        if (!dir.exists()) {
            dir.mkdirs(); // Creates the folder and any missing parent folders
        }
    }

    // Endpoint to fetch stories from the database
    @GetMapping
    public ResponseEntity<List<Story>> getStories(HttpServletRequest request) {
        // Our JwtInterceptor (if the user is logged in) attaches their email to the request
        String userEmail = (String) request.getAttribute("userEmail");
        
        if (userEmail != null) {
            // If logged in, return only stories created by this specific user
            return ResponseEntity.ok(storyRepository.findByUserEmailOrderByCreatedAtDesc(userEmail));
        }
        // If not logged in (or public request), return all stories
        return ResponseEntity.ok(storyRepository.findAllByOrderByCreatedAtDesc());
    }

    // Endpoint to save a new story and its associated files to the database/server
    @PostMapping("/save")
    public ResponseEntity<?> saveStory(
            @RequestParam("title") String title, // The title of the story
            @RequestParam("type") String type, // The type of generation (e.g., "full_story")
            @RequestParam(value = "scriptText", required = false) String scriptText, // The actual text content
            @RequestParam(value = "language", required = false) String language, // The language it was written in
            @RequestParam(value = "script", required = false) MultipartFile script, // An uploaded PDF/DOCX file
            @RequestParam(value = "images", required = false) List<MultipartFile> images, // Uploaded thumbnail images
            @RequestParam(value = "bgm", required = false) MultipartFile bgm, // Uploaded background music file
            HttpServletRequest request // The HTTP request object to check for the user's email
    ) {
        try {
            // Create a new Story object to save to MongoDB
            Story story = new Story();
            story.setTitle(title);
            story.setType(type);
            story.setScriptText(scriptText);
            story.setLanguage(language);
            story.setCreatedAt(new Date());

            // Check if the request was made by a logged-in user
            String userEmail = (String) request.getAttribute("userEmail");
            if (userEmail != null) {
                story.setUserEmail(userEmail); // Link the story to their account
            }

            // Create a unique timestamp to ensure file names don't clash
            long timestamp = System.currentTimeMillis();

            // If a script file was uploaded, save it to the "uploads/scripts" folder
            if (script != null && !script.isEmpty()) {
                String filename = timestamp + "_" + script.getOriginalFilename();
                Path path = Paths.get("uploads/scripts/" + filename);
                Files.copy(script.getInputStream(), path, StandardCopyOption.REPLACE_EXISTING);
                story.setScriptPath("/uploads/scripts/" + filename); // Save the path in the database
            }

            // If images were uploaded, save them to the "uploads/images" folder
            if (images != null && !images.isEmpty()) {
                List<String> imagePaths = new ArrayList<>();
                for (int i = 0; i < images.size(); i++) {
                    MultipartFile img = images.get(i);
                    if (img != null && !img.isEmpty()) {
                        String filename = timestamp + "_" + i + "_" + img.getOriginalFilename();
                        Path path = Paths.get("uploads/images/" + filename);
                        Files.copy(img.getInputStream(), path, StandardCopyOption.REPLACE_EXISTING);
                        imagePaths.add("/uploads/images/" + filename); // Save the paths
                    }
                }
                story.setImagePaths(imagePaths);
            }

            // If an audio file was uploaded, save it to the "uploads/audio" folder
            if (bgm != null && !bgm.isEmpty()) {
                String filename = timestamp + "_" + bgm.getOriginalFilename();
                Path path = Paths.get("uploads/audio/" + filename);
                Files.copy(bgm.getInputStream(), path, StandardCopyOption.REPLACE_EXISTING);
                story.setBgmPath("/uploads/audio/" + filename); // Save the path
            }

            // Finally, save the Story metadata (including file paths) to MongoDB
            storyRepository.save(story);
            return ResponseEntity.ok(story); // Return the saved story back to the frontend

        } catch (Exception e) {
            e.printStackTrace(); // Log the error in the console
            return ResponseEntity.badRequest().body("Failed to save story: " + e.getMessage());
        }
    }

    // Endpoint to delete a specific story from the database
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteStory(@PathVariable String id, HttpServletRequest request) {
        try {
            // Delete the story document from MongoDB using its ID
            storyRepository.deleteById(id);
            return ResponseEntity.ok(Map.of("message", "Story deleted successfully"));
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.badRequest().body("Failed to delete story: " + e.getMessage());
        }
    }
}

/*
 * =====================================================================
 * SUMMARY OF StoryController.java
 * =====================================================================
 * Purpose: This controller manages saving, retrieving, and deleting user-generated 
 *          stories and their associated media files (images, audio, scripts).
 * 
 * Main Functionality: 
 * 1. Automatically creates the required `uploads` folders when the app starts.
 * 2. `/save` endpoint receives `multipart/form-data`, physically saves files 
 *    to the hard drive, and saves the file paths + story text to MongoDB.
 * 3. GET endpoint retrieves a user's specific history of generated stories.
 * 
 * Connection: This acts as the backend storage hub for the frontend's Dashboard 
 *             and Generation result pages.
 * =====================================================================
 */
