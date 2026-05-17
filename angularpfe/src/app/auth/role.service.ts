import { Injectable } from '@angular/core';
import { BehaviorSubject, Observable } from 'rxjs';
import { Router } from '@angular/router';

export interface SidebarItem {
  label: string;
  icon: string;
  route: string;
  badge?: string;
  badgeClass?: string;
  condition?: string;
}

export interface SidebarSection {
  title: string;
  items: SidebarItem[];
}

export interface RoleDefinition {
  id: string;
  label: string;
  icon: string;
  route: string;
  color: string;
  action: string;
}

const ACTIVE_ROLE_KEY = 'auth_active_role';

@Injectable({
  providedIn: 'root'
})
export class RoleService {
  private roleDefinitions: Record<string, RoleDefinition> = {
    'ROLE_CLIENT': { id: 'ROLE_CLIENT', label: 'LOCATAIRE', icon: 'ion-ios-car', route: '/client/dashboard', color: '#10b981', action: 'Louer un véhicule' },
    'ROLE_USER': { id: 'ROLE_USER', label: 'PASSAGER', icon: 'ion-ios-navigate', route: '/client/dashboard', color: '#2563eb', action: 'Commander un trajet' },
    'ROLE_DRIVER': { id: 'ROLE_DRIVER', label: 'CHAUFFEUR', icon: 'ion-ios-speedometer', route: '/driver/dashboard', color: '#3b82f6', action: 'Prendre le volant' },
    'ROLE_FLEET_OWNER': { id: 'ROLE_FLEET_OWNER', label: 'PROPRIÉTAIRE', icon: 'ion-ios-people', route: '/owner/dashboard', color: '#f59e0b', action: 'Gérer ma flotte' },
    'ROLE_COMPANY': { id: 'ROLE_COMPANY', label: 'ENTREPRISE', icon: 'ion-ios-business', route: '/company/dashboard', color: '#4b5563', action: 'Gérer la mobilité' },
    'ROLE_ADMIN': { id: 'ROLE_ADMIN', label: 'ADMINISTRATEUR', icon: 'ion-ios-settings', route: '/admin/dashboard', color: '#ef4444', action: 'Gérer la plateforme' }
  };

  private sidebarMenus: Record<string, SidebarSection[]> = {
    'ROLE_CLIENT': [
      {
        title: 'MENU PRINCIPAL',
        items: [
          { label: 'Tableau de bord', icon: 'ion-ios-apps', route: '/client/dashboard' },
          { label: 'Explorer les véhicules', icon: 'ion-ios-search', route: '/client/explore' },
          
        ]
      },
      {
        title: 'MES RÉSERVATIONS',
        items: [
          { label: 'Mes réservations', icon: 'ion-ios-calendar', route: '/client/reservations' }
        ]
      },
      {
        title: 'MESSAGES',
        items: [
          { label: 'Conversations', icon: 'ion-ios-chatbubbles', route: '/client/conversations' },
          { label: 'Notifications', icon: 'ion-ios-notifications', route: '/client/notifications' }
        ]
      },
      {
        title: 'FAVORIS',
        items: [
          { label: 'Véhicules favoris', icon: 'ion-ios-heart', route: '/client/favorites' }
        ]
      },
      {
        title: 'PAIEMENTS',
        items: [
          { label: 'Paiements', icon: 'ion-ios-card', route: '/client/payments' },
          { label: 'Historique', icon: 'ion-ios-list', route: '/client/history' }
        ]
      },
      {
        title: 'COMPTE',
        items: [
          { label: 'Mon profil', icon: 'ion-ios-person', route: '/client/profile' },
          { label: 'Paramètres', icon: 'ion-ios-settings', route: '/client/settings' }
        ]
      }
    ],
    'ROLE_USER': [
      {
        title: 'MENU PRINCIPAL',
        items: [
          { label: 'Tableau de bord', icon: 'ion-ios-apps', route: '/client/dashboard' },
          { label: 'Commander un trajet', icon: 'ion-ios-paper-plane', route: '/client/request-ride' },
          { label: 'Explorer les trajets', icon: 'ion-ios-search', route: '/client/available-rides' },
          { label: 'Course en cours', icon: 'ion-ios-navigate', route: '/client/current-ride' }
        ]
      },
      {
        title: 'MES ACTIVITÉS',
        items: [
          { label: 'Mes trajets', icon: 'ion-ios-list', route: '/client/reservations' },
          { label: 'Historique', icon: 'ion-ios-time', route: '/client/history' },
          { label: 'Avis à laisser', icon: 'ion-ios-star', route: '/client/reviews' }
        ]
      },
      {
        title: 'COMMUNICATION',
        items: [
          { label: 'Conversations', icon: 'ion-ios-chatbubbles', route: '/client/conversations' },
          { label: 'Notifications', icon: 'ion-ios-notifications', route: '/client/notifications' }
        ]
      },
      {
        title: 'COMPTE',
        items: [
          { label: 'Paiements', icon: 'ion-ios-card', route: '/client/payments' },
          { label: 'Mon profil', icon: 'ion-ios-person', route: '/client/profile' },
          { label: 'Paramètres', icon: 'ion-ios-settings', route: '/client/settings' }
        ]
      }
    ],
    'ROLE_DRIVER': [
      {
        title: 'MENU PRINCIPAL',
        items: [
          { label: 'Tableau de bord', icon: 'ion-ios-speedometer', route: '/driver/home' },
          { label: 'Demandes reçues', icon: 'ion-ios-mail', route: '/driver/trips', badge: 'New', badgeClass: 'badge-primary' }
        ]
      },
      {
        title: 'COURSES',
        items: [
          { label: 'Mes courses', icon: 'ion-ios-navigate', route: '/driver/history' },
          { label: 'Gains', icon: 'ion-ios-cash', route: '/driver/earnings' }
        ]
      },
      {
        title: 'COMPTE',
        items: [
          { label: 'Mon Profil', icon: 'ion-ios-person', route: '/driver/profile' }
        ]
      }
    ],
    'ROLE_FLEET_OWNER': [
      {
        title: 'GESTION FLOTTE',
        items: [
          { label: 'Tableau de bord', icon: 'ion-ios-apps', route: '/fleet/dashboard' },
          { label: 'Mes véhicules', icon: 'ion-ios-car', route: '/fleet/vehicles' },
          { label: 'Réservations reçues', icon: 'ion-ios-calendar', route: '/fleet/bookings' }
        ]
      },
      {
        title: 'COMMUNICATION',
        items: [
          { label: 'Messages', icon: 'ion-ios-mail', route: '/fleet/messages' },
          { label: 'Notifications', icon: 'ion-ios-notifications', route: '/fleet/notifications' }
        ]
      },
      {
        title: 'ANALYTIQUES',
        items: [
          { label: 'Historique', icon: 'ion-ios-time', route: '/fleet/history' },
          { label: 'Revenus', icon: 'ion-ios-stats', route: '/fleet/earnings' },
          { label: 'Avis clients', icon: 'ion-ios-star', route: '/fleet/reviews' }
        ]
      },
      {
        title: 'COMPTE',
        items: [
          { label: 'Paiements', icon: 'ion-ios-wallet', route: '/fleet/payments' },
          { label: 'Paramètres', icon: 'ion-ios-settings', route: '/fleet/settings' },
          { label: 'Mon Profil', icon: 'ion-ios-person', route: '/fleet/profile' }
        ]
      }
    ]
  };

  private hasActiveRideSubject = new BehaviorSubject<boolean>(false);
  readonly hasActiveRide$ = this.hasActiveRideSubject.asObservable();

  private activeRoleSubject = new BehaviorSubject<string | null>(localStorage.getItem(ACTIVE_ROLE_KEY));
  readonly activeRole$ = this.activeRoleSubject.asObservable();

  constructor(private router: Router) {}

  /**
   * Met à jour l'état de la course active.
   */
  setActiveRideState(active: boolean): void {
    this.hasActiveRideSubject.next(active);
  }

  /**
   * Vérifie si une course est actuellement active.
   */
  hasActiveRide(): boolean {
    return this.hasActiveRideSubject.value;
  }

  /**
   * Retourne le rôle actif actuel.
   */
  getActiveRole(): string | null {
    return this.activeRoleSubject.value;
  }

  /**
   * Définit le rôle actif et redirige vers son dashboard si nécessaire.
   */
  setActiveRole(role: string, redirect: boolean = true): void {
    localStorage.setItem(ACTIVE_ROLE_KEY, role);
    this.activeRoleSubject.next(role);
    
    if (redirect) {
      const route = this.getDashboardRoute(role);
      this.router.navigateByUrl(route);
    }
  }

  /**
   * Retourne la route du dashboard pour un rôle donné.
   */
  getDashboardRoute(role: string | null | undefined): string {
    if (!role || role.trim() === '') {
      console.warn('[RoleService] getDashboardRoute called with invalid role:', role, '-> fallback to /client/dashboard');
      return '/client/dashboard';
    }

    const normalizedRole = role.toUpperCase().startsWith('ROLE_') ? role.toUpperCase() : 'ROLE_' + role.toUpperCase();
    const route = this.roleDefinitions[normalizedRole]?.route;

    if (route) {
      console.log(`[RoleService] getDashboardRoute resolved role '${normalizedRole}' to route:`, route);
      return route;
    } else {
      console.warn(`[RoleService] getDashboardRoute could not find role '${normalizedRole}' -> fallback to /client/dashboard`);
      return '/client/dashboard';
    }
  }

  /**
   * Retourne les données complètes du rôle actif.
   */
  getActiveRoleData(): RoleDefinition {
    const activeRole = this.getActiveRole() || 'ROLE_USER';
    const normalizedRole = activeRole.startsWith('ROLE_') ? activeRole : 'ROLE_' + activeRole;
    return this.roleDefinitions[normalizedRole] || this.roleDefinitions['ROLE_USER'];
  }

  /**
   * Retourne toutes les définitions de rôles.
   */
  getRoleDefinitions(): Record<string, RoleDefinition> {
    return this.roleDefinitions;
  }

  /**
   * Retourne la définition d'un rôle spécifique.
   */
  getRoleDefinition(role: string): RoleDefinition | undefined {
    const normalizedRole = role.toUpperCase().startsWith('ROLE_') ? role.toUpperCase() : 'ROLE_' + role.toUpperCase();
    return this.roleDefinitions[normalizedRole];
  }

  /**
   * Retourne les sections du menu sidebar selon le rôle actif.
   */
  getSidebarMenu(role: string): SidebarSection[] {
    const normalizedRole = role.startsWith('ROLE_') ? role : 'ROLE_' + role;
    return this.sidebarMenus[normalizedRole] || this.sidebarMenus['ROLE_USER'];
  }

  /**
   * Vérifie si l'utilisateur a un rôle spécifique parmi une liste.
   */
  hasAnyRole(userRoles: string[], allowedRoles: string[]): boolean {
    return userRoles.some(role => allowedRoles.includes(role));
  }
}
