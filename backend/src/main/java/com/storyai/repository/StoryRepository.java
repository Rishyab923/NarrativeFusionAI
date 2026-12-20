package com.storyai.repository; // Defines the package where database repositories are located

import com.storyai.model.Story; // Imports the Story model class
import org.springframework.data.mongodb.repository.MongoRepository; // Imports Spring Data MongoDB interface
import org.springframework.stereotype.Repository; // Imports annotation to mark this as a repository component

import java.util.List; // Imports List to handle multiple story records

// Marks this interface as a Data Access Object (DAO) managed by Spring
@Repository
public interface StoryRepository extends MongoRepository<Story, String> { // Inherits CRUD operations for the Story model with String as ID type
    
    // Custom query method: Automatically fetches all stories and sorts them by creation date in descending order (newest first)
    List<Story> findAllByOrderByCreatedAtDesc();
    
    // Custom query method: Fetches all stories belonging to a specific user (by email) and sorts them newest first
    List<Story> findByUserEmailOrderByCreatedAtDesc(String userEmail);
}

/*
 * =====================================================================
 * SUMMARY OF StoryRepository.java
 * =====================================================================
 * Purpose: This interface handles all database operations (CRUD) for the 
 *          `Story` model.
 * 
 * Main Functionality: By extending `MongoRepository`, it automatically gets 
 *                     methods like `save()`, `findAll()`, and `findById()` 
 *                     without writing any SQL/NoSQL code. It also defines 
 *                     custom queries to fetch stories sorted by date.
 * 
 * Connection: It is used by the `StoryController` and services to save new 
 *             AI generations and retrieve past ones from the MongoDB database.
 * =====================================================================
 */
