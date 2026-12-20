package com.storyai.service; // Defines the package for business logic services

import com.fasterxml.jackson.databind.JsonNode; // Imports a class to read JSON data structures
import com.fasterxml.jackson.databind.ObjectMapper; // Imports a utility to convert Java objects to JSON and vice-versa
import org.springframework.http.*; // Imports HTTP tools (Headers, Entities, MediaTypes) for making web requests
import org.springframework.stereotype.Service; // Imports the annotation to mark this class as a Spring Service
import org.springframework.beans.factory.annotation.Value; // Imports the annotation to read values from application.properties
import org.springframework.web.client.RestTemplate; // Imports a Spring tool used to make HTTP requests to external APIs (like Groq)

import java.util.*; // Imports standard Java utilities like List, ArrayList, Map, HashMap

// Marks this class as a Service component responsible for interacting with the AI script generator
@Service
public class ScriptService {

    // Variable to hold the API key needed to access the Groq AI service
    private String API_KEY;
    // The exact URL of the Groq API endpoint for chat completions
    private final String URL = "https://api.groq.com/openai/v1/chat/completions";

    // Tool to send HTTP POST requests to the Groq API
    private final RestTemplate restTemplate = new RestTemplate();
    // Tool to parse JSON responses received from the Groq API
    private final ObjectMapper mapper = new ObjectMapper();

    // Constructor: When Spring creates this service, it tries to load the API key
    public ScriptService(@Value("${groq.api.key:}") String propApiKey) {
        // First, try to read the key from the system environment variables
        API_KEY = System.getenv("GROQ_API_KEY");
        // If not found in environment, fall back to application.properties
        if (API_KEY == null || API_KEY.isEmpty()) {
            API_KEY = propApiKey;
        }
        // If still missing, set a placeholder to avoid null pointer errors
        if (API_KEY == null || API_KEY.isEmpty()) {
            API_KEY = "YOUR_API_KEY";
        }
    }

    // --------------------------------------------------
    // GENERATE FULL SCRIPT
    // --------------------------------------------------

    // Method to generate a brand new story script based on a user's prompt
    public List<String> generateScript(String input, int pageCount) throws Exception {

        // List to store each generated page of the story
        List<String> pages = new ArrayList<>();
        // Variable to remember the end of the previous page so the story flows logically
        String previousContext = "";

        // Loop to generate exactly the number of pages requested by the user
        for (int i = 1; i <= pageCount; i++) {
            boolean valid = false; // Flag to track if the generated page meets word count rules
            String cleanedPage = ""; // Variable to hold the final text of the page
            int attempts = 0; // Track how many times we retry generating a page if it's too short

            // Keep trying up to 3 times to get a valid, long-enough page
            while (!valid && attempts < 3) {
                String prompt;
                
                // If it is the first page, we give the AI the initial user concept
                if (i == 1) {
                    prompt = buildFirstPagePrompt(input);
                } 
                // For subsequent pages, we give the AI the end of the previous page
                else {
                    prompt = buildContinuationPrompt(input, previousContext, i, pageCount, null, false);
                }

                // Call the Groq AI API with our strict prompt
                String result = callGroq(prompt, 1500);
                
                // Remove formatting artifacts like **Page 1** that the AI sometimes adds
                cleanedPage = result.replaceAll("\\*\\*Page\\s*\\d+\\*\\*", "").trim();
                
                // Count the words to ensure it meets our length requirement
                int wordCount = cleanedPage.split("\\s+").length;
                if (wordCount >= 350) {
                    valid = true; // The generation is good! Exit the while loop
                }
                attempts++; // Increment retry counter
                
                // If it failed and we haven't hit 3 tries, wait briefly before trying again
                if (!valid && attempts < 3) {
                    Thread.sleep(1500); // Backoff before retry to respect rate limits
                }
            }

            // Save the successfully generated page into our list
            pages.add(cleanedPage);

            // Now we must prepare the 'previousContext' for the NEXT page using a true rolling context window of ~900 words
            String storyOnly = cleanedPage.replaceAll("Choices:[\\s\\S]*", "").trim();
            previousContext = getRollingContext(
                previousContext.isEmpty() ? storyOnly : previousContext + "\n\n" + storyOnly,
                900
            );
            
            // Add a small delay between successful page generations to avoid hitting API rate limits
            if (i < pageCount) {
                Thread.sleep(1500);
            }
        }

        // Return the full list of generated pages
        return pages;
    }

    // --------------------------------------------------
    // CONTINUE STORY
    // --------------------------------------------------

    // Method to continue a story based on a choice made by the user
    public List<String> continueStory(
            String story, // The existing story text
            String choice, // The specific action the user selected
            int remainingPages // How many more pages to generate
    ) throws Exception {

        List<String> pages = new ArrayList<>();
        String previousContext = story; 

        // Extract just the last part of the existing story using the rolling context memory (~900 words)
        previousContext = getRollingContext(story, 900);

        // Loop to generate the remaining pages
        for (int i = 1; i <= remainingPages; i++) {
            boolean valid = false;
            String cleanedPage = "";
            int attempts = 0;

            while (!valid && attempts < 3) {
                String prompt;
                
                // For the first continuation page, inform the AI of the user's specific choice
                if (i == 1) {
                    prompt = buildContinuationPrompt(null, previousContext, 1, remainingPages, choice, true);
                } 
                // For subsequent continuation pages, proceed normally
                else {
                    prompt = buildContinuationPrompt(null, previousContext, i, remainingPages, choice, false);
                }

                // Make the API call
                String result = callGroq(prompt, 1500);
                cleanedPage = result.replaceAll("\\*\\*Page\\s*\\d+\\*\\*", "").trim();

                // Validate word count
                int wordCount = cleanedPage.split("\\s+").length;
                if (wordCount >= 350) {
                    valid = true;
                }
                attempts++;
                
                if (!valid && attempts < 3) {
                    Thread.sleep(1500);
                }
            }

            pages.add(cleanedPage);

            // Prepare rolling context memory for the next page
            String storyOnly = cleanedPage.replaceAll("Choices:[\\s\\S]*", "").trim();
            previousContext = getRollingContext(
                previousContext.isEmpty() ? storyOnly : previousContext + "\n\n" + storyOnly,
                900
            );
            
            if (i < remainingPages) {
                Thread.sleep(1500);
            }
        }

        return pages;
    }

    // --------------------------------------------------
    // GROQ CALL
    // --------------------------------------------------

    // Overloaded helper method that uses a default model (llama-3.3-70b-versatile)
    private String callGroq(String prompt, int maxTokens) throws Exception {
        return callGroq(prompt, maxTokens, "llama-3.3-70b-versatile");
    }

    // Core method that communicates with the external Groq AI API
    private String callGroq(String prompt, int maxTokens, String model) throws Exception {

        // Safety check to ensure an API key exists
        if ("YOUR_API_KEY".equals(API_KEY) || API_KEY == null || API_KEY.isEmpty()) {
            throw new Exception(
                    "GROQ_API_KEY is missing! Please configure the GROQ_API_KEY environment variable.");
        }

        // Create the JSON payload map to send to the API
        Map<String, Object> body = new HashMap<>();

        // Specify which AI model to use
        body.put("model", model);

        // Build the message list (chat format)
        List<Map<String, String>> messages = new ArrayList<>();
        messages.add(Map.of("role", "user", "content", prompt));

        // Add the messages and model settings (temperature controls creativity)
        body.put("messages", messages);
        body.put("temperature", 0.9);
        body.put("max_tokens", maxTokens);

        // Set up the HTTP headers, including the authorization token
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        headers.set("Authorization", "Bearer " + API_KEY);

        // Package the headers and body into a single HttpEntity
        HttpEntity<Map<String, Object>> entity = new HttpEntity<>(body, headers);

        try {
            // Send the POST request to the Groq API and get the response as a String
            ResponseEntity<String> response = restTemplate.postForEntity(
                    URL,
                    entity,
                    String.class);

            // Parse the JSON string into a tree structure
            JsonNode root = mapper.readTree(response.getBody());

            // Extract just the message content from the JSON response
            return root
                    .get("choices")
                    .get(0)
                    .get("message")
                    .get("content")
                    .asText();

        } catch (Exception e) {

            // If the API throws an error (like Rate Limit Exceeded), wait 10 seconds and retry once
            Thread.sleep(10000);

            ResponseEntity<String> response = restTemplate.postForEntity(
                    URL,
                    entity,
                    String.class);

            JsonNode root = mapper.readTree(response.getBody());

            return root
                    .get("choices")
                    .get(0)
                    .get("message")
                    .get("content")
                    .asText();
        }
    }

    // --------------------------------------------------
    // SPLIT PAGES
    // --------------------------------------------------

    // Helper method to split raw text into individual pages based on a specific regex pattern
    private List<String> splitPages(String text) {

        List<String> pages = new ArrayList<>();

        // Splits text whenever it sees **Page 1**, **Page 2**, etc.
        String[] splits = text.split("\\*\\*Page\\s*\\d+\\*\\*");

        // Loop through the split parts
        for (String s : splits) {
            if (!s.trim().isEmpty()) { // Ignore empty splits
                pages.add(s.trim());
            }
        }

        return pages;
    }

    // --------------------------------------------------
    // TRANSLATE SCRIPT (RATE LIMIT FIXED)
    // --------------------------------------------------

    // --------------------------------------------------
    // TRANSLATE SCRIPT (RATE LIMIT SAFE)
    // --------------------------------------------------

    // Method to translate generated story pages into a target language (like Hindi)
    public List<String> translateScript(
            List<String> pages, // Original pages
            String language // Target language
    ) throws Exception {

        List<String> translatedPages = new ArrayList<>();

        // Iterate through each page
        for (int i = 0; i < pages.size(); i++) {
            
            String pageText = pages.get(i);
            
            // If the page is empty, just add an empty string and skip
            if (pageText == null || pageText.trim().isEmpty()) {
                translatedPages.add("");
                continue;
            }

            // Translate the entire page at once (usually ~350 words limit anyway)
            // This flawlessly preserves all paragraph breaks (\n\n) and stops line merging.
            String prompt = "Translate the following cinematic story text to " + language + ".\n" +
                            "Output ONLY the translated text in " + language + " without any extra commentary.\n" +
                            "CRITICAL INSTRUCTION: Maintain all original paragraph spacing and line breaks exactly as they are.\n\n" + 
                            pageText;
            
            // Make the API call using a faster, smaller model (llama-3.1-8b-instant)
            String translatedPage = callGroq(prompt, 1500, "llama-3.1-8b-instant");
            translatedPages.add(translatedPage.trim());
            
            // 2.5s delay protects against Groq API Request Per Minute (RPM) limits
            if (i < pages.size() - 1) {
                Thread.sleep(2500);
            }
        }

        return translatedPages;
    }

    // --------------------------------------------------
    // CINEMATIC PROMPT GENERATION HELPERS
    // --------------------------------------------------

    // Generates a premium cinematic screenplay prompt for Page 1 of the story
    private String buildFirstPagePrompt(String input) {
        return "You are an award-winning cinematic screenplay writer, masterfully crafting a blockbuster-quality cinematic story.\n\n" +
                "Generate Page 1 of the story based on the concept below.\n\n" +
                "Original Story Concept:\n" + input + "\n\n" +
                "INSTRUCTIONS FOR CINEMATIC EXCELLENCE & STYLE:\n" +
                "* Write highly visually and emotionally, as if every scene is being captured on high-end anamorphic lenses. Focus on suspense, heavy atmosphere, character depth, meaningful dialogue, world building, cinematic pacing, powerful cliffhangers, emotional storytelling, and visual spectacle.\n" +
                "* Create completely original content. Do not imitate, recreate, copy, reference, or borrow from any existing film, character, dialogue, franchise, screenplay, scene, or plot.\n" +
                "* Practice strict 'show, don't tell' storytelling. Let the environment, actions, and subtext convey characters' internal state and lore.\n" +
                "* Every page must feel like a premium movie script rather than a standard AI story.\n\n" +
                "OPENING PAGE REQUIREMENTS:\n" +
                "1. Hook the audience within the first 2 paragraphs.\n" +
                "2. Introduce the protagonist naturally.\n" +
                "3. Establish the story world.\n" +
                "4. Introduce a central conflict, mystery, goal, or threat.\n" +
                "5. Build tension progressively.\n" +
                "6. End the page with a strong cinematic cliffhanger.\n\n" +
                "STORY STRUCTURE REQUIREMENTS:\n" +
                "* Target Length: 350–450 words. Aim for approximately 400 words.\n" +
                "* Hard Limit: Do NOT exceed 500 words under any circumstance.\n" +
                "* Ensure there are rich visual details, emotional depth, and realistic pacing throughout.\n\n" +
                "CHOICE GENERATION REQUIREMENTS:\n" +
                "Immediately following the story content, you must generate EXACTLY 3 choices.\n" +
                "Each choice MUST:\n" +
                "* Be a complete, grammatically sound sentence.\n" +
                "* Be highly specific to this exact story context, continuing or radically branching the plot.\n" +
                "* Represent a major, high-stakes cinematic decision that feels like a pivotal movie choice.\n" +
                "* NEVER be generic, lazy, or simple placeholders.\n\n" +
                "EXAMPLES OF CHOICES:\n" +
                "* Bad (DO NOT USE): 'Continue forward.', 'Explore further.', 'Talk to someone.', 'Run away.'\n" +
                "* Good (USE THIS STYLE): 'Follow the mysterious stranger into the abandoned underground tunnel despite the obvious danger.', 'Reveal the classified file to the media and risk exposing the entire operation.', 'Accept the king\\'s offer and betray the rebellion from within.'\n\n" +
                "FORMAT STRICTLY AS FOLLOWS (Do not output markdown headers or other metadata, start directly with the story text):\n\n" +
                "[Detailed, cinematic screenplay-style story content meeting all requirements]\n\n" +
                "Choices:\n" +
                "1. [Full meaningful cinematic choice sentence]\n" +
                "2. [Full meaningful cinematic choice sentence]\n" +
                "3. [Full meaningful cinematic choice sentence]\n\n" +
                "IMPORTANT:\n" +
                "* Do NOT output 'Option A', 'Option B', or similar labels. Use '1.', '2.', '3.' strictly.\n" +
                "* Ensure each choice is entirely unique, dramatic, and descriptive.";
    }

    // Generates a premium cinematic screenplay prompt for continuation pages
    private String buildContinuationPrompt(
            String originalConcept,
            String previousContext,
            int currentPage,
            int totalPages,
            String chosenOption,
            boolean isFirstContinuation
    ) {
        StringBuilder prompt = new StringBuilder();
        prompt.append("You are an award-winning cinematic screenplay writer, masterfully crafting a blockbuster-quality cinematic story.\n\n");
        
        if (isFirstContinuation) {
            prompt.append("Generate the next page (Page 1 of ").append(totalPages).append(" remaining) continuing the ongoing story.\n\n");
            prompt.append("The user made this dramatic choice that must immediately drive the narrative:\n\"").append(chosenOption).append("\"\n\n");
        } else {
            prompt.append("Generate the next page (Page ").append(currentPage).append(" of ").append(totalPages).append(" remaining) continuing the ongoing story.\n\n");
            if (chosenOption != null && !chosenOption.isEmpty()) {
                prompt.append("Original User Choice that led to this sequence:\n\"").append(chosenOption).append("\"\n\n");
            }
        }

        if (originalConcept != null && !originalConcept.isEmpty()) {
            prompt.append("Original Story Concept Reference:\n").append(originalConcept).append("\n\n");
        }

        prompt.append("Previous Context (retained rolling memory of the story so far):\n\"\"\"\n")
              .append(previousContext)
              .append("\n\"\"\"\n\n");

        prompt.append("INSTRUCTIONS FOR CINEMATIC CONTINUITY & EXCELLENCE:\n" +
                "* Maintain a perfectly consistent, premium cinematic screenplay tone. Do not drop the quality or details.\n" +
                "* Continue logically and seamlessly from the previous context. Keep characters, ongoing conflicts, established rules, and raw emotions perfectly aligned.\n" +
                "* Escalate the narrative tension progressively. Every page must feel like a major cinematic sequence ending with a powerful cliffhanger.\n" +
                "* Write highly visually and emotionally. Focus on suspense, atmosphere, character depth, meaningful dialogue, world building, pacing, and visual spectacle.\n" +
                "* Create completely original content. Do not imitate, recreate, copy, reference, or borrow from any existing film, character, dialogue, franchise, screenplay, scene, or plot.\n" +
                "* Practice 'show, don\\'t tell' storytelling. Let reactions, environments, and cinematic beats carry the emotional weight.\n\n" +
                "CONTEXT PRIORITY REQUIREMENTS (Carefully read and carry over from the Previous Context):\n" +
                "You must strictly prioritize preserving and maintaining consistency for:\n" +
                "- Protagonist names, antagonist names, and supporting character names.\n" +
                "- Character relationships and current story goals/missions.\n" +
                "- Major locations and specific world rules.\n" +
                "- Unresolved conflicts, active mysteries, and ongoing plot threads.\n\n" +
                "STORY STRUCTURE REQUIREMENTS:\n" +
                "* Target Length: 350–450 words. Aim for approximately 400 words.\n" +
                "* Hard Limit: Do NOT exceed 500 words under any circumstance.\n" +
                "* Ensure high emotional depth, scene transitions, and cinematic pacing.\n\n" +
                "CHOICE GENERATION REQUIREMENTS:\n" +
                "Immediately following the story content, you must generate EXACTLY 3 choices.\n" +
                "Each choice MUST:\n" +
                "* Be a complete, grammatically sound sentence.\n" +
                "* Be highly specific to this exact story context, continuing or radically branching the plot.\n" +
                "* Represent a major, high-stakes cinematic decision that feels like a pivotal movie choice.\n" +
                "* NEVER be generic, lazy, or simple placeholders.\n\n" +
                "EXAMPLES OF CHOICES:\n" +
                "* Bad (DO NOT USE): 'Continue forward.', 'Explore further.', 'Talk to someone.', 'Run away.'\n" +
                "* Good (USE THIS STYLE): 'Follow the mysterious stranger into the abandoned underground tunnel despite the obvious danger.', 'Reveal the classified file to the media and risk exposing the entire operation.', 'Accept the king\\'s offer and betray the rebellion from within.'\n\n" +
                "FORMAT STRICTLY AS FOLLOWS (Do not output markdown headers or other metadata, start directly with the story text):\n\n" +
                "[Detailed, cinematic screenplay-style story content meeting all requirements]\n\n" +
                "Choices:\n" +
                "1. [Full meaningful cinematic choice sentence]\n" +
                "2. [Full meaningful cinematic choice sentence]\n" +
                "3. [Full meaningful cinematic choice sentence]\n\n" +
                "IMPORTANT:\n" +
                "* Do NOT output 'Option A', 'Option B', or similar labels. Use '1.', '2.', '3.' strictly.\n" +
                "* Ensure each choice is entirely unique, dramatic, and descriptive.");
        return prompt.toString();
    }

    // Extracts a rolling context window of up to maxWords by preserving entire paragraph boundaries
    private String getRollingContext(String accumulatedStory, int maxWords) {
        if (accumulatedStory == null || accumulatedStory.isEmpty()) {
            return "";
        }
        
        // Split content by paragraphs
        String[] paragraphs = accumulatedStory.split("\n\n");
        List<String> keptParagraphs = new ArrayList<>();
        int currentWordCount = 0;
        
        // Start from the newest paragraph and add paragraphs backwards
        for (int i = paragraphs.length - 1; i >= 0; i--) {
            String para = paragraphs[i].trim();
            if (para.isEmpty()) {
                continue;
            }
            int paraWords = para.split("\\s+").length;
            
            // Add if it fits within the word limit, or if we haven't kept any paragraph yet
            if (currentWordCount + paraWords <= maxWords || keptParagraphs.isEmpty()) {
                keptParagraphs.add(0, para); // Insert at the beginning to maintain forward order
                currentWordCount += paraWords;
            } else {
                break; // Stop if adding the paragraph would exceed the limit
            }
        }
        
        return String.join("\n\n", keptParagraphs);
    }
}

/*
 * =====================================================================
 * SUMMARY OF ScriptService.java
 * =====================================================================
 * Purpose: This is the core AI service responsible for generating, continuing, 
 *          and translating cinematic story scripts.
 * 
 * Main Functionality: 
 * 1. Connects to the external Groq AI API using a hidden API Key.
 * 2. Uses detailed prompt engineering to force the AI to write 280+ word pages 
 *    with 3 specific choices at the end.
 * 3. Handles rate-limiting and connection errors automatically (retries).
 * 4. Extracts context to ensure multi-page stories flow logically.
 * 
 * Connection: This is the engine of the app. It is called by `ScriptController` 
 *             and `StoryController` whenever the frontend requests a new story 
 *             or chooses an option to continue.
 * =====================================================================
 */