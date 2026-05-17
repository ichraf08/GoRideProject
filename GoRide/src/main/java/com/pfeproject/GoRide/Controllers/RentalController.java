package com.pfeproject.GoRide.Controllers;

import com.pfeproject.GoRide.dto.CalendarEventDTO;
import com.pfeproject.GoRide.dto.MessageResponse;
import com.pfeproject.GoRide.dto.RentalContractDTO;
import com.pfeproject.GoRide.entities.RentalContract;
import com.pfeproject.GoRide.entities.RentalStatus;
import com.pfeproject.GoRide.security.UserDetailsImpl;
import com.pfeproject.GoRide.services.RentalService;
import jakarta.validation.Valid;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/rentals")
@CrossOrigin(origins = "http://localhost:4200", maxAge = 3600)
public class RentalController {

    @Autowired
    private RentalService rentalService;

    /** POST /api/rentals/book — Créer une demande de réservation (client) */
    @PostMapping("/book")
    public ResponseEntity<?> createReservation(
            @Valid @RequestBody RentalContractDTO dto,
            Authentication authentication) {
        try {
            UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
            rentalService.createReservation(userDetails.getId(), dto);
            return ResponseEntity.status(HttpStatus.CREATED).body(new MessageResponse("Réservation créée avec succès"));
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    /** GET /api/rentals/owner — Liste des réservations reçues (propriétaire) */
    @GetMapping("/owner")
    @PreAuthorize("hasRole('FLEET_OWNER')")
    public ResponseEntity<List<RentalContract>> getOwnerReservations(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        return ResponseEntity.ok(rentalService.getOwnerReservations(userDetails.getId()));
    }

    /** GET /api/rentals/client — Réservations du client connecté */
    @GetMapping("/client")
    public ResponseEntity<List<java.util.Map<String, Object>>> getClientReservations(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        System.out.println("[DEBUG] getClientReservations - User: " + userDetails.getEmail() + " | ID: " + userDetails.getId());
        
        // Debug: List all renter IDs in DB
        List<RentalContract> all = rentalService.getAllRentals(); // I'll assume this exists or add it
        System.out.println("[DEBUG] getClientReservations - All Renter IDs in DB: " + 
            all.stream().map(c -> c.getRenter().getId().toString()).collect(java.util.stream.Collectors.joining(", ")));

        List<RentalContract> contracts = rentalService.getClientReservations(userDetails.getId());
        System.out.println("[DEBUG] getClientReservations - Found " + contracts.size() + " contracts for user " + userDetails.getId());
        
        List<java.util.Map<String, Object>> result = contracts.stream().map(c -> {
            java.util.Map<String, Object> map = new java.util.HashMap<>();
            map.put("id", c.getId());
            map.put("startDate", c.getStartDate());
            map.put("endDate", c.getEndDate());
            map.put("proposedPrice", c.getProposedPrice());
            map.put("totalPrice", c.getTotalPrice());
            map.put("finalPrice", c.getFinalPrice());
            map.put("pickupLocation", c.getPickupLocation());
            map.put("returnLocation", c.getReturnLocation());
            map.put("status", c.getStatus());
            map.put("paymentStatus", c.getPaymentStatus());
            map.put("createdAt", c.getCreatedAt());
            map.put("clientNotes", c.getClientNotes());
            
            if (c.getVehicle() != null) {
                map.put("vehicleId", c.getVehicle().getId());
                map.put("vehicleName", c.getVehicle().getBrand() + " " + c.getVehicle().getModel());
                
                java.util.Map<String, Object> v = new java.util.HashMap<>();
                v.put("id", c.getVehicle().getId());
                v.put("brand", c.getVehicle().getBrand());
                v.put("model", c.getVehicle().getModel());
                v.put("category", c.getVehicle().getCategory());
                v.put("location", c.getVehicle().getLocation());
                v.put("depositAmount", c.getVehicle().getDepositAmount());
                v.put("photoUrl", c.getVehicle().getPhotoUrl());
                v.put("imageUrl", c.getVehicle().getPhotoUrl());
                map.put("vehicle", v);
            }
            
            if (c.getOwner() != null) {
                map.put("ownerId", c.getOwner().getId());
                map.put("ownerName", c.getOwner().getFirstName() + " " + c.getOwner().getLastName());
                
                java.util.Map<String, Object> o = new java.util.HashMap<>();
                o.put("id", c.getOwner().getId());
                o.put("firstName", c.getOwner().getFirstName());
                o.put("lastName", c.getOwner().getLastName());
                map.put("owner", o);
            }
            
            return map;
        }).collect(java.util.stream.Collectors.toList());
        
        return ResponseEntity.ok(result);
    }

    @PatchMapping("/{id}/cancel")
    public ResponseEntity<?> cancelReservation(@PathVariable Long id, Authentication authentication) {
        try {
            UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
            RentalContract contract = rentalService.cancelReservation(userDetails.getId(), id);
            return ResponseEntity.ok(contract);
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("message", e.getMessage()));
        } catch (RuntimeException e) {
            return ResponseEntity.status(400).body(Map.of("message", e.getMessage()));
        }
    }

    /** PATCH /api/rentals/{id}/respond — Accepter/Refuser une réservation (propriétaire) */
    @GetMapping("/{id}/invoice")
    public ResponseEntity<?> getInvoice(@PathVariable Long id, Authentication authentication) {
        try {
            UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
            return ResponseEntity.ok(rentalService.getInvoice(userDetails.getId(), id));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("message", e.getMessage()));
        } catch (RuntimeException e) {
            return ResponseEntity.status(400).body(Map.of("message", e.getMessage()));
        }
    }

    @PostMapping("/{id}/extend")
    public ResponseEntity<?> requestExtension(@PathVariable Long id, @RequestBody Map<String, String> body, Authentication authentication) {
        try {
            UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
            String dateStr = body.get("newEndDate");
            java.time.LocalDate newEndDate = java.time.LocalDate.parse(dateStr);
            rentalService.requestExtension(userDetails.getId(), id, newEndDate);
            return ResponseEntity.ok(Map.of("message", "Votre demande de prolongation a été envoyée."));
        } catch (SecurityException e) {
            return ResponseEntity.status(403).body(Map.of("message", e.getMessage()));
        } catch (RuntimeException e) {
            return ResponseEntity.status(400).body(Map.of("message", e.getMessage()));
        }
    }
    @PatchMapping("/{id}/respond")
    @PreAuthorize("hasRole('FLEET_OWNER')")
    public ResponseEntity<?> respondToReservation(
            @PathVariable Long id,
            @RequestBody Map<String, Object> body,
            Authentication authentication) {
        try {
            UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
            String statusStr = (String) body.get("status");
            Double newPrice = null;
            if (body.get("newPrice") != null) {
                newPrice = Double.valueOf(body.get("newPrice").toString());
            }
            RentalStatus status = RentalStatus.valueOf(statusStr);
            RentalContract contract = rentalService.respondToReservation(
                    userDetails.getId(), id, status, newPrice);
            return ResponseEntity.ok(contract);
        } catch (RuntimeException e) {
            return ResponseEntity.badRequest().body(new MessageResponse(e.getMessage()));
        }
    }

    /**
     * GET /api/rentals/owner/calendar
     *
     * Retourne les réservations du propriétaire connecté au format FullCalendar.
     *
     * Réponse JSON :
     * [
     *   {
     *     "title":         "Ahmed M. — BMW Série 3",
     *     "start":         "2026-05-10",
     *     "end":           "2026-05-14",
     *     "status":        "ACCEPTED",
     *     "vehicleName":   "BMW Série 3",
     *     "renterName":    "Ahmed Mansour",
     *     "price":         540.0,
     *     "color":         "#10b981",
     *     "reservationId": 42
     *   }, ...
     * ]
     *
     * Optimisé : JOIN FETCH vehicle + renter → une seule requête SQL.
     * Aucune LazyInitializationException possible.
     */
    @GetMapping("/owner/calendar")
    @PreAuthorize("hasRole('FLEET_OWNER')")
    public ResponseEntity<List<CalendarEventDTO>> getOwnerCalendar(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        List<CalendarEventDTO> events = rentalService.getCalendarEvents(userDetails.getId());
        return ResponseEntity.ok(events);
    }
}
