package com.pfeproject.GoRide.services;

import com.pfeproject.GoRide.dto.ReviewDTO;
import com.pfeproject.GoRide.entities.RentalContract;
import com.pfeproject.GoRide.entities.RentalStatus;
import com.pfeproject.GoRide.entities.Review;
import com.pfeproject.GoRide.entities.UserEntity;
import com.pfeproject.GoRide.repositories.RentalContractRepository;
import com.pfeproject.GoRide.repositories.ReviewRepository;
import com.pfeproject.GoRide.repositories.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.pfeproject.GoRide.entities.Vehicle;
import com.pfeproject.GoRide.repositories.VehicleRepository;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class ReviewService {

    @Autowired
    private ReviewRepository reviewRepository;

    @Autowired
    private RentalContractRepository reservationRepository;

    @Autowired
    private UserRepo userRepository;

    @Autowired
    private VehicleRepository vehicleRepository;

    @jakarta.annotation.PostConstruct
    public void seedCompletedReservation() {
        // Seed for user 5 if not exists a completed reservation
        if (userRepository.existsById(5L)) {
            List<RentalContract> userReservations = reservationRepository.findByRenterId(5L);
            boolean hasCompleted = userReservations.stream()
                    .anyMatch(r -> r.getStatus() == RentalStatus.COMPLETED);

            if (!hasCompleted) {
                // Find any vehicle not owned by user 5
                UserEntity renter = userRepository.findById(5L).get();
                Optional<Vehicle> vehicleOpt = vehicleRepository.findAll().stream()
                        .filter(v -> !v.getOwner().getId().equals(5L))
                        .findFirst();

                if (vehicleOpt.isPresent()) {
                    Vehicle vehicle = vehicleOpt.get();
                    RentalContract completed = RentalContract.builder()
                            .renter(renter)
                            .vehicle(vehicle)
                            .owner(vehicle.getOwner())
                            .startDate(java.time.LocalDate.now().minusDays(5))
                            .endDate(java.time.LocalDate.now().minusDays(2))
                            .status(RentalStatus.COMPLETED)
                            .finalPrice(350.0)
                            .totalPrice(350.0)
                            .paymentStatus("PAID")
                            .createdAt(LocalDateTime.now().minusDays(6))
                            .build();
                    reservationRepository.save(completed);
                }
            }
        }
    }

    public ReviewDTO getReviewByReservation(Long reservationId) {
        return reviewRepository.findByReservationId(reservationId)
                .map(this::mapToDTO)
                .orElse(null);
    }

    @Transactional
    public ReviewDTO createReview(ReviewDTO dto, Long currentUserId) {
        RentalContract reservation = reservationRepository.findById(dto.getReservationId())
                .orElseThrow(() -> new RuntimeException("Réservation non trouvée"));

        // Vérifications
        if (!reservation.getRenter().getId().equals(currentUserId)) {
            throw new RuntimeException("Vous n'êtes pas autorisé à laisser un avis pour cette réservation");
        }

        if (reservation.getStatus() != RentalStatus.COMPLETED) {
            throw new RuntimeException("Vous ne pouvez laisser un avis que pour une réservation terminée");
        }

        if (reviewRepository.findByReservationId(dto.getReservationId()).isPresent()) {
            throw new RuntimeException("Un avis existe déjà pour cette réservation");
        }

        Review review = Review.builder()
                .reservation(reservation)
                .client(reservation.getRenter())
                .vehicle(reservation.getVehicle())
                .owner(reservation.getOwner())
                .vehicleRating(dto.getVehicleRating())
                .ownerRating(dto.getOwnerRating())
                .comment(dto.getComment())
                .createdAt(LocalDateTime.now())
                .build();

        review = reviewRepository.save(review);
        return mapToDTO(review);
    }

    @Transactional
    public ReviewDTO updateReview(Long reviewId, ReviewDTO dto, Long currentUserId) {
        Review review = reviewRepository.findById(reviewId)
                .orElseThrow(() -> new RuntimeException("Avis non trouvé"));

        if (!review.getClient().getId().equals(currentUserId)) {
            throw new RuntimeException("Vous n'êtes pas autorisé à modifier cet avis");
        }

        review.setVehicleRating(dto.getVehicleRating());
        review.setOwnerRating(dto.getOwnerRating());
        review.setComment(dto.getComment());
        review.setUpdatedAt(LocalDateTime.now());

        review = reviewRepository.save(review);
        return mapToDTO(review);
    }

    public List<ReviewDTO> getSentReviews(Long clientId) {
        return reviewRepository.findByClientId(clientId).stream()
                .map(this::mapToDTO)
                .collect(java.util.stream.Collectors.toList());
    }

    public List<ReviewDTO> getPendingReviews(Long clientId) {
        List<RentalContract> contracts = reservationRepository.findByRenterId(clientId);
        return contracts.stream()
                .filter(c -> c.getStatus() == RentalStatus.COMPLETED)
                .filter(c -> !reviewRepository.findByReservationId(c.getId()).isPresent())
                .map(c -> ReviewDTO.builder()
                        .reservationId(c.getId())
                        .clientId(c.getRenter().getId())
                        .clientName(c.getRenter().getFirstName() + " " + c.getRenter().getLastName())
                        .vehicleId(c.getVehicle().getId())
                        .vehicleName(c.getVehicle().getBrand() + " " + c.getVehicle().getModel())
                        .ownerId(c.getOwner().getId())
                        .ownerName(c.getOwner().getFirstName() + " " + c.getOwner().getLastName())
                        .build())
                .collect(java.util.stream.Collectors.toList());
    }

    public List<ReviewDTO> getOwnerReviews(Long ownerId) {
        return reviewRepository.findByOwnerId(ownerId).stream()
                .map(this::mapToDTO)
                .collect(java.util.stream.Collectors.toList());
    }

    private ReviewDTO mapToDTO(Review r) {
        return ReviewDTO.builder()
                .id(r.getId())
                .reservationId(r.getReservation().getId())
                .clientId(r.getClient().getId())
                .clientName(r.getClient().getFirstName() + " " + r.getClient().getLastName())
                .vehicleId(r.getVehicle().getId())
                .vehicleName(r.getVehicle().getBrand() + " " + r.getVehicle().getModel())
                .ownerId(r.getOwner().getId())
                .ownerName(r.getOwner().getFirstName() + " " + r.getOwner().getLastName())
                .vehicleRating(r.getVehicleRating())
                .ownerRating(r.getOwnerRating())
                .comment(r.getComment())
                .createdAt(r.getCreatedAt())
                .updatedAt(r.getUpdatedAt())
                .build();
    }
}
