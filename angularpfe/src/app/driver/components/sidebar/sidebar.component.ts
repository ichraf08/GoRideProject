import { Component, OnInit, OnDestroy } from '@angular/core';
import { AuthService } from '../../../auth/auth.service';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-sidebar',
  templateUrl: './sidebar.component.html',
  styleUrls: ['./sidebar.component.css']
})
export class SidebarComponent implements OnInit, OnDestroy {
  activeRoleLabel = 'CHAUFFEUR';
  private apiUrl = `${environment.apiUrl}/driver/sidebar-counts`;
  private intervalId: any;

  sidebarCounts = {
    pendingRequests: 0,
    conversations: 0,
    unreadNotifications: 0,
    reviews: 0
  };

  menuSections = [
    {
      title: 'MENU PRINCIPAL',
      items: [
        { label: 'Tableau de bord', icon: 'ion-md-apps', route: '/driver/dashboard', id: 'dashboard' },
        { label: 'Mes trajets', icon: 'ion-md-navigate', route: '/driver/trips', id: 'trips' },
        { label: 'Demandes reçues', icon: 'ion-md-list-box', route: '/driver/requests', badgeClass: 'badge-warning', id: 'requests' },
        { label: 'Proposer un trajet', icon: 'ion-md-add-circle', route: '/driver/create-trip', id: 'create-trip' }
      ]
    },
    {
      title: 'VÉHICULE',
      items: [
        { label: 'Mon véhicule', icon: 'ion-md-car', route: '/driver/my-vehicle', id: 'my-vehicle' },
        { label: 'Louer une voiture', icon: 'ion-md-business', route: '/driver/partner-vehicles', id: 'partner-vehicles' }
      ]
    },
    {
      title: 'FINANCES',
      items: [
        { label: 'Revenus', icon: 'ion-md-wallet', route: '/driver/earnings', id: 'earnings' },
        { label: 'Paiements', icon: 'ion-md-card', route: '/driver/payments', id: 'payments' },
        { label: 'Historique', icon: 'ion-md-time', route: '/driver/history', id: 'history' }
      ]
    },
    {
      title: 'COMMUNICATION',
      items: [
        { label: 'Conversations', icon: 'ion-md-chatbubbles', route: '/driver/conversations', badgeClass: 'badge-primary', id: 'conversations' },
        { label: 'Notifications', icon: 'ion-md-notifications', route: '/driver/notifications', badgeClass: 'badge-danger', id: 'notifications' },
        { label: 'Avis clients', icon: 'ion-md-star', route: '/driver/reviews', id: 'reviews' }
      ]
    },
    {
      title: 'COMPTE',
      items: [
        { label: 'Mon profil', icon: 'ion-md-person', route: '/driver/profile', id: 'profile' },
        { label: 'Paramètres', icon: 'ion-md-settings', route: '/driver/settings', id: 'settings' }
      ]
    }
  ];

  constructor(private authService: AuthService, private http: HttpClient) {}

  ngOnInit() {
    this.fetchCounts();
    this.intervalId = setInterval(() => {
      this.fetchCounts();
    }, 10000); // Polling every 10 seconds
  }

  ngOnDestroy() {
    if (this.intervalId) {
      clearInterval(this.intervalId);
    }
  }

  fetchCounts() {
    this.http.get<any>(this.apiUrl).subscribe({
      next: (counts) => {
        if (counts) {
          this.sidebarCounts = {
            pendingRequests: counts.pendingRequests || 0,
            conversations: counts.conversations || 0,
            unreadNotifications: counts.unreadNotifications || 0,
            reviews: counts.reviews || 0
          };
        }
      },
      error: (err) => {
        console.error('Erreur lors de la récupération des sidebar-counts', err);
      }
    });
  }

  getBadgeCount(id: string): number {
    switch (id) {
      case 'requests': return this.sidebarCounts.pendingRequests;
      case 'conversations': return this.sidebarCounts.conversations;
      case 'notifications': return this.sidebarCounts.unreadNotifications;
      default: return 0;
    }
  }

  logout() {
    this.authService.logout();
  }
}
