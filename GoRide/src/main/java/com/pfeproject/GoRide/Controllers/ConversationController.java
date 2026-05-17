package com.pfeproject.GoRide.Controllers;

import com.pfeproject.GoRide.dto.FleetConversationDTO;
import com.pfeproject.GoRide.dto.MessageDTO;
import com.pfeproject.GoRide.entities.Conversation;
import com.pfeproject.GoRide.entities.Message;
import com.pfeproject.GoRide.entities.UserEntity;
import com.pfeproject.GoRide.entities.Role;
import com.pfeproject.GoRide.security.UserDetailsImpl;
import com.pfeproject.GoRide.services.MessagingService;
import com.pfeproject.GoRide.repositories.ConversationRepository;
import com.pfeproject.GoRide.repositories.MessageRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.HashMap;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/conversations")
@CrossOrigin(origins = "*", maxAge = 3600)
public class ConversationController {

    @Autowired
    private MessagingService messagingService;

    @Autowired
    private ConversationRepository conversationRepository;

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private org.springframework.messaging.simp.SimpMessagingTemplate messagingTemplate;

    @GetMapping("/me")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<FleetConversationDTO>> getFleetConversations(
            @RequestParam(value = "context", required = false) String context,
            Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long userId = userDetails.getId();

        List<Conversation> conversations = conversationRepository.findAllByUserId(userId);
        if (context != null && !context.isEmpty()) {
            conversations = conversations.stream()
                    .filter(c -> context.equalsIgnoreCase(c.getContext()))
                    .collect(Collectors.toList());
        }

        List<FleetConversationDTO> dtos = conversations.stream().map(c -> {
            UserEntity other = c.getOwner().getId().equals(userId) ? c.getClient() : c.getOwner();
            Message lastMsg = messageRepository.findFirstByConversationIdOrderByTimestampDesc(c.getId());

            String convContext = c.getContext() != null ? c.getContext() : "RENTAL";

            String roleName = "ROLE_CLIENT";
            String roleLabel = "Passager";
            if (other.getRoles() != null && !other.getRoles().isEmpty()) {
                roleName = other.getRoles().stream()
                        .map(Role::getName)
                        .findFirst()
                        .map(Enum::name)
                        .orElse("ROLE_CLIENT");
            }

            if (c.getVehicle() != null && c.getVehicle().getOwner() != null && c.getVehicle().getOwner().getId().equals(other.getId())) {
                roleName = "ROLE_FLEET_OWNER";
                roleLabel = "Propriétaire";
            } else if (c.getOwner().getId().equals(other.getId())) {
                roleName = "ROLE_FLEET_OWNER";
                roleLabel = "Propriétaire";
            } else if (roleName.equals("ROLE_FLEET_OWNER")) {
                roleLabel = "Propriétaire";
            } else if (roleName.equals("ROLE_DRIVER")) {
                roleLabel = "Chauffeur";
            } else if (roleName.equals("ROLE_ADMIN")) {
                roleLabel = "Support";
            } else if (roleName.equals("ROLE_CLIENT")) {
                if ("RENTAL".equalsIgnoreCase(convContext)) {
                    roleLabel = "Locataire";
                } else {
                    roleLabel = "Passager";
                }
            }

            return FleetConversationDTO.builder()
                    .id(c.getId())
                    .context(convContext)
                    .participantId(other.getId())
                    .participantName(other.getFirstName() + " " + other.getLastName())
                    .participantRole(roleName)
                    .participantRoleLabel(roleLabel)
                    .vehicleId(c.getVehicle() != null ? c.getVehicle().getId() : null)
                    .vehicleName(
                            c.getVehicle() != null ? c.getVehicle().getBrand() + " " + c.getVehicle().getModel() : null)
                    .lastMessage(lastMsg != null ? lastMsg.getContent() : "Aucun message")
                    .unreadCount(messageRepository.countUnreadMessages(c.getId(), userId))
                    .updatedAt(lastMsg != null ? lastMsg.getTimestamp() : c.getCreatedAt())
                    .bookingId(c.getBookingId())
                    .build();
        }).collect(Collectors.toList());

        return ResponseEntity.ok(dtos);
    }

    @PostMapping("/start")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<FleetConversationDTO> startConversation(
            @RequestBody Map<String, Object> payload,
            Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        Long clientId = userDetails.getId();

        Long participantId = ((Number) payload.get("participantId")).longValue();
        String context = (String) payload.get("context");
        Long vehicleId = payload.get("vehicleId") != null ? ((Number) payload.get("vehicleId")).longValue() : null;
        Long bookingId = payload.get("bookingId") != null ? ((Number) payload.get("bookingId")).longValue() : null;

        Conversation conv = messagingService.createOrGetConversation(participantId, clientId, vehicleId, bookingId, context);

        UserEntity other = conv.getOwner().getId().equals(clientId) ? conv.getClient() : conv.getOwner();

        String roleName = "ROLE_CLIENT";
        String roleLabel = "Passager";
        if (other.getRoles() != null && !other.getRoles().isEmpty()) {
            roleName = other.getRoles().stream()
                    .map(Role::getName)
                    .findFirst()
                    .map(Enum::name)
                    .orElse("ROLE_CLIENT");
        }

        if (conv.getVehicle() != null && conv.getVehicle().getOwner() != null && conv.getVehicle().getOwner().getId().equals(other.getId())) {
            roleName = "ROLE_FLEET_OWNER";
            roleLabel = "Propriétaire";
        } else if (conv.getOwner().getId().equals(other.getId())) {
            roleName = "ROLE_FLEET_OWNER";
            roleLabel = "Propriétaire";
        } else if (roleName.equals("ROLE_FLEET_OWNER")) {
            roleLabel = "Propriétaire";
        } else if (roleName.equals("ROLE_DRIVER")) {
            roleLabel = "Chauffeur";
        } else if (roleName.equals("ROLE_ADMIN")) {
            roleLabel = "Support";
        } else if (roleName.equals("ROLE_CLIENT")) {
            if ("RENTAL".equalsIgnoreCase(conv.getContext())) {
                roleLabel = "Locataire";
            } else {
                roleLabel = "Passager";
            }
        }

        FleetConversationDTO dto = FleetConversationDTO.builder()
                .id(conv.getId())
                .context(conv.getContext())
                .participantId(other.getId())
                .participantName(other.getFirstName() + " " + other.getLastName())
                .participantRole(roleName)
                .participantRoleLabel(roleLabel)
                .vehicleId(conv.getVehicle() != null ? conv.getVehicle().getId() : null)
                .vehicleName(conv.getVehicle() != null ? conv.getVehicle().getBrand() + " " + conv.getVehicle().getModel() : null)
                .bookingId(conv.getBookingId())
                .build();

        return ResponseEntity.ok(dto);
    }

    @GetMapping("/{id}/messages")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<List<MessageDTO>> getMessages(@PathVariable Long id) {
        return ResponseEntity.ok(messagingService.getConversationMessages(id));
    }

    @PostMapping("/{id}/messages")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<MessageDTO> postMessage(
            @PathVariable Long id,
            @RequestBody Map<String, String> payload,
            Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        String content = payload.get("content");

        Message msg = messagingService.sendMessage(id, userDetails.getId(), content);
        MessageDTO dto = messagingService.convertToMessageDTO(msg);

        messagingTemplate.convertAndSend("/topic/conversations/" + id, dto);

        Conversation conv = msg.getConversation();
        Long otherId = conv.getOwner().getId().equals(userDetails.getId()) ? conv.getClient().getId()
                : conv.getOwner().getId();
        messagingTemplate.convertAndSendToUser(otherId.toString(), "/queue/messages", dto);

        return ResponseEntity.ok(dto);
    }

    @PutMapping("/{id}/read")
    @PreAuthorize("isAuthenticated()")
    public ResponseEntity<Void> putMarkAsRead(@PathVariable Long id, Authentication authentication) {
        UserDetailsImpl userDetails = (UserDetailsImpl) authentication.getPrincipal();
        messagingService.markAsRead(id, userDetails.getId());

        Conversation conv = messagingService.getConversationEntity(id);
        Long otherId = conv.getOwner().getId().equals(userDetails.getId()) ? conv.getClient().getId()
                : conv.getOwner().getId();

        Map<String, Object> readEvent = new HashMap<>();
        readEvent.put("conversationId", id);
        readEvent.put("readerId", userDetails.getId());
        readEvent.put("status", "READ");

        messagingTemplate.convertAndSendToUser(otherId.toString(), "/queue/notifications", readEvent);

        return ResponseEntity.ok().build();
    }
}
