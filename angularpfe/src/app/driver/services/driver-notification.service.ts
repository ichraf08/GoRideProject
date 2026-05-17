import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, BehaviorSubject, map, of } from 'rxjs';
import { environment } from 'src/environments/environment';
import { DriverNotification, NotificationSummary } from '../models/driver.models';

@Injectable({
  providedIn: 'root'
})
export class DriverNotificationService {
  private notificationsSubject = new BehaviorSubject<DriverNotification[]>([]);
  notifications$ = this.notificationsSubject.asObservable();

  constructor(private http: HttpClient) {
    this.refreshNotifications();
  }

  refreshNotifications(): void {
    this.http.get<any[]>(`${environment.apiUrl}/driver/notifications`).subscribe({
      next: (res) => {
        if (res) {
          this.notificationsSubject.next(res);
        }
      },
      error: (err) => {
        console.error('Error fetching notifications', err);
      }
    });
  }

  getNotifications(): Observable<DriverNotification[]> {
    return this.notifications$;
  }

  getSummary(): Observable<NotificationSummary> {
    return this.notifications$.pipe(
      map(notifications => {
        const todayStr = new Date().toISOString().split('T')[0];
        return {
          total: notifications.length,
          unread: notifications.filter(n => !n.read).length,
          important: notifications.filter(n => n.important).length,
          today: notifications.filter(n => n.date && n.date.startsWith(todayStr)).length
        };
      })
    );
  }

  markAsRead(id: string): void {
    const updated = this.notificationsSubject.value.map(n =>
      n.id === id ? { ...n, read: true } : n
    );
    this.notificationsSubject.next(updated);
  }

  markAsUnread(id: string): void {
    const updated = this.notificationsSubject.value.map(n =>
      n.id === id ? { ...n, read: false } : n
    );
    this.notificationsSubject.next(updated);
  }

  markAllAsRead(): void {
    const updated = this.notificationsSubject.value.map(n => ({ ...n, read: true }));
    this.notificationsSubject.next(updated);
  }

  deleteNotification(id: string): void {
    const updated = this.notificationsSubject.value.filter(n => n.id !== id);
    this.notificationsSubject.next(updated);
  }

  deleteReadNotifications(): void {
    const updated = this.notificationsSubject.value.filter(n => !n.read);
    this.notificationsSubject.next(updated);
  }
}
