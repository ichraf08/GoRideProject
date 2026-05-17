package com.pfeproject.GoRide.Controllers;

import com.pfeproject.GoRide.entities.*;
import com.pfeproject.GoRide.repositories.*;
import com.pfeproject.GoRide.security.UserDetailsImpl;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/company")
@PreAuthorize("hasRole('COMPANY')")
public class CompanyController {

    @Autowired
    private CompanyServiceRequestRepository companyServiceRequestRepository;

    @Autowired
    private CompanySettingsRepository companySettingsRepository;

    @Autowired
    private UserRepo userRepo;

    @Autowired
    private VehicleRepository vehicleRepository;

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private ConversationRepository conversationRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private UserDocumentRepository userDocumentRepository;

    @GetMapping("/dashboard")
    public ResponseEntity<?> getDashboard(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();

        List<CompanyServiceRequest> requests = companyServiceRequestRepository.findByCompanyIdOrderByCreatedAtDesc(companyId);

        long pendingRequests = requests.stream()
                .filter(r -> r.getStatus() != null && r.getStatus().contains("PENDING"))
                .count();

        long acceptedServices = requests.stream()
                .filter(r -> r.getStatus() != null && r.getStatus().contains("ACCEPTED"))
                .count();

        long activeMissions = requests.stream()
                .filter(r -> "IN_PROGRESS".equalsIgnoreCase(r.getStatus()))
                .count();

        long reservedVehicles = requests.stream()
                .filter(r -> ("CONFIRMED".equalsIgnoreCase(r.getStatus()) || "IN_PROGRESS".equalsIgnoreCase(r.getStatus()))
                        && "VEHICLE_RENTAL".equalsIgnoreCase(r.getType()))
                .count();

        long reservedDrivers = requests.stream()
                .filter(r -> ("CONFIRMED".equalsIgnoreCase(r.getStatus()) || "IN_PROGRESS".equalsIgnoreCase(r.getStatus()))
                        && "DRIVER_WITH_CAR".equalsIgnoreCase(r.getType()))
                .count();

        // All company transactions/payments
        List<Transaction> transactions = transactionRepository.findAll().stream()
                .filter(t -> t.getUser() != null && t.getUser().getId().equals(companyId))
                .collect(Collectors.toList());

        long unpaidInvoices = transactions.stream()
                .filter(t -> "PENDING".equalsIgnoreCase(t.getStatus()))
                .count();

        List<Notification> notifications = notificationRepository.findAll().stream()
                .filter(n -> n.getUser() != null && n.getUser().getId().equals(companyId))
                .collect(Collectors.toList());

        Map<String, Object> response = new HashMap<>();
        response.put("pendingRequests", pendingRequests);
        response.put("acceptedServices", acceptedServices);
        response.put("activeMissions", activeMissions);
        response.put("reservedVehicles", reservedVehicles);
        response.put("reservedDrivers", reservedDrivers);
        response.put("unpaidInvoices", unpaidInvoices);
        response.put("recentRequests", requests.stream().limit(5).collect(Collectors.toList()));
        response.put("activeMissionsList", requests.stream().filter(r -> "IN_PROGRESS".equalsIgnoreCase(r.getStatus())).limit(5).collect(Collectors.toList()));
        response.put("confirmedReservations", requests.stream().filter(r -> "CONFIRMED".equalsIgnoreCase(r.getStatus())).limit(5).collect(Collectors.toList()));
        response.put("recentPayments", transactions.stream().limit(5).collect(Collectors.toList()));
        response.put("pendingReviews", new ArrayList<>());
        response.put("notifications", notifications.stream().limit(5).collect(Collectors.toList()));

        return ResponseEntity.ok(response);
    }

    @GetMapping("/requests")
    public ResponseEntity<?> getRequests(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();
        List<CompanyServiceRequest> list = companyServiceRequestRepository.findByCompanyIdOrderByCreatedAtDesc(companyId);
        return ResponseEntity.ok(list);
    }

    @PostMapping("/service-requests")
    public ResponseEntity<?> createRequest(@RequestBody CompanyServiceRequest request, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();

        request.setCompanyId(companyId);
        request.setCompanyName(userDetails.getFirstName() + " " + userDetails.getLastName());
        request.setCreatedAt(LocalDateTime.now());
        if (request.getStatus() == null) {
            if ("VEHICLE_RENTAL".equalsIgnoreCase(request.getType())) {
                request.setStatus("PENDING_OWNER");
            } else if ("DRIVER_WITH_CAR".equalsIgnoreCase(request.getType())) {
                request.setStatus("PENDING_DRIVER");
            } else {
                request.setStatus("PENDING");
            }
        }

        CompanyServiceRequest saved = companyServiceRequestRepository.save(request);
        return ResponseEntity.ok(saved);
    }

    @PutMapping("/service-requests/{id}/cancel")
    public ResponseEntity<?> cancelRequest(@PathVariable Long id, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();

        Optional<CompanyServiceRequest> opt = companyServiceRequestRepository.findById(id);
        if (opt.isPresent()) {
            CompanyServiceRequest req = opt.get();
            if (req.getCompanyId().equals(companyId)) {
                req.setStatus("CANCELLED");
                companyServiceRequestRepository.save(req);
                return ResponseEntity.ok(req);
            }
        }
        return ResponseEntity.badRequest().body("Request not found or not owned by company");
    }

    @PutMapping("/service-requests/{id}/confirm")
    public ResponseEntity<?> confirmReservation(@PathVariable Long id, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();

        Optional<CompanyServiceRequest> opt = companyServiceRequestRepository.findById(id);
        if (opt.isPresent()) {
            CompanyServiceRequest req = opt.get();
            if (req.getCompanyId().equals(companyId)) {
                req.setStatus("CONFIRMED");
                companyServiceRequestRepository.save(req);
                return ResponseEntity.ok(req);
            }
        }
        return ResponseEntity.badRequest().body("Request not found or not owned by company");
    }

    @GetMapping("/history")
    public ResponseEntity<?> getHistory(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();

        List<CompanyServiceRequest> requests = companyServiceRequestRepository.findByCompanyIdOrderByCreatedAtDesc(companyId);
        List<CompanyServiceRequest> history = requests.stream()
                .filter(r -> "COMPLETED".equalsIgnoreCase(r.getStatus()) 
                        || "CANCELLED".equalsIgnoreCase(r.getStatus()) 
                        || "REJECTED".equalsIgnoreCase(r.getStatus()))
                .collect(Collectors.toList());

        return ResponseEntity.ok(history);
    }

    @GetMapping("/reviews")
    public ResponseEntity<?> getReviews(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();

        // Get reviews created by this company (acting as client)
        List<Review> dbReviews = reviewRepository.findAll().stream()
                .filter(r -> r.getClient() != null && r.getClient().getId().equals(companyId))
                .collect(Collectors.toList());

        double totalRating = 0;
        for (Review r : dbReviews) {
            totalRating += r.getVehicleRating() != null ? r.getVehicleRating() : 5.0;
        }
        double averageRating = dbReviews.size() > 0 ? (totalRating / dbReviews.size()) : 0.0;

        Map<String, Object> stats = new HashMap<>();
        stats.put("pending", 0);
        stats.put("sent", dbReviews.size());
        stats.put("averageGiven", averageRating);

        Map<String, Object> response = new HashMap<>();
        response.put("pendingReviews", new ArrayList<>());
        response.put("sentReviews", dbReviews);
        response.put("stats", stats);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/conversations")
    public ResponseEntity<?> getConversations(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();

        List<Conversation> list = conversationRepository.findAllByUserId(companyId);
        return ResponseEntity.ok(list);
    }

    @GetMapping("/notifications")
    public ResponseEntity<?> getNotifications(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();

        List<Notification> list = notificationRepository.findAll().stream()
                .filter(n -> n.getUser() != null && n.getUser().getId().equals(companyId))
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                .collect(Collectors.toList());

        return ResponseEntity.ok(list);
    }

    @GetMapping("/notifications/recent")
    public ResponseEntity<?> getRecentNotifications(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();

        List<Notification> list = notificationRepository.findAll().stream()
                .filter(n -> n.getUser() != null && n.getUser().getId().equals(companyId))
                .sorted((a, b) -> b.getCreatedAt().compareTo(a.getCreatedAt()))
                .limit(5)
                .collect(Collectors.toList());

        return ResponseEntity.ok(list);
    }

    @GetMapping("/payments")
    public ResponseEntity<?> getPayments(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();

        List<Transaction> transactions = transactionRepository.findAll().stream()
                .filter(t -> t.getUser() != null && t.getUser().getId().equals(companyId))
                .collect(Collectors.toList());

        double totalSpent = transactions.stream()
                .filter(t -> "COMPLETED".equalsIgnoreCase(t.getStatus()) || "PAID".equalsIgnoreCase(t.getStatus()))
                .mapToDouble(t -> t.getAmount() != null ? t.getAmount() : 0.0)
                .sum();

        long pendingInvoices = transactions.stream()
                .filter(t -> "PENDING".equalsIgnoreCase(t.getStatus()))
                .count();

        long paidInvoices = transactions.stream()
                .filter(t -> "COMPLETED".equalsIgnoreCase(t.getStatus()) || "PAID".equalsIgnoreCase(t.getStatus()))
                .count();

        Map<String, Object> summary = new HashMap<>();
        summary.put("totalSpent", totalSpent);
        summary.put("pendingInvoices", pendingInvoices);
        summary.put("paidInvoices", paidInvoices);
        summary.put("refunds", 0);

        Map<String, Object> response = new HashMap<>();
        response.put("summary", summary);
        response.put("transactions", transactions);
        response.put("invoices", transactions);
        response.put("refunds", new ArrayList<>());
        response.put("paymentMethods", new ArrayList<>());

        return ResponseEntity.ok(response);
    }

    @GetMapping("/profile")
    public ResponseEntity<?> getProfile(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();

        Optional<UserEntity> opt = userRepo.findById(companyId);
        if (opt.isPresent()) {
            return ResponseEntity.ok(opt.get());
        }
        return ResponseEntity.notFound().build();
    }

    @GetMapping("/documents")
    public ResponseEntity<?> getDocuments(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();

        List<UserDocument> list = userDocumentRepository.findByUserId(companyId);
        return ResponseEntity.ok(list);
    }

    @GetMapping("/settings")
    public ResponseEntity<?> getSettings(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();

        Optional<CompanySettings> opt = companySettingsRepository.findByCompanyId(companyId);
        if (opt.isPresent()) {
            return ResponseEntity.ok(opt.get().getSettingsJson());
        }
        
        // Return blank default settings object
        return ResponseEntity.ok("{}");
    }

    @PutMapping("/settings")
    public ResponseEntity<?> updateSettings(@RequestBody String settingsJson, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();

        CompanySettings settings = companySettingsRepository.findByCompanyId(companyId)
                .orElse(new CompanySettings());
        
        settings.setCompanyId(companyId);
        settings.setSettingsJson(settingsJson);
        companySettingsRepository.save(settings);

        return ResponseEntity.ok(settingsJson);
    }

    @GetMapping("/sidebar-counts")
    public ResponseEntity<?> getSidebarCounts(Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long companyId = userDetails.getId();

        List<CompanyServiceRequest> requests = companyServiceRequestRepository.findByCompanyIdOrderByCreatedAtDesc(companyId);

        long pendingRequests = requests.stream()
                .filter(r -> r.getStatus() != null && r.getStatus().contains("PENDING"))
                .count();

        long unreadNotifications = notificationRepository.countByUserIdAndIsReadFalse(companyId);

        List<Conversation> conversations = conversationRepository.findAllByUserId(companyId);
        long unreadConversations = 0;
        for (Conversation c : conversations) {
            unreadConversations += messageRepository.countUnreadMessages(c.getId(), companyId);
        }

        long unpaidInvoices = transactionRepository.findAll().stream()
                .filter(t -> t.getUser() != null && t.getUser().getId().equals(companyId) && "PENDING".equalsIgnoreCase(t.getStatus()))
                .count();

        Map<String, Object> response = new HashMap<>();
        response.put("pendingRequests", pendingRequests);
        response.put("pendingReviews", 0);
        response.put("unreadConversations", unreadConversations);
        response.put("unreadNotifications", unreadNotifications);
        response.put("unpaidInvoices", unpaidInvoices);

        return ResponseEntity.ok(response);
    }

    @GetMapping("/available-vehicles")
    public ResponseEntity<?> getAvailableVehicles(Authentication authentication) {
        List<Vehicle> list = vehicleRepository.findByAvailableTrue();
        return ResponseEntity.ok(list);
    }

    @GetMapping("/available-drivers")
    public ResponseEntity<?> getAvailableDrivers(Authentication authentication) {
        // Find users with driver role
        List<UserEntity> drivers = userRepo.findAll().stream()
                .filter(u -> u.getRoles().stream().anyMatch(r -> r.getName() == ERole.ROLE_DRIVER))
                .collect(Collectors.toList());
        return ResponseEntity.ok(drivers);
    }
}
