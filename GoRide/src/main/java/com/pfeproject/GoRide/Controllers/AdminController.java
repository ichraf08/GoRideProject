package com.pfeproject.GoRide.Controllers;

import com.pfeproject.GoRide.entities.*;
import com.pfeproject.GoRide.repositories.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.time.LocalDateTime;
import java.time.format.TextStyle;
import java.time.ZoneId;

@RestController
@RequestMapping("/api/admin")
@CrossOrigin(origins = "http://localhost:4200", maxAge = 3600)
@PreAuthorize("hasRole('ADMIN')")
public class AdminController {

    @Autowired
    private UserRepo userRepo;

    @Autowired
    private com.pfeproject.GoRide.repositories.BookingRepository bookingRepository;

    @Autowired
    private com.pfeproject.GoRide.services.ReviewService reviewService;

    @Autowired
    private com.pfeproject.GoRide.services.MessagingService messagingService;

    @Autowired
    private com.pfeproject.GoRide.services.NotificationService notificationService;

    @Autowired
    private com.pfeproject.GoRide.services.RideRequestService rideRequestService;

    @Autowired
    private VehicleRepository vehicleRepository;

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @GetMapping("/dashboard/stats")
    public ResponseEntity<?> getDashboardStats() {
        long totalUsers = userRepo.count();
        long registeredVehicles = vehicleRepository.count();
        
        double revenue = 0.0;
        List<Transaction> transactions = transactionRepository.findAll();
        for (Transaction t : transactions) {
            if ("COMPLETED".equalsIgnoreCase(t.getStatus())) {
                revenue += t.getAmount();
            }
        }

        long passengers = 0;
        long drivers = 0;
        long owners = 0;
        long companies = 0;

        List<UserEntity> allUsers = userRepo.findAll();
        for (UserEntity u : allUsers) {
            if (u.getRoles() != null) {
                for (Role r : u.getRoles()) {
                    if (r.getName() == ERole.ROLE_CLIENT || r.getName() == ERole.ROLE_USER) {
                        passengers++;
                    } else if (r.getName() == ERole.ROLE_DRIVER) {
                        drivers++;
                    } else if (r.getName() == ERole.ROLE_FLEET_OWNER) {
                        owners++;
                    } else if (r.getName() == ERole.ROLE_COMPANY) {
                        companies++;
                    }
                }
            }
        }

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalUsers", totalUsers);
        stats.put("activePassengers", passengers);
        stats.put("activeDrivers", drivers);
        stats.put("activeOwners", owners);
        stats.put("activeCompanies", companies);
        stats.put("registeredVehicles", registeredVehicles);
        stats.put("revenue", revenue);
        stats.put("openReports", 0);

        return ResponseEntity.ok(stats);
    }

    @GetMapping("/dashboard/growth")
    public ResponseEntity<?> getDashboardGrowth(@RequestParam(required = false, defaultValue = "7days") String period) {
        try {
            List<UserEntity> allUsers = userRepo.findAll();
            LocalDateTime now = LocalDateTime.now();
            LocalDateTime startDate;
            int daysToSubtract;

            if ("30days".equalsIgnoreCase(period)) {
                daysToSubtract = 30;
            } else {
                daysToSubtract = 6; // To include today, making it 7 days total
            }
            startDate = now.minusDays(daysToSubtract);

            // Initialize counts for each day
            Map<String, Integer> counts = new LinkedHashMap<>();
            for (int i = daysToSubtract; i >= 0; i--) {
                LocalDateTime day = now.minusDays(i);
                String label = day.getDayOfWeek().getDisplayName(TextStyle.SHORT, Locale.FRENCH);
                if (label != null && label.length() >= 1) {
                    label = label.substring(0, 1).toUpperCase() + label.substring(1); // Capitalize
                }
                if ("30days".equalsIgnoreCase(period)) {
                    label = day.getDayOfMonth() + "/" + day.getMonthValue();
                }
                // Use date string as key to avoid duplicate names in 30 days, or just append index
                counts.put(i + "_" + label, 0); 
            }

            // Count users
            for (UserEntity user : allUsers) {
                LocalDateTime createdAt = user.getCreatedAt();
                if (createdAt != null && !createdAt.isBefore(startDate.toLocalDate().atStartOfDay()) && !createdAt.isAfter(now)) {
                    long daysAgo = java.time.Duration.between(createdAt.toLocalDate().atStartOfDay(), now.toLocalDate().atStartOfDay()).toDays();
                    if (daysAgo >= 0 && daysAgo <= daysToSubtract) {
                        int idx = (int) daysAgo;
                        // Find the key that starts with "idx_"
                        for (String key : counts.keySet()) {
                            if (key.startsWith(idx + "_")) {
                                counts.put(key, counts.get(key) + 1);
                                break;
                            }
                        }
                    }
                }
            }

            List<Map<String, Object>> result = new ArrayList<>();
            for (Map.Entry<String, Integer> entry : counts.entrySet()) {
                Map<String, Object> point = new HashMap<>();
                String label = entry.getKey().substring(entry.getKey().indexOf("_") + 1);
                point.put("label", label);
                point.put("value", entry.getValue());
                result.add(point);
            }

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            e.printStackTrace();
            Map<String, Object> error = new HashMap<>();
            error.put("error", e.getMessage());
            error.put("cause", e.toString());
            return ResponseEntity.internalServerError().body(error);
        }
    }

    @GetMapping("/users")
    public ResponseEntity<?> getAllUsers() {
        return ResponseEntity.ok(userRepo.findAll());
    }

    @PutMapping("/users/{id}/verify")
    public ResponseEntity<?> verifyUser(@PathVariable Long id) {
        UserEntity user = userRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        user.setVerificationStatus("VERIFIED");
        user.setEnabled(true);
        userRepo.save(user);
        return ResponseEntity.ok(user);
    }

    @PutMapping("/users/{id}/suspend")
    public ResponseEntity<?> suspendUser(@PathVariable Long id) {
        UserEntity user = userRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));
        user.setVerificationStatus("SUSPENDED");
        user.setEnabled(false);
        userRepo.save(user);
        return ResponseEntity.ok(user);
    }

    @GetMapping("/vehicles")
    public ResponseEntity<?> getAllVehicles() {
        return ResponseEntity.ok(vehicleRepository.findAll());
    }

    @PutMapping("/vehicles/{id}/approve")
    public ResponseEntity<?> approveVehicle(@PathVariable Long id) {
        Vehicle vehicle = vehicleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Véhicule non trouvé"));
        vehicle.setStatus(VehicleStatus.AVAILABLE);
        vehicle.setAvailable(true);
        vehicleRepository.save(vehicle);
        return ResponseEntity.ok(vehicle);
    }

    @PutMapping("/vehicles/{id}/suspend")
    public ResponseEntity<?> suspendVehicle(@PathVariable Long id) {
        Vehicle vehicle = vehicleRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Véhicule non trouvé"));
        vehicle.setStatus(VehicleStatus.MAINTENANCE);
        vehicle.setAvailable(false);
        vehicleRepository.save(vehicle);
        return ResponseEntity.ok(vehicle);
    }

    @GetMapping("/validations")
    public ResponseEntity<?> getValidations() {
        List<Vehicle> pendingVehicles = new ArrayList<>();
        List<Vehicle> allVehicles = vehicleRepository.findAll();
        for (Vehicle v : allVehicles) {
            if (v.getStatus() == VehicleStatus.MAINTENANCE || !v.getAvailable()) {
                pendingVehicles.add(v);
            }
        }
        return ResponseEntity.ok(pendingVehicles);
    }

    @GetMapping("/payments")
    public ResponseEntity<?> getAllPayments() {
        return ResponseEntity.ok(transactionRepository.findAll());
    }

    @GetMapping("/payments/stats")
    public ResponseEntity<?> getPaymentsStats() {
        List<Transaction> transactions = transactionRepository.findAll();
        
        double totalCollected = 0.0;
        double commissionTotal = 0.0;
        int successfulCount = 0;
        int pendingInvoices = 0;
        int refundCount = 0;
        int failedCount = 0;

        for (Transaction t : transactions) {
            String status = t.getStatus();
            if ("COMPLETED".equalsIgnoreCase(status) || "PAID".equalsIgnoreCase(status)) {
                totalCollected += t.getAmount();
                commissionTotal += t.getAmount() * 0.1; // 10% commission
                successfulCount++;
            } else if ("FAILED".equalsIgnoreCase(status)) {
                failedCount++;
            } else if ("PENDING".equalsIgnoreCase(status)) {
                // Approximate pending invoices with pending transactions
                pendingInvoices++;
            }
            
            // Assume type REFUND is handled if we have type. We just check status here too if there's a refunded status.
            if ("REFUNDED".equalsIgnoreCase(status)) {
                refundCount++;
            }
        }

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalCollected", totalCollected);
        stats.put("successfulCount", successfulCount);
        stats.put("pendingInvoices", pendingInvoices);
        stats.put("refundCount", refundCount);
        stats.put("commissionTotal", commissionTotal);
        stats.put("failedCount", failedCount);

        return ResponseEntity.ok(stats);
    }

    @GetMapping("/revenue/stats")
    public ResponseEntity<?> getRevenueStats() {
        double totalVolume = 0.0;
        double totalCommissions = 0.0;

        List<Transaction> transactions = transactionRepository.findAll();
        for (Transaction t : transactions) {
            if ("COMPLETED".equalsIgnoreCase(t.getStatus())) {
                totalVolume += t.getAmount();
                totalCommissions += t.getAmount() * 0.1; // 10% platform commission
            }
        }

        Map<String, Object> stats = new HashMap<>();
        stats.put("totalRevenue", totalVolume);
        stats.put("commissionRevenue", totalCommissions);
        stats.put("transactionsCount", transactions.size());

        return ResponseEntity.ok(stats);
    }

    @GetMapping("/complaints")
    public ResponseEntity<?> getComplaints() {
        return ResponseEntity.ok(Collections.emptyList());
    }

    @GetMapping("/support")
    public ResponseEntity<?> getSupportTickets() {
        return ResponseEntity.ok(Collections.emptyList());
    }

    @GetMapping("/reports")
    public ResponseEntity<?> getReports() {
        return ResponseEntity.ok(Collections.emptyList());
    }

    @GetMapping("/reviews")
    public ResponseEntity<?> getReviews() {
        return ResponseEntity.ok(reviewRepository.findAll());
    }

    @GetMapping("/notifications")
    public ResponseEntity<?> getNotifications() {
        return ResponseEntity.ok(notificationRepository.findAll());
    }

    @GetMapping("/sidebar-counts")
    public ResponseEntity<?> getSidebarCounts() {
        long pendingPayments = 0;
        List<Transaction> transactions = transactionRepository.findAll();
        for (Transaction t : transactions) {
            if ("PENDING".equalsIgnoreCase(t.getStatus())) {
                pendingPayments++;
            }
        }

        long openSupport = 0;
        long openComplaints = 0;
        long openReports = 0;

        long unreadNotifications = 0;
        List<Notification> notifications = notificationRepository.findAll();
        for (Notification n : notifications) {
            if (n.getIsRead() != null && !n.getIsRead()) {
                unreadNotifications++;
            }
        }

        long pendingValidations = 0;
        List<Vehicle> allVehicles = vehicleRepository.findAll();
        for (Vehicle v : allVehicles) {
            if (v.getStatus() == VehicleStatus.MAINTENANCE || !v.getAvailable()) {
                pendingValidations++;
            }
        }

        Map<String, Long> counts = new HashMap<>();
        counts.put("payments", pendingPayments);
        counts.put("support", openSupport);
        counts.put("complaints", openComplaints);
        counts.put("reports", openReports);
        counts.put("notifications", unreadNotifications);
        counts.put("validations", pendingValidations);

        return ResponseEntity.ok(counts);
    }
}
