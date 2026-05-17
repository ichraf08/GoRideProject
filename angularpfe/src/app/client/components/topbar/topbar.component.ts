import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';
import { RoleService } from '../../../auth/role.service';
import { FormControl } from '@angular/forms';
import { SearchService } from '../../../services/search.service';
import { NotificationService, AppNotification } from '../../../services/notification.service';

@Component({
  selector: 'app-topbar',
  templateUrl: './topbar.component.html',
  styleUrls: ['./topbar.component.css']
})
export class TopbarComponent implements OnInit {
  isUserDropdownOpen = false;
  isNotificationDropdownOpen = false;
  availableRoles: any[] = [];
  searchControl = new FormControl('');
  recentNotifications: AppNotification[] = [];
  unreadCount = 0;



  constructor(
    public authService: AuthService,
    private roleService: RoleService,
    private router: Router,
    private searchService: SearchService,
    private notificationService: NotificationService
  ) { }

  ngOnInit(): void {
    this.loadUserRoles(); // Initial load
    this.roleService.activeRole$.subscribe(() => {
      this.loadUserRoles();
    });

    // Écouter les changements de recherche
    this.searchControl.valueChanges.subscribe(value => {
      this.searchService.setSearchTerm(value || '');
    });

    this.notificationService.notifications$.subscribe(n => this.recentNotifications = n);
    this.notificationService.unreadCount$.subscribe(c => this.unreadCount = c);
  }

  loadUserRoles(): void {
    const user = this.authService.getCurrentUser();
    if (user && user.roles) {
      const definitions = this.roleService.getRoleDefinitions();
      this.availableRoles = user.roles
        .map((r: any) => {
          const roleStr = typeof r === 'string' ? r : (r.name || r.authority || '');
          const normalizedRole = roleStr.startsWith('ROLE_') ? roleStr : 'ROLE_' + roleStr;
          return definitions[normalizedRole];
        })
        .filter(role => !!role)
        // Fusionner les labels identiques (Client/Passager) si besoin
        .filter((role, index, self) => 
          index === self.findIndex((r) => r.label === role.label)
        );
    }
  }

  toggleDropdown(): void {
    this.isUserDropdownOpen = !this.isUserDropdownOpen;
    if (this.isUserDropdownOpen) this.isNotificationDropdownOpen = false;
  }

  toggleNotifications(): void {
    this.isNotificationDropdownOpen = !this.isNotificationDropdownOpen;
    if (this.isNotificationDropdownOpen) this.isUserDropdownOpen = false;
  }

  markAsRead(id: number): void {
    this.notificationService.markAsRead(id);
  }

  markAllAsRead(): void {
    this.notificationService.markAllAsRead();
  }

  switchRole(roleId: string, route: string): void {
    this.roleService.setActiveRole(roleId);
    this.isUserDropdownOpen = false;
  }

  navigateToHome(): void {
    const route = this.getHomeRoute();
    console.log('[Topbar] Navigating to home:', route);
    this.router.navigateByUrl(route);
    this.isUserDropdownOpen = false;
  }

  getHomeRoute(): string {
    const activeRole = this.roleService.getActiveRole();
    return this.roleService.getDashboardRoute(activeRole || 'ROLE_USER');
  }

  getPageTitle(): string {
    const url = this.router.url;
    if (url.includes('home')) return 'Tableau de bord';
    if (url.includes('book-ride')) return 'Commander un trajet';
    if (url.includes('rent-vehicle')) return 'Louer un véhicule';
    if (url.includes('my-bookings')) return 'Mes réservations';
    if (url.includes('history')) return 'Historique';
    if (url.includes('payments')) return 'Paiements';
    return 'Espace Client';
  }

  get currentUser(): any {
    return this.authService.getCurrentUser();
  }

  get currentUserFullName(): string {
    const user = this.currentUser;
    return user ? `${user.firstName} ${user.lastName}` : '';
  }

  getDashboardRouteByRole(role: string | null): string {
    if (!role) return '/acceuil';
    switch (role) {
      case 'ROLE_ADMIN': return '/admin/dashboard';
      case 'ROLE_CLIENT':
      case 'ROLE_USER': return '/client/dashboard';
      case 'ROLE_DRIVER': return '/driver/dashboard';
      case 'ROLE_FLEET_OWNER': return '/owner/dashboard';
      case 'ROLE_COMPANY': return '/company/dashboard';
      default: return '/acceuil';
    }
  }

  getProfileRouteByRole(role: string | null): string {
    if (!role) return '/acceuil';
    switch (role) {
      case 'ROLE_ADMIN': return '/admin/profile';
      case 'ROLE_CLIENT':
      case 'ROLE_USER': return '/client/profile';
      case 'ROLE_DRIVER': return '/driver/profile';
      case 'ROLE_FLEET_OWNER': return '/owner/profile';
      case 'ROLE_COMPANY': return '/company/profile';
      default: return '/acceuil';
    }
  }

  getSettingsRouteByRole(role: string | null): string {
    if (!role) return '/acceuil';
    switch (role) {
      case 'ROLE_ADMIN': return '/admin/settings';
      case 'ROLE_CLIENT':
      case 'ROLE_USER': return '/client/settings';
      case 'ROLE_DRIVER': return '/driver/settings';
      case 'ROLE_FLEET_OWNER': return '/owner/settings';
      case 'ROLE_COMPANY': return '/company/settings';
      default: return '/acceuil';
    }
  }

  goToSettings(event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.isUserDropdownOpen = false;
    const role = this.authService.getActiveRole();
    const route = this.getSettingsRouteByRole(role);
    this.router.navigate([route]);
  }

  goToProfile(event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.isUserDropdownOpen = false;
    const role = this.authService.getActiveRole();
    const route = this.getProfileRouteByRole(role);
    this.router.navigate([route]);
  }

  goToHome(event?: Event): void {
    if (event) {
      event.preventDefault();
      event.stopPropagation();
    }
    this.isUserDropdownOpen = false;
    this.router.navigate(['/accueil']);
  }

  logout(): void {
    this.authService.logout();
  }
}
