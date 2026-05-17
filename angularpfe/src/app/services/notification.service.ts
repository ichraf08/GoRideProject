import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { BehaviorSubject, Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { AuthService } from '../auth/auth.service';

export interface AppNotification {
  id: number;
  type: string;
  label: string;
  description: string;
  time: string;
  icon: string;
  color: string;
  isRead: boolean;
  targetUrl?: string;
}

@Injectable({
  providedIn: 'root'
})
export class NotificationService {
  private notificationsSubject = new BehaviorSubject<AppNotification[]>([]);
  public notifications$ = this.notificationsSubject.asObservable();
  
  private unreadCountSubject = new BehaviorSubject<number>(0);
  public unreadCount$ = this.unreadCountSubject.asObservable();

  constructor(private http: HttpClient, private authService: AuthService) {
    if (this.authService.isLoggedIn()) {
      this.loadAll();
    }
  }

  public loadAll(): void {
    if (!this.authService.isLoggedIn()) return;

    this.getMyNotifications().subscribe({
      next: (notifs) => {
        const mapped = (notifs || []).map(n => this.mapNotification(n));
        this.notificationsSubject.next(mapped);
      },
      error: (err) => console.error('Error loading notifications:', err)
    });

    this.getUnreadCount().subscribe({
      next: (res) => {
        this.unreadCountSubject.next(res && res.count !== undefined ? res.count : 0);
      },
      error: (err) => console.error('Error loading unread count:', err)
    });
  }

  private mapNotification(backendNotif: any): AppNotification {
    let color = 'blue';
    let icon = 'ion-md-information-circle';
    
    const type = backendNotif.type ? backendNotif.type.toUpperCase() : 'INFO';
    if (type === 'SUCCESS') {
      color = 'green';
      icon = 'ion-md-checkmark-circle';
    } else if (type === 'WARNING') {
      color = 'orange';
      icon = 'ion-md-warning';
    } else if (type === 'DANGER') {
      color = 'red';
      icon = 'ion-md-close-circle';
    } else if (type === 'INFO') {
      color = 'blue';
      icon = 'ion-md-information-circle';
    } else {
      color = 'blue';
      icon = 'ion-md-notifications';
    }

    return {
      id: backendNotif.id,
      type: backendNotif.type || 'info',
      label: backendNotif.title || '',
      description: backendNotif.message || '',
      time: backendNotif.createdAt || new Date().toISOString(),
      icon: icon,
      color: color,
      isRead: backendNotif.isRead || false,
      targetUrl: backendNotif.targetUrl
    };
  }

  getMyNotifications(): Observable<any[]> {
    return this.http.get<any[]>(`${environment.apiUrl}/notifications/me`);
  }

  getUnreadCount(): Observable<{ count: number }> {
    return this.http.get<{ count: number }>(`${environment.apiUrl}/notifications/me/unread-count`);
  }

  markAsRead(id: number): void {
    this.http.put(`${environment.apiUrl}/notifications/${id}/read`, {}).subscribe({
      next: () => {
        this.loadAll();
      },
      error: (err) => console.error('Error marking notification as read:', err)
    });
  }

  markAllAsRead(): void {
    this.http.put(`${environment.apiUrl}/notifications/read-all`, {}).subscribe({
      next: () => {
        this.loadAll();
      },
      error: (err) => console.error('Error marking all notifications as read:', err)
    });
  }

  deleteNotification(id: number): void {
    this.http.delete(`${environment.apiUrl}/notifications/${id}`).subscribe({
      next: () => {
        this.loadAll();
      },
      error: (err) => console.error('Error deleting notification:', err)
    });
  }
}
