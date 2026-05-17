import { Component, OnInit, OnDestroy, AfterViewChecked, ElementRef, ViewChild } from '@angular/core';
import { Subscription, Observable } from 'rxjs';
import { ActivatedRoute } from '@angular/router';
import { MessagingService, Conversation, Message } from '../../../services/messaging.service';
import { AuthService } from '../../../auth/auth.service';

@Component({
  selector: 'app-messages',
  templateUrl: './messages.component.html',
  styleUrls: ['./messages.component.css']
})
export class MessagesComponent implements OnInit, OnDestroy, AfterViewChecked {
  @ViewChild('chatBody') private chatBodyContainer!: ElementRef;

  conversations: Conversation[] = [];
  selectedConversation?: Conversation;
  messages: Message[] = [];
  newMessage: string = '';
  currentUser: any;
  searchTerm: string = '';
  selectedFilter: string = 'ALL'; // ALL, RENTAL_CLIENT, DRIVER_RENTAL, SUPPORT, UNREAD
  loadingConversations: boolean = true;
  loadingMessages: boolean = false;
  isSending: boolean = false;
  isOtherTyping: boolean = false;
  errorMessage: string | null = null;
  isUsingMockData: boolean = false;

  private conversationsSub?: Subscription;
  private messageSub?: Subscription;
  private stompSub?: any;
  private typingSub?: any;
  private typingTimer?: any;

  constructor(
    private messagingService: MessagingService,
    private authService: AuthService,
    private route: ActivatedRoute
  ) { }

  ngOnInit(): void {
    this.currentUser = this.authService.getCurrentUser();
    if (!this.currentUser) {
      this.errorMessage = "Vous devez être connecté pour accéder à la messagerie.";
      return;
    }
    this.loadConversations();
    this.messagingService.initWebSocket();

    this.messageSub = this.messagingService.message$.subscribe(msg => {
      if (msg) {
        this.handleGlobalMessage(msg);
      }
    });

    this.route.queryParams.subscribe(params => {
      const convId = params['convId'];
      if (convId) {
        this.waitForConversationsAndSelect(Number(convId));
      }
    });
  }

  onTyping(): void {
    if (this.selectedConversation && this.selectedConversation.id > 0) {
      this.messagingService.sendTypingStatus(this.selectedConversation.id, true);
    }
  }

  private waitForConversationsAndSelect(id: number): void {
    if (this.loadingConversations) {
      setTimeout(() => this.waitForConversationsAndSelect(id), 200);
      return;
    }
    const conv = this.conversations.find(c => c.id === id);
    if (conv) {
      this.selectConversation(conv);
    }
  }

  ngOnDestroy(): void {
    if (this.conversationsSub) {
      this.conversationsSub.unsubscribe();
    }
    if (this.messageSub) {
      this.messageSub.unsubscribe();
    }
    if (this.stompSub) {
      this.stompSub.unsubscribe();
    }
    if (this.typingSub) {
      this.typingSub.unsubscribe();
    }
    if (this.typingTimer) {
      clearTimeout(this.typingTimer);
    }
    this.messagingService.disconnect();
  }

  ngAfterViewChecked(): void {
    this.scrollToBottom();
  }

  loadConversations(): void {
    this.loadingConversations = true;
    this.errorMessage = null;
    this.messagingService.getConversations('FLEET').subscribe({
      next: (data) => {
        console.log('[Messages] API Result:', data);
        this.conversations = data || [];
        this.isUsingMockData = false;
        this.loadingConversations = false;
      },
      error: (err) => {
        console.error('[Messages] Erreur API:', err);
        this.conversations = [];
        this.isUsingMockData = false;
        this.loadingConversations = false;
        this.errorMessage = "Erreur de chargement des conversations depuis le serveur.";
      }
    });
  }

  selectConversation(conv: Conversation): void {
    this.selectedConversation = conv;
    this.errorMessage = null;
    this.messages = []; // Clear current messages
    
    // Gérer les abonnements WebSocket
    if (this.stompSub) {
      this.stompSub.unsubscribe();
    }
    if (this.typingSub) {
      this.typingSub.unsubscribe();
    }

    this.stompSub = this.messagingService.subscribeToConversation(conv.id, (msg: any) => {
      this.handleReceivedMessage(msg);
    });

    this.typingSub = this.messagingService.subscribeToTopic(`/topic/conversations/${conv.id}/typing`, (data: any) => {
      if (data.userId !== this.currentUser.id) {
        this.isOtherTyping = data.isTyping;
        
        if (this.typingTimer) clearTimeout(this.typingTimer);
        if (data.isTyping) {
          this.typingTimer = setTimeout(() => {
            this.isOtherTyping = false;
          }, 3000);
        }
      }
    });
    
    this.loadMessages(conv.id);
    if (conv.unreadCount > 0) {
      this.markAsRead(conv);
    }
  }

  private handleReceivedMessage(msg: Message): void {
    const exists = this.messages.some(m => m.id === msg.id);
    if (!exists) {
      this.messages.push(msg);
      this.scrollToBottom(true);
      
      if (this.selectedConversation && this.selectedConversation.id === msg.conversationId) {
        this.selectedConversation.lastMessage = msg.content;
        this.selectedConversation.lastMessageTimestamp = msg.timestamp;
      }
    }
  }

  private handleGlobalMessage(msg: any): void {
    if (msg.type === 'READ_EVENT') {
      if (this.selectedConversation && this.selectedConversation.id === msg.conversationId) {
        this.messages.forEach(m => m.isRead = true);
      }
      return;
    }
    const conv = this.conversations.find(c => c.id === msg.conversationId);
    if (conv) {
      conv.lastMessage = msg.content;
      conv.lastMessageTimestamp = msg.timestamp;
      if (!this.selectedConversation || this.selectedConversation.id !== conv.id) {
        conv.unreadCount++;
      }
      this.sortConversationsList();
    }
  }

  private sortConversationsList(): void {
    this.conversations.sort((a, b) => {
      const dateA = new Date(a.lastMessageTimestamp).getTime();
      const dateB = new Date(b.lastMessageTimestamp).getTime();
      return dateB - dateA;
    });
  }

  isNewDay(messages: Message[], index: number): boolean {
    if (index === 0) return true;
    const current = new Date(messages[index].timestamp).toDateString();
    const previous = new Date(messages[index - 1].timestamp).toDateString();
    return current !== previous;
  }

  formatDateSeparator(dateStr: string): string {
    const date = new Date(dateStr);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);

    if (date.toDateString() === today.toDateString()) return "Aujourd'hui";
    if (date.toDateString() === yesterday.toDateString()) return "Hier";
    
    return date.toLocaleDateString('fr-FR', { weekday: 'long', day: 'numeric', month: 'long' });
  }

  loadMessages(conversationId: number): void {
    this.loadingMessages = true;
    this.messagingService.getMessages(conversationId).subscribe({
      next: (data) => {
        this.messages = data;
        this.loadingMessages = false;
        this.scrollToBottom(true);
      },
      error: (err) => {
        console.error('Erreur chargement messages', err);
        this.loadingMessages = false;
      }
    });
  }

  sendMessage(): void {
    if (!this.newMessage.trim() || !this.selectedConversation) return;

    const content = this.newMessage;
    this.newMessage = '';

    this.isSending = true;
    this.messagingService.sendMessage(this.selectedConversation.id, content).subscribe({
      next: (msg: Message) => {
        this.messages.push(msg);
        this.isSending = false;
        this.scrollToBottom(true);
        if (this.selectedConversation) {
          this.selectedConversation.lastMessage = content;
          this.selectedConversation.lastMessageTimestamp = msg.timestamp;
          this.sortConversationsList();
        }
      },
      error: (err: any) => {
        this.isSending = false;
        console.error('Erreur envoi message', err);
        alert('Échec de l\'envoi.');
      }
    });
  }

  markAsRead(conv: Conversation): void {
    this.messagingService.markAsRead(conv.id).subscribe({
      next: () => conv.unreadCount = 0,
      error: (err) => console.error('Erreur markAsRead', err)
    });
  }

  setFilter(filter: string): void {
    this.selectedFilter = filter;
  }

  filteredConversations(): Conversation[] {
    let filtered = [...this.conversations];

    // Filter by context/type
    if (this.selectedFilter !== 'ALL') {
      if (this.selectedFilter === 'UNREAD') {
        filtered = filtered.filter(c => c.unreadCount > 0);
      } else {
        filtered = filtered.filter(c => (c as any).context === this.selectedFilter);
      }
    }

    // Filter by search term
    const term = this.searchTerm?.toLowerCase().trim();
    if (term) {
      filtered = filtered.filter(c => 
        c.otherParticipantName.toLowerCase().includes(term) ||
        (c.vehicleName && c.vehicleName.toLowerCase().includes(term))
      );
    }

    return filtered;
  }

  private scrollToBottom(force: boolean = false): void {
    try {
      if (this.chatBodyContainer) {
        this.chatBodyContainer.nativeElement.scrollTop = this.chatBodyContainer.nativeElement.scrollHeight;
      }
    } catch(err) { }
  }

  getInitials(name: string): string {
    if (!name) return '?';
    return name.split(' ').map(n => n[0]).join('').toUpperCase().substring(0, 2);
  }

  formatTime(timestamp: string): string {
    if (!timestamp) return '';
    const date = new Date(timestamp);
    const now = new Date();
    if (date.toDateString() === now.toDateString()) {
      return date.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
    }
    return date.toLocaleDateString([], { day: '2-digit', month: 'short' });
  }

  shouldShowDateSeparator(index: number): boolean {
    if (index === 0) return true;
    const currentMsgDate = new Date(this.messages[index].timestamp).toDateString();
    const prevMsgDate = new Date(this.messages[index - 1].timestamp).toDateString();
    return currentMsgDate !== prevMsgDate;
  }

  getDateLabel(timestamp: string): string {
    const date = new Date(timestamp);
    const today = new Date();
    const yesterday = new Date();
    yesterday.setDate(today.getDate() - 1);
    if (date.toDateString() === today.toDateString()) return 'Aujourd\'hui';
    if (date.toDateString() === yesterday.toDateString()) return 'Hier';
    return date.toLocaleDateString([], { day: '2-digit', month: 'long', year: 'numeric' });
  }
}
