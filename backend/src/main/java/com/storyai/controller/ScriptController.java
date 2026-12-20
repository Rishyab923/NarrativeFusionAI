package com.storyai.controller; // Defines the package for API controllers

import com.storyai.service.ScriptService; // Imports the AI Script generation service
import org.springframework.http.*; // Imports HTTP tools
import org.springframework.web.bind.annotation.*; // Imports Spring Web annotations
import org.springframework.web.client.RestTemplate; // Imports tool for making external API requests

import java.net.URLEncoder; // Imports tool to safely encode text into URLs
import java.nio.charset.StandardCharsets; // Imports standard text encoding
import java.util.*; // Imports standard Java utilities

// Marks this class as a REST Controller to handle script-related requests
@RestController
@RequestMapping("/api")
public class ScriptController {

        // Tool to make HTTP requests (used here for generating images)
        private final RestTemplate restTemplate = new RestTemplate();
        
        // The service containing the actual AI logic
        private final ScriptService scriptService;

        // Constructor dependency injection for the ScriptService
        public ScriptController(ScriptService scriptService) {
                this.scriptService = scriptService;
        }

        // --------------------------------------------------
        // GENERATE SCRIPT
        // --------------------------------------------------

        // Endpoint to generate a brand new story script
        @PostMapping("/generate-script")
        public ResponseEntity<?> generateScript(
                        @RequestBody Map<String, Object> request) {

                try {
                        // Extract the user's prompt/idea from the request
                        String input = request.get("input").toString();

                        // Determine how many pages to generate (default is 8)
                        int pageCount = request.get("pages") != null
                                        ? Integer.parseInt(request.get("pages").toString())
                                        : 8;

                        // Call the service to generate the story pages
                        List<String> pages = scriptService.generateScript(
                                        input,
                                        pageCount);

                        // Return the pages in a JSON response
                        return ResponseEntity.ok(
                                        Map.of("pages", pages));

                } catch (Exception e) {
                        // Return error safely if something fails (e.g., API limits)
                        return ResponseEntity.ok(
                                        Map.of("error", e.getMessage()));
                }
        }

        // --------------------------------------------------
        // CONTINUE STORY
        // --------------------------------------------------

        // Endpoint to continue an ongoing story based on a user choice
        @PostMapping("/continue-story")
        public ResponseEntity<?> continueStory(
                        @RequestBody Map<String, Object> request) {

                try {
                        // Extract the existing story and the user's chosen path
                        String story = request.get("story").toString();
                        String choice = request.get("choice").toString();

                        // Extract how many more pages the user wants
                        int remainingPages = Integer.parseInt(
                                        request.get("remainingPages").toString());

                        // Call the service to generate the next pages based on the choice
                        List<String> newPages = scriptService.continueStory(
                                        story,
                                        choice,
                                        remainingPages);

                        // Return the newly generated pages
                        return ResponseEntity.ok(
                                        Map.of("pages", newPages));

                } catch (Exception e) {
                        return ResponseEntity.ok(
                                        Map.of("error", e.getMessage()));
                }
        }

        // --------------------------------------------------
        // TRANSLATE SCRIPT (NLLB)
        // --------------------------------------------------

        // Endpoint to translate an entire script into another language
        @PostMapping("/translate-script")
        public ResponseEntity<?> translateScript(
                        @RequestBody Map<String, Object> request) {

                try {
                        // Extract the list of story pages from the request
                        List<String> pages = (List<String>) request.get("pages");

                        // Extract the target language (e.g., "Hindi")
                        String language = request.get("language").toString();

                        // Call the service to translate all pages
                        List<String> translated = scriptService.translateScript(
                                        pages,
                                        language);

                        // Return the translated pages
                        return ResponseEntity.ok(
                                        Map.of("pages", translated));

                } catch (Exception e) {
                        return ResponseEntity.ok(
                                        Map.of("error", e.getMessage()));
                }
        }

        // --------------------------------------------------
        // GENERATE IMAGE
        // --------------------------------------------------

        // Endpoint to generate a thumbnail image for the story
        @PostMapping("/generate-image")
        public ResponseEntity<?> generateImage(
                        @RequestBody Map<String, String> request) {

                try {
                        // Get the image prompt from the request
                        String prompt = request.get("prompt");

                        // Encode the prompt so it's safe to put in a URL (e.g., changes spaces to %20)
                        String encoded = URLEncoder.encode(
                                        prompt,
                                        StandardCharsets.UTF_8);

                        // We use a free, open-source AI image generator API (Pollinations.ai)
                        String imageUrlEndpoint = "https://image.pollinations.ai/prompt/"
                                        + encoded;

                        byte[] image = null;
                        int maxRetries = 3;
                        int delayMs = 1500;
                        Exception lastException = null;

                        // Try to get image from Pollinations.ai with retries
                        for (int attempt = 1; attempt <= maxRetries; attempt++) {
                                try {
                                        // Make a GET request to fetch the actual image bytes
                                        ResponseEntity<byte[]> response = restTemplate.exchange(
                                                        imageUrlEndpoint,
                                                        HttpMethod.GET,
                                                        null,
                                                        byte[].class);
                                        image = response.getBody();
                                        if (image != null && image.length > 0) {
                                                break;
                                        }
                                } catch (Exception ex) {
                                        lastException = ex;
                                        // If rate limited, sleep and retry
                                        if (attempt < maxRetries) {
                                                try {
                                                        Thread.sleep((long) delayMs * attempt);
                                                } catch (InterruptedException ie) {
                                                        Thread.currentThread().interrupt();
                                                        break;
                                                }
                                        }
                                }
                        }

                        // If all attempts to Pollinations.ai failed, fall back to LoremFlickr
                        if (image == null) {
                                String tags = extractTags(prompt);
                                String fallbackUrl = "https://loremflickr.com/1024/768/" + tags;
                                try {
                                        ResponseEntity<byte[]> response = restTemplate.exchange(
                                                        fallbackUrl,
                                                        HttpMethod.GET,
                                                        null,
                                                        byte[].class);
                                        image = response.getBody();
                                } catch (Exception ex) {
                                        // Absolute fallback to a generic fantasy/default placeholder
                                        try {
                                                ResponseEntity<byte[]> response = restTemplate.exchange(
                                                                "https://loremflickr.com/1024/768/fantasy",
                                                                HttpMethod.GET,
                                                                null,
                                                                byte[].class);
                                                image = response.getBody();
                                        } catch (Exception ex2) {
                                                // If even the absolute fallback fails, throw the original exception
                                                throw lastException != null ? lastException : ex2;
                                        }
                                }
                        }

                        // Convert the raw bytes into a Base64 string so it can be sent via JSON
                        String base64 = Base64.getEncoder()
                                        .encodeToString(image);

                        // Format it as a Data URI so the frontend can display it in an <img> tag instantly
                        String imageUrl = "data:image/jpeg;base64," + base64;

                        // Return the image
                        return ResponseEntity.ok(
                                         Map.of("imageUrl", imageUrl));

                } catch (Exception e) {
                        return ResponseEntity.ok(
                                         Map.of("error", e.getMessage()));
                }
        }

        /**
         * Helper method to extract keywords (tags) from a descriptive prompt,
         * filtering out common English stop words.
         */
        private String extractTags(String prompt) {
                if (prompt == null || prompt.trim().isEmpty()) {
                        return "fantasy";
                }

                // Lowercase and split by non-alphabetic characters
                String[] words = prompt.toLowerCase().split("[^a-zA-Z]+");

                // Define a set of common stop words to exclude
                Set<String> stopWords = Set.of(
                                "the", "a", "an", "and", "or", "but", "if", "then", "else", "when",
                                "at", "by", "for", "from", "in", "into", "of", "off", "on", "onto",
                                "out", "over", "to", "up", "with", "where", "there", "their", "its",
                                "it", "he", "she", "they", "we", "you", "i", "is", "are", "was", "were",
                                "be", "been", "being", "have", "has", "had", "do", "does", "did", "as",
                                "this", "that", "these", "those");

                List<String> tags = new ArrayList<>();
                for (String word : words) {
                        if (word.length() > 2 && !stopWords.contains(word)) {
                                tags.add(word);
                                if (tags.size() >= 5) {
                                        break; // limit to 5 tags for better accuracy
                                }
                        }
                }

                if (tags.isEmpty()) {
                        return "fantasy";
                }

                return String.join(",", tags);
        }
}

/*
 * =====================================================================
 * SUMMARY OF ScriptController.java
 * =====================================================================
 * Purpose: This controller manages all the AI-related endpoints for generating 
 *          stories, translating text, and creating images.
 * 
 * Main Functionality: It exposes APIs that the React frontend calls to interact 
 *                     with the Groq LLM (for text) and Pollinations API (for images). 
 *                     It extracts data from the HTTP requests, delegates the heavy 
 *                     lifting to `ScriptService`, and packages the AI output into 
 *                     JSON responses.
 * 
 * Connection: This is the primary bridge between the frontend UI and the 
 *             Generative AI capabilities of the platform.
 * =====================================================================
 */