package com.pfeproject.GoRide.services;

import com.pfeproject.GoRide.dto.RideRequestResponseDto;
import com.pfeproject.GoRide.entities.RideRequest;
import com.pfeproject.GoRide.entities.UserEntity;
import com.pfeproject.GoRide.repositories.RideRequestRepository;
import com.pfeproject.GoRide.repositories.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class RideRequestService {

    @Autowired
    private RideRequestRepository rideRequestRepository;

    @Autowired
    private UserRepo userRepository;

    public RideRequestResponseDto createRequest(RideRequest request, Long clientId) {
        UserEntity client = userRepository.findById(clientId)
                .orElseThrow(() -> new RuntimeException("Client not found"));
        request.setClient(client);
        request.setStatus("PENDING");
        request.setCreatedAt(LocalDateTime.now());
        request.setUpdatedAt(LocalDateTime.now());
        RideRequest saved = rideRequestRepository.save(request);
        return mapToDto(saved);
    }

    public List<RideRequestResponseDto> getClientRequests(Long clientId) {
        UserEntity client = userRepository.findById(clientId).orElse(null);
        List<RideRequest> requests = rideRequestRepository.findByClientIdOrderByCreatedAtDesc(clientId);
        System.out.println("[DEBUG] getMyRideRequests - User: " + (client != null ? client.getEmail() : clientId) + " - Found: " + requests.size());
        return requests.stream().map(this::mapToDto).collect(Collectors.toList());
    }

    public RideRequestResponseDto getCurrentClientRide(Long clientId) {
        UserEntity client = userRepository.findById(clientId).orElse(null);
        List<RideRequest> currentRides = rideRequestRepository.findCurrentRidesByClientId(clientId);
        RideRequest found = currentRides.isEmpty() ? null : currentRides.get(0);
        System.out.println("[DEBUG] getCurrentRide - User: " + (client != null ? client.getEmail() : clientId) + " - Found ID: " + (found != null ? found.getId() : "None"));
        return found != null ? mapToDto(found) : null;
    }

    public List<RideRequestResponseDto> getPendingRequests() {
        List<RideRequest> pending = rideRequestRepository.findByStatusOrderByCreatedAtDesc("PENDING");
        System.out.println("[DEBUG] getPendingDriverRequests - Found PENDING: " + pending.size());
        return pending.stream().map(this::mapToDto).collect(Collectors.toList());
    }

    @Autowired
    private com.pfeproject.GoRide.services.NotificationService notificationService;

    @Transactional
    public RideRequestResponseDto acceptRequest(Long requestId, Long driverId) {
        RideRequest request = rideRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Ride request not found"));
        
        if (!"PENDING".equals(request.getStatus())) {
            throw new RuntimeException("Request is no longer pending");
        }
 
        UserEntity driver = userRepository.findById(driverId)
                .orElseThrow(() -> new RuntimeException("Driver not found"));
 
        request.setDriver(driver);
        request.setStatus("ACCEPTED");
        request.setAcceptedAt(LocalDateTime.now());
        request.setUpdatedAt(LocalDateTime.now());
        
        RideRequest saved = rideRequestRepository.save(request);

        // Notify client
        if (request.getClient() != null) {
            String driverName = driver.getFirstName() + " " + driver.getLastName();
            String title = "Chauffeur trouvé";
            String message = driverName + " a accepté votre demande de course " + request.getDeparture() + " → " + request.getDestination() + ".";
            notificationService.createNotification(
                request.getClient().getId(),
                title,
                message,
                "SUCCESS",
                "/client/current-ride"
            );
        }

        return mapToDto(saved);
    }

    @Transactional
    public RideRequestResponseDto rejectRequest(Long requestId) {
        RideRequest request = rideRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Ride request not found"));
        request.setStatus("REJECTED");
        request.setUpdatedAt(LocalDateTime.now());
        RideRequest saved = rideRequestRepository.save(request);
        return mapToDto(saved);
    }

    @Transactional
    public RideRequestResponseDto startRequest(Long requestId) {
        RideRequest request = rideRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Ride request not found"));
        request.setStatus("IN_PROGRESS");
        request.setUpdatedAt(LocalDateTime.now());
        RideRequest saved = rideRequestRepository.save(request);
        return mapToDto(saved);
    }

    @Transactional
    public RideRequestResponseDto completeRequest(Long requestId) {
        RideRequest request = rideRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Ride request not found"));
        request.setStatus("COMPLETED");
        request.setUpdatedAt(LocalDateTime.now());
        RideRequest saved = rideRequestRepository.save(request);
        return mapToDto(saved);
    }

    @Transactional
    public RideRequestResponseDto cancelRequest(Long requestId) {
        RideRequest request = rideRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Ride request not found"));
        request.setStatus("CANCELLED");
        request.setUpdatedAt(LocalDateTime.now());
        RideRequest saved = rideRequestRepository.save(request);
        return mapToDto(saved);
    }

    public List<RideRequestResponseDto> getAllRequests() {
        List<RideRequest> all = rideRequestRepository.findAll();
        System.out.println("[DEBUG] getAdminRideServices - Total Found: " + all.size());
        return all.stream().map(this::mapToDto).collect(Collectors.toList());
    }

    private RideRequestResponseDto mapToDto(RideRequest r) {
        RideRequestResponseDto dto = new RideRequestResponseDto();
        dto.setId(r.getId());
        dto.setDeparture(r.getDeparture());
        dto.setDestination(r.getDestination());
        dto.setRideType(r.getRideType());
        dto.setPassengers(r.getPassengers());
        dto.setPaymentMethod(r.getPaymentMethod());
        dto.setEstimatedPrice(r.getEstimatedPrice());
        dto.setComment(r.getComment());
        dto.setStatus(r.getStatus());
        dto.setCreatedAt(r.getCreatedAt());
        dto.setUpdatedAt(r.getUpdatedAt());
        dto.setAcceptedAt(r.getAcceptedAt());

        if (r.getClient() != null) {
            dto.setClientId(r.getClient().getId());
            String firstName = r.getClient().getFirstName();
            String lastName = r.getClient().getLastName();
            String clientName = ((firstName != null ? firstName : "") + " " + (lastName != null ? lastName : "")).trim();
            if (clientName.isEmpty() || "null null".equalsIgnoreCase(clientName) || "null".equalsIgnoreCase(clientName)) {
                clientName = r.getClient().getEmail();
            }
            if (clientName == null || clientName.isEmpty()) {
                clientName = "Client Inconnu";
            }
            dto.setClientName(clientName);
            dto.setClientEmail(r.getClient().getEmail());
            dto.setClientPhone(r.getClient().getPhone());
            dto.setClientPhoto(r.getClient().getPhotoUrl());
        } else {
            dto.setClientName("Client supprimé");
        }

        if (r.getDriver() != null) {
            dto.setDriverId(r.getDriver().getId());
            dto.setDriverName(r.getDriver().getFirstName() + " " + r.getDriver().getLastName());
            dto.setDriverEmail(r.getDriver().getEmail());
            dto.setDriverPhone(r.getDriver().getPhone());
            dto.setDriverPhoto(r.getDriver().getPhotoUrl());
            // vehicleModel could be fetched from a Vehicle relation if it existed in UserEntity or separate profile
        }

        return dto;
    }
}
