import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, map, of, tap } from 'rxjs';
import { environment } from 'src/environments/environment';
import { Conversation, ChatMessage } from '../models/driver.models';

@Injectable({
  providedIn: 'root'
})
export class DriverConversationService {
  private conversationsSubject = new BehaviorSubject<Conversation[]>([]);
  conversations$ = this.conversationsSubject.asObservable();

  constructor(private http: HttpClient) {
    this.refreshConversations();
  }

  refreshConversations(): void {
    this.http.get<any[]>(`${environment.apiUrl}/driver/conversations`).subscribe({
      next: (res) => {
        if (res) {
          this.conversationsSubject.next(res);
        }
      },
      error: (err) => {
        console.error('Error fetching conversations', err);
      }
    });
  }

  getConversations(): Observable<Conversation[]> {
    return this.conversations$;
  }

  getConversationById(id: string): Observable<Conversation | undefined> {
    return this.conversations$.pipe(
      map(list => list.find(c => c.id === id))
    );
  }

  sendMessage(conversationId: string, content: string): void {
    this.http.post<any>(`${environment.apiUrl}/conversations/${conversationId}/messages`, {
      content: content
    }).subscribe({
      next: () => {
        this.refreshConversations();
      },
      error: (err) => {
        console.error('Error sending message', err);
      }
    });
  }

  markAsRead(conversationId: string): void {
    this.http.put<any>(`${environment.apiUrl}/conversations/${conversationId}/read`, {}).subscribe({
      next: () => {
        this.refreshConversations();
      },
      error: (err) => {
        console.error('Error marking message as read', err);
      }
    });
  }

  getOrCreateConversation(data: any): string {
    this.http.post<any>(`${environment.apiUrl}/conversations/start`, {
      participantId: data.participantId || data.ownerId || 1,
      context: data.type || 'TRIP',
      vehicleId: data.relatedEntityId,
      bookingId: null
    }).subscribe({
      next: () => {
        this.refreshConversations();
      }
    });
    return 'new';
  }
}
