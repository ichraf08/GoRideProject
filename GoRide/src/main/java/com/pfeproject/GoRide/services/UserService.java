package com.pfeproject.GoRide.services;

import com.pfeproject.GoRide.entities.Activity;
import com.pfeproject.GoRide.entities.Booking;
import com.pfeproject.GoRide.entities.Transaction;
import com.pfeproject.GoRide.entities.UserDocument;
import com.pfeproject.GoRide.entities.UserEntity;
import com.pfeproject.GoRide.repositories.ActivityRepository;
import com.pfeproject.GoRide.repositories.BookingRepository;
import com.pfeproject.GoRide.repositories.TransactionRepository;
import com.pfeproject.GoRide.repositories.UserDocumentRepository;
import com.pfeproject.GoRide.repositories.UserRepo;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

/**
 * Service métier pour la gestion des utilisateurs.
 */
@Service
public class UserService {

    @Autowired
    private UserRepo userRepo;

    @Autowired
    private TransactionRepository transactionRepository;

    @Autowired
    private ActivityRepository activityRepository;

    @Autowired
    private BookingRepository bookingRepository;

    @Autowired
    private UserDocumentRepository userDocumentRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    public Optional<UserEntity> findById(Long id) {
        return userRepo.findById(id);
    }

    public Optional<UserEntity> findByEmail(String email) {
        return userRepo.findByEmail(email);
    }

    public UserEntity updateProfile(Long id, UserEntity updatedData) {
        UserEntity user = userRepo.findById(id)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé avec l'id : " + id));

        if (updatedData.getFirstName() != null) user.setFirstName(updatedData.getFirstName());
        if (updatedData.getLastName() != null) user.setLastName(updatedData.getLastName());
        if (updatedData.getPhone() != null) user.setPhone(updatedData.getPhone());
        if (updatedData.getAddress() != null) user.setAddress(updatedData.getAddress());
        if (updatedData.getGender() != null) user.setGender(updatedData.getGender());
        if (updatedData.getBirthDate() != null) user.setBirthDate(updatedData.getBirthDate());
        if (updatedData.getPhotoUrl() != null) user.setPhotoUrl(updatedData.getPhotoUrl());
        if (updatedData.getCity() != null) user.setCity(updatedData.getCity());
        if (updatedData.getLanguage() != null) user.setLanguage(updatedData.getLanguage());

        return userRepo.save(user);
    }

    public void deleteUser(Long id) {
        if (!userRepo.existsById(id)) {
            throw new RuntimeException("Utilisateur non trouvé avec l'id : " + id);
        }
        userRepo.deleteById(id);
    }

    public List<Transaction> getUserTransactions(Long userId) {
        return transactionRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public List<Activity> getUserActivities(Long userId) {
        return activityRepository.findByUserIdOrderByCreatedAtDesc(userId);
    }

    public List<Booking> getUserBookings(Long userId) {
        return bookingRepository.findByPassengerId(userId);
    }

    public List<UserDocument> getUserDocuments(Long userId) {
        return userDocumentRepository.findByUserId(userId);
    }

    public void changePassword(Long userId, String currentPassword, String newPassword) {
        UserEntity user = userRepo.findById(userId)
                .orElseThrow(() -> new RuntimeException("Utilisateur non trouvé"));

        if (!passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw new RuntimeException("Le mot de passe actuel est incorrect");
        }

        user.setPassword(passwordEncoder.encode(newPassword));
        user.setLastPasswordUpdate(java.time.LocalDateTime.now());
        userRepo.save(user);
    }
}
