import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router, ActivatedRoute } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CompanyService } from '../../../services/company.service';

@Component({
  selector: 'app-company-conversations',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './conversations.component.html',
  styleUrls: ['./conversations.component.css']
})
export class CompanyConversationsComponent implements OnInit, OnDestroy {
  conversations: any[] = [];
  filteredConversations: any[] = [];
  selectedConversation: any = null;
  
  searchTerm = '';
  typeFilter = 'ALL';
  newMessage = '';
  
  showCallModal = false;
  showInfoModal = false;

  private refreshInterval: any;

  constructor(
    private router: Router,
    private route: ActivatedRoute,
    private companyService: CompanyService
  ) {}

  ngOnInit(): void {
    this.loadConversations();
    this.handleQueryParams();
    this.refreshInterval = setInterval(() => this.loadConversations(), 8000);
  }

  ngOnDestroy(): void {
    if (this.refreshInterval) clearInterval(this.refreshInterval);
  }

  loadConversations(): void {
    this.companyService.getConversations().subscribe({
      next: (convs) => {
        this.conversations = (convs || []).map((c: any) => ({
          id: c.id,
          type: c.type || 'SUPPORT',
          participantId: c.participantId || 'SUPPORT',
          participantName: c.participantName || c.title || 'Partenaire',
          participantRole: c.participantRole || 'Partenaire',
          lastMessage: c.lastMessage || 'Aucun message',
          lastMessageAt: c.lastMessageAt || c.updatedAt,
          unreadCount: c.unreadCount || 0,
          status: 'online',
          messages: c.messages || []
        }));
        this.applyFilters();
      },
      error: (err) => {
        console.error('Erreur de chargement des conversations', err);
      }
    });
  }

  handleQueryParams(): void {
    this.route.queryParams.subscribe(params => {
      const { ownerId, driverId, type, requestId } = params;
      if (ownerId || driverId || type === 'support' || requestId) {
        let target = null;
        if (ownerId) target = this.conversations.find(c => c.participantId === ownerId);
        if (driverId && !target) target = this.conversations.find(c => c.participantId === driverId);
        if (type === 'support' && !target) target = this.conversations.find(c => c.type === 'SUPPORT');
        if (requestId && !target) target = this.conversations.find(c => c.requestId === requestId);

        if (target) this.selectConversation(target);
      }
    });
  }

  applyFilters(): void {
    let filtered = [...this.conversations];

    if (this.typeFilter !== 'ALL') {
      if (this.typeFilter === 'UNREAD') {
        filtered = filtered.filter(c => c.unreadCount > 0);
      } else {
        filtered = filtered.filter(c => c.type === this.typeFilter);
      }
    }

    const q = this.searchTerm.toLowerCase().trim();
    if (q) {
      filtered = filtered.filter(c => 
        c.participantName.toLowerCase().includes(q) ||
        (c.serviceType || '').toLowerCase().includes(q) ||
        (c.vehicleName || '').toLowerCase().includes(q) ||
        (c.lastMessage || '').toLowerCase().includes(q)
      );
    }

    this.filteredConversations = filtered;
  }

  selectConversation(conv: any): void {
    this.selectedConversation = conv;
    conv.unreadCount = 0;
  }

  sendMessage(): void {
    const text = this.newMessage.trim();
    if (!text || !this.selectedConversation) return;

    this.newMessage = '';
  }

  getInitials(name: string): string {
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  }

  openCall(): void { this.showCallModal = true; }
  openInfo(): void { this.showInfoModal = true; }
  closeModals(): void { this.showCallModal = false; this.showInfoModal = false; }

  getPhoneNumber(): string {
    if (this.selectedConversation?.type === 'OWNER') return '+216 71 000 111';
    if (this.selectedConversation?.type === 'DRIVER') return '+216 55 123 456';
    return '+216 70 000 000';
  }
}
