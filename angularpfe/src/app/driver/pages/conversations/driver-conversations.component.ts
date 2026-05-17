import { Component, OnInit, OnDestroy, ViewChild, ElementRef, AfterViewChecked } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { DriverConversationService } from '../../services/driver-conversation.service';
import { Conversation, ChatMessage, ConversationType } from '../../models/driver.models';
import { Subscription } from 'rxjs';

@Component({
  selector: 'app-driver-conversations',
  templateUrl: './driver-conversations.component.html',
  styleUrls: ['./driver-conversations.component.css']
})
export class DriverConversationsComponent implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('scrollContainer') private scrollContainer!: ElementRef;

  conversations: Conversation[] = [];
  filteredConversations: Conversation[] = [];
  selectedConversation: Conversation | null = null;
  
  searchTerm: string = '';
  activeFilter: string = 'ALL';
  newMessageContent: string = '';
  
  private sub: Subscription = new Subscription();

  constructor(
    private conversationService: DriverConversationService,
    private route: ActivatedRoute,
    private router: Router
  ) {}

  ngOnInit(): void {
    this.sub.add(
      this.conversationService.conversations$.subscribe(convs => {
        this.conversations = convs;
        this.applyFilters();
        
        if (this.selectedConversation) {
          this.selectedConversation = convs.find(c => c.id === this.selectedConversation!.id) || null;
        }
      })
    );

    // Handle URL parameters
    this.route.queryParams.subscribe(params => {
      let targetId = '';
      if (params['requestId']) {
        targetId = this.conversationService.getOrCreateConversation({
          participantName: 'Nouveau Passager', participantRole: 'Passager',
          type: 'PASSENGER', relatedEntityId: params['requestId'], relatedEntityType: 'REQUEST'
        });
      } else if (params['tripId']) {
        targetId = this.conversationService.getOrCreateConversation({
          participantName: 'Passager Trajet', participantRole: 'Passager',
          type: 'PASSENGER', relatedEntityId: params['tripId'], relatedEntityType: 'TRIP'
        });
      } else if (params['vehicleId']) {
        targetId = this.conversationService.getOrCreateConversation({
          participantName: 'Propriétaire Véhicule', participantRole: 'Propriétaire',
          type: 'OWNER', relatedEntityId: params['vehicleId'], relatedEntityType: 'VEHICLE'
        });
      } else if (params['companyOfferId']) {
        targetId = this.conversationService.getOrCreateConversation({
          participantName: 'Recruteur Entreprise', participantRole: 'Entreprise',
          type: 'COMPANY', relatedEntityId: params['companyOfferId'], relatedEntityType: 'OFFER'
        });
      }

      if (targetId) {
        const target = this.conversations.find(c => c.id === targetId);
        if (target) this.selectConversation(target);
      }
    });
  }

  ngOnDestroy(): void {
    this.sub.unsubscribe();
  }

  ngAfterViewChecked() {
    this.scrollToBottom();
  }

  applyFilters(): void {
    let result = [...this.conversations];

    if (this.searchTerm) {
      const term = this.searchTerm.toLowerCase();
      result = result.filter(c => 
        c.participantName.toLowerCase().includes(term) || 
        c.lastMessage.toLowerCase().includes(term) ||
        c.participantRole.toLowerCase().includes(term) ||
        (c.relatedTitle && c.relatedTitle.toLowerCase().includes(term)) ||
        c.type.toLowerCase().includes(term)
      );
    }

    if (this.activeFilter !== 'ALL') {
      if (this.activeFilter === 'UNREAD') {
        result = result.filter(c => c.unreadCount > 0);
      } else {
        result = result.filter(c => c.type === this.activeFilter);
      }
    }

    this.filteredConversations = result;

    // Auto-select first if none selected and filtered has items
    if (!this.selectedConversation && this.filteredConversations.length > 0) {
      // We don't auto-select on every filter change to avoid jumping, 
      // but maybe it's better for UX if requested.
    }
  }

  selectConversation(conv: Conversation): void {
    this.selectedConversation = conv;
    this.conversationService.markAsRead(conv.id);
  }

  sendMessage(): void {
    if (!this.newMessageContent.trim() || !this.selectedConversation) return;
    
    this.conversationService.sendMessage(this.selectedConversation.id, this.newMessageContent.trim());
    this.newMessageContent = '';
  }

  handleAction(conv: Conversation): void {
    switch (conv.type) {
      case 'PASSENGER':
        if (conv.relatedEntityType === 'TRIP') this.router.navigate(['/driver/trips']);
        else this.router.navigate(['/driver/requests']);
        break;
      case 'OWNER':
        this.router.navigate(['/driver/my-vehicle']);
        break;
      case 'COMPANY':
        this.router.navigate(['/driver/company-offers']);
        break;
      case 'SUPPORT':
        alert('Ticket support actif. Un agent vous répondra sous peu.');
        break;
    }
  }

  private scrollToBottom(): void {
    try {
      this.scrollContainer.nativeElement.scrollTop = this.scrollContainer.nativeElement.scrollHeight;
    } catch (err) {}
  }

  getTypeLabel(type: string): string {
    const labels: any = {
      'PASSENGER': 'Passager',
      'OWNER': 'Propriétaire',
      'SUPPORT': 'Support',
      'COMPANY': 'Entreprise'
    };
    return labels[type] || type;
  }

  getInitials(name: string): string {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  }
}
