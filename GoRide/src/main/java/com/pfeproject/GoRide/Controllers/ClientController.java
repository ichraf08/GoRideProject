package com.pfeproject.GoRide.Controllers;

import com.pfeproject.GoRide.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import java.util.List;

@RestController
@RequestMapping("/api/client")
@CrossOrigin(origins = "*", maxAge = 3600)
public class ClientController {

    @Autowired
    private com.pfeproject.GoRide.repositories.BookingRepository bookingRepository;

    @Autowired
    private com.pfeproject.GoRide.repositories.ConversationRepository conversationRepository;

    @Autowired
    private com.pfeproject.GoRide.repositories.RentalContractRepository rentalContractRepository;

    @Autowired
    private com.pfeproject.GoRide.services.ReviewService reviewService;

    @Autowired
    private com.pfeproject.GoRide.services.MessagingService messagingService;

    @Autowired
    private com.pfeproject.GoRide.services.NotificationService notificationService;

    @Autowired
    private com.pfeproject.GoRide.services.RideRequestService rideRequestService;

    @GetMapping("/sidebar-counts")
    public ResponseEntity<?> getClientSidebarCounts(
            @RequestParam(value = "mode", required = false) String mode,
            Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long userId = userDetails.getId();

        java.util.Map<String, Long> counts = new java.util.HashMap<>();

        // 1. Notifications count
        long notificationsCount = notificationService.getUnreadCount(userId);
        counts.put("notifications", notificationsCount);

        // 2. Pending reviews count
        long pendingReviewsCount = reviewService.getPendingReviews(userId).size();
        counts.put("pendingReviews", pendingReviewsCount);

        // 3. Conversations count based on mode
        List<com.pfeproject.GoRide.entities.Conversation> userConversations = conversationRepository.findAllByUserId(userId);
        long conversationsCount = 0;
        if ("TENANT".equalsIgnoreCase(mode)) {
            conversationsCount = userConversations.stream()
                    .filter(c -> "RENTAL".equalsIgnoreCase(c.getContext()))
                    .count();
        } else {
            conversationsCount = userConversations.stream()
                    .filter(c -> "RIDE".equalsIgnoreCase(c.getContext()))
                    .count();
        }
        counts.put("conversations", conversationsCount);

        if ("TENANT".equalsIgnoreCase(mode)) {
            // Rentals count (only for LOCATAIRE)
            long reservationsCount = rentalContractRepository.findByRenterId(userId).size();
            counts.put("reservations", reservationsCount);
            counts.put("trips", reservationsCount); // fallback so standard client-sidebar code works
        } else {
            // Trips count (real bookings of passenger)
            long tripsCount = bookingRepository.findByPassengerId(userId).size();
            counts.put("trips", tripsCount);
            counts.put("reservations", 0L);

            // Current ride count (1 if there is an active ride request, else 0)
            long currentRideCount = 0;
            try {
                var currentRide = rideRequestService.getCurrentClientRide(userId);
                if (currentRide != null) {
                    currentRideCount = 1;
                }
            } catch (Exception e) {
                // No current ride
            }
            counts.put("currentRide", currentRideCount);
        }

        return ResponseEntity.ok(counts);
    }
}
