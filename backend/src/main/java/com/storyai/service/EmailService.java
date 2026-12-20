package com.storyai.service; // Declares the package for business logic services

import org.springframework.beans.factory.annotation.Autowired; // Import for Spring dependency injection
import org.springframework.mail.SimpleMailMessage; // Import for creating a simple text email message
import org.springframework.mail.javamail.JavaMailSender; // Import for sending emails
import org.springframework.stereotype.Service; // Import to mark this class as a Spring Service component

// Marks this class as a Spring Service, meaning it contains business logic and is managed by Spring
@Service
public class EmailService {

    // Automatically injects the JavaMailSender instance configured in the application properties
    @Autowired
    private JavaMailSender mailSender;

    // Method to send an email containing an OTP for verification
    public void sendVerificationEmail(String toEmail, String otp) {
        // Create a new simple mail message object
        SimpleMailMessage message = new SimpleMailMessage();
        // Set the recipient's email address
        message.setTo(toEmail);
        // Set the subject line of the email
        message.setSubject("Story AI - Email Verification OTP");
        // Set the main text body of the email, concatenating the OTP into the message
        message.setText("Welcome to Story AI!\n\n" +
                "Your One-Time Password (OTP) for email verification is: " + otp + "\n\n" +
                "This OTP is valid for 10 minutes. Please do not share it with anyone.\n\n" +
                "Best regards,\nThe Story AI Team");

        // Send the constructed email message using the injected mail sender
        mailSender.send(message);
    }
}

/*
 * =====================================================================
 * SUMMARY OF EmailService.java
 * =====================================================================
 * This class is a Spring Service responsible for handling email operations.
 * Its primary responsibilities include:
 * 1. Utilizing Spring's JavaMailSender to dispatch emails.
 * 2. Providing a specialized method, `sendVerificationEmail()`, to format and send 
 *    One-Time Passwords (OTPs) to users during the registration or verification process.
 * 3. Constructing the email details (recipient, subject, and formatted body text) 
 *    and initiating the email dispatch over SMTP.
 * =====================================================================
 */
