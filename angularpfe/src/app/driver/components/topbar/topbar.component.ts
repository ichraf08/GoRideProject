import { Component, OnInit } from '@angular/core';
import { Router, NavigationEnd } from '@angular/router';
import { DriverService } from '../../services/driver.service';
import { DriverProfile } from '../../models/driver.models';
import { AuthService } from '../../../auth/auth.service';
import { FormControl } from '@angular/forms';
import { SearchService } from '../../../services/search.service';
import { RoleService } from '../../../auth/role.service';
import { NotificationService, AppNotification } from '../../../services/notification.service';
import { filter } from 'rxjs/operators';

@Component({
  selector: 'app-topbar',
  templateUrl: './topbar.component.html',
  styleUrls: ['./topbar.component.css']
})
export class TopbarComponent implements OnInit {
  profile: DriverProfile | null = null;
  isOnline = true;
  availableRoles: any[] = [];
  isUserDropdownOpen = false;
  isNotificationDropdownOpen = false;
  searchControl = new FormControl('');
  recentNotifications: AppNotification[] = [];
  unreadCount = 0;

  constructor(
    private router: Router,
    private driverService: DriverService,
    private roleService: RoleService,
    public authService: AuthService,
    private searchService: SearchService,
    private notificationService: NotificationService
  ) {}

  ngOnInit(): void {
    this.driverService.getProfile().subscribe(p => this.profile = p);
    this.driverService.isOnline$.subscribe(status => this.isOnline = status);
    
    this.loadUserRoles();
    this.roleService.activeRole$.subscribe(() => {
      this.loadUserRoles();
    });

    this.searchControl.valueChanges.subscribe(value => {
      this.searchService.setSearchTerm(value || '');
    });

    this.notificationService.notifications$.subscribe(n => this.recentNotifications = n);
    this.notificationService.unreadCount$.subscribe(c => this.unreadCount = c);
  }

  getPageTitle(): string {
    const url = this.router.url;
    if (url.includes('/dashboard')) return 'Tableau de bord';
    if (url.includes('/trips')) return 'Mes trajets';
    if (url.includes('/requests')) return 'Demandes reçues';
    if (url.includes('/create-trip')) return 'Proposer un trajet';
    if (url.includes('/my-vehicle')) return 'Mon véhicule';
    if (url.includes('/partner-vehicles')) return 'Véhicules partenaires';
    if (url.includes('/rentals')) return 'Mes locations';
    if (url.includes('/earnings')) return 'Mes revenus';
    if (url.includes('/payments')) return 'Paiements';
    if (url.includes('/history')) return 'Historique';
    if (url.includes('/conversations')) return 'Conversations';
    if (url.includes('/notifications')) return 'Notifications';
    if (url.includes('/profile')) return 'Mon profil';
    if (url.includes('/settings')) return 'Paramètres';
    return 'Espace Chauffeur';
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
        .filter((role, index, self) => 
          index === self.findIndex((r) => r.label === role.label)
        );
    }
  }

  switchRole(roleId: string, route: string): void {
    this.roleService.setActiveRole(roleId);
    this.isUserDropdownOpen = false;
  }

  get currentUser(): any {
    return this.authService.getCurrentUser();
  }

  get currentUserFullName(): string {
    const user = this.currentUser;
    return user ? `${user.firstName} ${user.lastName}` : '';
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

  toggleStatus(): void {
    this.driverService.toggleOnlineStatus().subscribe();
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
