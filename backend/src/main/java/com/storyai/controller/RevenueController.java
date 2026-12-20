package com.storyai.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.client.RestTemplate;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api")

// IMPORTANT: CORS is handled globally in WebConfig
public class RevenueController {

    private final String ML_BASE_URL = "http://127.0.0.1:5000";

    // =====================================
    // REVENUE
    // =====================================
    @PostMapping("/predict-revenue")
    public ResponseEntity<?> predictRevenue(
            @RequestBody Map<String, Object> payload) {
        try {
            // Check for autofill request
            if (payload.containsKey("autofill_request")) {
                RestTemplate restTemplate = new RestTemplate();
                Object response = restTemplate.postForObject(
                        ML_BASE_URL + "/autofill",
                        payload,
                        Object.class);
                return ResponseEntity.ok(response);
            }

            System.out.println(
                    "\nREVENUE REQUEST FROM FRONTEND:");

            System.out.println(payload);

            RestTemplate restTemplate = new RestTemplate();

            Object response = restTemplate.postForObject(
                    ML_BASE_URL +
                            "/predict-revenue",
                    payload,
                    Object.class);

            System.out.println(
                    "FLASK RESPONSE:");

            System.out.println(response);

            return ResponseEntity.ok(response);

        }

        catch (Exception e) {

            e.printStackTrace();

            Map<String, Object> error = new HashMap<>();

            error.put(
                    "error",
                    "Spring Revenue Error: "
                            + e.getMessage());

            return ResponseEntity
                    .internalServerError()
                    .body(error);

        }

    }

    // =====================================
    // POPULARITY
    // =====================================
    @PostMapping("/predict-popularity")
    public ResponseEntity<?> predictPopularity(
            @RequestBody Map<String, Object> payload) {

        try {

            System.out.println(
                    "\nPOPULARITY REQUEST FROM FRONTEND:");

            System.out.println(payload);

            RestTemplate restTemplate = new RestTemplate();

            Object response = restTemplate.postForObject(
                    ML_BASE_URL +
                            "/predict-popularity",
                    payload,
                    Object.class);

            System.out.println(
                    "FLASK RESPONSE:");

            System.out.println(response);

            return ResponseEntity.ok(response);

        }

        catch (Exception e) {

            e.printStackTrace();

            Map<String, Object> error = new HashMap<>();

            error.put(
                    "error",
                    "Spring Popularity Error: "
                            + e.getMessage());

            return ResponseEntity
                    .internalServerError()
                    .body(error);

        }

    }

}