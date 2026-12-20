package com.storyai.service; // Defines the package for business logic services

import org.apache.pdfbox.pdmodel.PDDocument; // Imports a class to represent a PDF document
import org.apache.pdfbox.text.PDFTextStripper; // Imports a utility to extract text from a PDF
import org.apache.poi.xwpf.usermodel.XWPFDocument; // Imports a class to read Word (DOCX) files
import org.springframework.stereotype.Service; // Imports the annotation to mark this class as a Spring Service
import org.springframework.web.multipart.MultipartFile; // Imports a class to handle files uploaded over HTTP

import java.io.InputStream; // Imports a class to read data streams

// Marks this class as a Spring Service, meaning it handles core business logic
@Service
public class FileService {

    // Method to extract text from an uploaded file
    public String extractText(MultipartFile file) throws Exception {

        // Gets the original name of the uploaded file (e.g., "script.pdf")
        String filename = file.getOriginalFilename();

        // If the filename is missing, throw an error
        if (filename == null) {
            throw new Exception("Invalid file");
        }

        // Check if the file is a PDF by looking at its extension
        if (filename.endsWith(".pdf")) {
            // Call the helper method to extract text from PDF
            return extractFromPDF(file);
        }

        // Check if the file is a Word Document (.docx)
        else if (filename.endsWith(".docx")) {
            // Call the helper method to extract text from DOCX
            return extractFromDOCX(file);
        }

        // If it's neither PDF nor DOCX, throw an unsupported file type error
        else {
            throw new Exception("Only PDF and DOCX supported");
        }
    }

    // Helper method to read text from a PDF file
    private String extractFromPDF(MultipartFile file) throws Exception {
        // Open the file stream and load it into a PDDocument object (using try-with-resources to auto-close)
        try (InputStream is = file.getInputStream();
                PDDocument document = PDDocument.load(is)) {

            // Create a PDFTextStripper to pull out pure text
            PDFTextStripper stripper = new PDFTextStripper();
            // Return the extracted text
            return stripper.getText(document);
        }
    }

    // Helper method to read text from a Word (DOCX) file
    private String extractFromDOCX(MultipartFile file) throws Exception {
        // Open the file stream and load it into an XWPFDocument object
        try (InputStream is = file.getInputStream();
                XWPFDocument doc = new XWPFDocument(is)) {

            // Get all paragraphs, convert them to pure text, and join them with new lines
            return doc.getParagraphs()
                    .stream() // Convert the list of paragraphs into a Stream for easy processing
                    .map(p -> p.getText()) // Extract the text from each paragraph object
                    .reduce("", (a, b) -> a + "\n" + b); // Combine all text chunks into a single big string separated by line breaks
        }
    }
}

/*
 * =====================================================================
 * SUMMARY OF FileService.java
 * =====================================================================
 * Purpose: This service handles reading and extracting text from uploaded 
 *          documents.
 * 
 * Main Functionality: It accepts a `MultipartFile` (a file uploaded from 
 *                     the frontend), checks if it is a `.pdf` or a `.docx`, 
 *                     and uses Apache PDFBox or Apache POI libraries to 
 *                     convert the document's content into a plain Java String.
 * 
 * Connection: Used by the `FileUploadController` when a user uploads a script 
 *             file to generate a story.
 * =====================================================================
 */