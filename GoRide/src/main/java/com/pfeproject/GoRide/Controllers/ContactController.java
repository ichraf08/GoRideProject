package com.pfeproject.GoRide.Controllers;

import com.pfeproject.GoRide.dto.ContactRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/contact")
@CrossOrigin(origins = "http://localhost:4200") // Autoriser explicitement Angular
public class ContactController {

    @PostMapping
    public ResponseEntity<Map<String, String>> receiveContactMessage(@RequestBody ContactRequest request) {
        // Log pour le debug
        System.out.println(">>> [API CONTACT] Requête reçue de: " + request.getEmail());
        System.out.println("De: " + request.getName() + " (" + request.getEmail() + ")");
        System.out.println("Sujet: " + request.getSubject());
        System.out.println("Message: " + request.getMessage());

        Map<String, String> response = new HashMap<>();
        response.put("message", "Votre demande a été envoyée avec succès. Notre équipe vous contactera sous peu.");
        
        return ResponseEntity.ok(response);
    }
}
