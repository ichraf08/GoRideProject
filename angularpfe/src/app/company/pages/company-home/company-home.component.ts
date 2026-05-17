import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { Router } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';
import { CompanyService } from '../../../services/company.service';

@Component({
  selector: 'app-company-home',
  standalone: true,
  imports: [CommonModule],
  templateUrl: './company-home.component.html',
  styleUrls: ['./company-home.component.css']
})
export class CompanyHomeComponent implements OnInit {
  stats = {
    pendingRequests: 0,
    acceptedServices: 0,
    ongoingMissions: 0,
    reservedVehicles: 0,
    reservedDrivers: 0,
    pendingInvoices: 0
  };

  recentRequests: any[] = [];
  ongoingMissions: any[] = [];
  confirmedReservations: any[] = [];
  pendingInvoices: any[] = [];
  recentNotifications: any[] = [];
  pendingReview: any = null;

  selectedRequest: any = null;
  showRequestModal = false;
  
  selectedReservation: any = null;
  showReservationModal = false;

  totalSpentMonth = 0;
  lastPayment: any = null;

  userName: string = 'Entreprise';

  constructor(
    private router: Router,
    private authService: AuthService,
    private companyService: CompanyService
  ) {}

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    if (user) {
      this.userName = `${user.firstName} ${user.lastName}`;
    }
    this.loadData();
  }

  loadData(): void {
    this.companyService.getDashboardData().subscribe({
      next: (data) => {
        if (data) {
          this.stats = {
            pendingRequests: data.pendingRequests || 0,
            acceptedServices: data.acceptedServices || 0,
            ongoingMissions: data.activeMissions || 0,
            reservedVehicles: data.reservedVehicles || 0,
            reservedDrivers: data.reservedDrivers || 0,
            pendingInvoices: data.unpaidInvoices || 0
          };

          this.recentRequests = (data.recentRequests || []).map((r: any) => this.normalizeRequest(r));
          this.ongoingMissions = (data.activeMissionsList || []).map((r: any) => this.normalizeRequest(r));
          this.confirmedReservations = (data.confirmedReservations || []).map((r: any) => this.normalizeReservation(r));
          this.recentNotifications = (data.notifications || []).map((n: any) => ({
            text: n.message || n.text,
            date: n.createdAt ? new Date(n.createdAt).toLocaleDateString() : ''
          }));

          // Payments
          this.companyService.getPayments().subscribe({
            next: (payData) => {
              if (payData && payData.summary) {
                this.totalSpentMonth = payData.summary.totalSpent || 0;
                this.pendingInvoices = (payData.invoices || []).filter((i: any) => i.status === 'PENDING').map((i: any) => ({
                  id: 'INV-' + i.id,
                  amount: i.amount
                }));
                if (payData.transactions && payData.transactions.length > 0) {
                  const last = payData.transactions[0];
                  this.lastPayment = {
                    title: last.description || 'Paiement',
                    amount: last.amount,
                    status: last.status
                  };
                } else {
                  this.lastPayment = null;
                }
              }
            }
          });
        }
      },
      error: (err) => {
        console.error('Erreur lors du chargement du dashboard entreprise', err);
      }
    });
  }

  normalizeRequest(r: any): any {
    return {
      id: r.id,
      title: r.type === 'VEHICLE_RENTAL' ? 'Location véhicule: ' + (r.vehicleName || 'SUV') : 
             r.type === 'DRIVER_WITH_CAR' ? 'Chauffeur avec voiture: ' + (r.driverName || 'Ahmed') : 'Demande mixte',
      type: r.type === 'VEHICLE_RENTAL' ? 'Location véhicules' : 
            r.type === 'DRIVER_WITH_CAR' ? 'Chauffeur avec voiture' : 'Demande personnalisée',
      city: r.city || 'Tunis',
      duration: r.startDate && r.endDate ? `${r.startDate} au ${r.endDate}` : 'Non spécifié',
      status: this.getStatusText(r.status),
      budget: r.budget || r.pricePerDay || 0,
      vehiclesCount: r.requestedQuantity || r.vehiclesCount || 1,
      driversCount: r.driversCount || (r.type === 'DRIVER_WITH_CAR' ? 1 : 0)
    };
  }

  normalizeReservation(r: any): any {
    return {
      id: r.id,
      vehicle: r.vehicleName || r.type || 'Réservation',
      provider: r.ownerName || r.driverName || 'Partenaire',
      duration: r.startDate && r.endDate ? `${r.startDate} au ${r.endDate}` : 'Non spécifié',
      status: r.status || 'Confirmée',
      amount: r.budget || r.pricePerDay || 0,
      date: r.createdAt
    };
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'PENDING': return 'En attente';
      case 'PENDING_OWNER': return 'En attente propriétaire';
      case 'PENDING_DRIVER': return 'En attente chauffeur';
      case 'ACCEPTED': return 'Acceptée';
      case 'REJECTED': return 'Refusée';
      case 'CANCELLED': return 'Annulée';
      case 'CONFIRMED': return 'Confirmée';
      case 'IN_PROGRESS': return 'En cours';
      case 'COMPLETED': return 'Terminée';
      default: return status || 'Non précisé';
    }
  }

  openRequestDetails(request: any): void {
    this.selectedRequest = request;
    this.showRequestModal = true;
  }

  openReservationDetails(res: any): void {
    this.selectedReservation = res;
    this.showReservationModal = true;
  }

  closeModal(): void {
    this.selectedRequest = null;
    this.showRequestModal = false;
    this.selectedReservation = null;
    this.showReservationModal = false;
  }

  goTo(route: string): void {
    this.router.navigateByUrl(route);
  }
}
