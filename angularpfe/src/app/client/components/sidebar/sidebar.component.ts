import { Component, OnInit, OnDestroy } from '@angular/core';
import { AuthService } from '../../../auth/auth.service';
import { RoleService, SidebarSection } from '../../../auth/role.service';
import { NotificationService } from '../../../services/notification.service';
import { Subscription } from 'rxjs';
import { HttpClient } from '@angular/common/http';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements OnInit, OnDestroy {
  activeRole: string | null = null;
  menuSections: SidebarSection[] = [];
  activeRoleLabel: string = '';
  private subs = new Subscription();

  constructor(
    private authService: AuthService,
    private roleService: RoleService,
    private notificationService: NotificationService,
    private http: HttpClient
  ) { }

  ngOnInit(): void {
    this.subs.add(
      this.roleService.activeRole$.subscribe(role => {
        this.activeRole = role;
        if (role) {
          this.updateMenu(role);
          this.loadSidebarCounts();
        }
      })
    );

    // Écouter les notifications pour mettre à jour les badges dynamiquement
    this.subs.add(
      this.notificationService.unreadCount$.subscribe(count => {
        this.updateBadges(count);
      })
    );

    // Charger les badges toutes les 10 secondes
    const intervalId = setInterval(() => {
      this.loadSidebarCounts();
    }, 10000);
    this.subs.add(new Subscription(() => clearInterval(intervalId)));
  }

  ngOnDestroy(): void {
    this.subs.unsubscribe();
  }

  updateMenu(role: string): void {
    this.menuSections = this.roleService.getSidebarMenu(role);
    this.activeRoleLabel = this.roleService.getRoleDefinition(role)?.label || '';
  }

  private updateBadges(notifCount: number): void {
    this.menuSections.forEach(section => {
      section.items.forEach(item => {
        if (item.label === 'Notifications') {
          item.badge = notifCount > 0 ? notifCount.toString() : undefined;
          item.badgeClass = 'badge-danger';
        }
      });
    });
  }

  logout(): void {
    if (confirm('Voulez-vous vraiment vous déconnecter ?')) {
      this.authService.logout();
    }
  }

  loadSidebarCounts(): void {
    if (!this.activeRole) return;
    const mode = this.activeRole === 'ROLE_CLIENT' ? 'TENANT' : 'PASSENGER';
    this.http.get<any>(`http://localhost:8081/api/client/sidebar-counts?mode=${mode}`).subscribe({
      next: (counts) => {
        if (!counts) return;
        this.menuSections.forEach(section => {
          section.items.forEach(item => {
            if (item.label === 'Mes trajets' || item.label === 'Mes réservations') {
              item.badge = counts.trips > 0 ? String(counts.trips) : undefined;
              item.badgeClass = 'badge-primary';
            } else if (item.label === 'Avis à laisser') {
              item.badge = counts.pendingReviews > 0 ? String(counts.pendingReviews) : undefined;
              item.badgeClass = 'badge-warning';
            } else if (item.label === 'Conversations') {
              item.badge = counts.conversations > 0 ? String(counts.conversations) : undefined;
              item.badgeClass = 'badge-info';
            } else if (item.label === 'Notifications') {
              item.badge = counts.notifications > 0 ? String(counts.notifications) : undefined;
              item.badgeClass = 'badge-danger';
            } else if (item.label === 'Course en cours') {
              item.badge = counts.currentRide > 0 ? 'LIVE' : undefined;
              item.badgeClass = 'badge-danger';
            }
          });
        });
      },
      error: (err) => {
        console.error('Error fetching sidebar counts:', err);
      }
    });
  }
}
