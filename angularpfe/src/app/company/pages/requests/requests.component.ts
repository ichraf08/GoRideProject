import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CompanyService } from '../../../services/company.service';

@Component({
  selector: 'app-company-requests',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './requests.component.html',
  styleUrls: ['./requests.component.css']
})
export class CompanyRequestsComponent implements OnInit {
  allRequests: any[] = [];
  filteredRequests: any[] = [];
  
  selectedRequest: any = null;
  showDetailsModal = false;
  showCancelModal = false;
  successMessage = '';

  stats = {
    total: 0,
    pending: 0,
    accepted: 0,
    rejected: 0,
    cancelled: 0,
    confirmed: 0
  };

  searchTerm = '';
  activeStatusFilter = 'ALL';
  activeTypeFilter = 'ALL';
  sortBy = 'NEWEST';

  constructor(private router: Router, private companyService: CompanyService) {}

  ngOnInit(): void {
    this.loadRequests();
  }

  loadRequests(): void {
    this.companyService.getRequests().subscribe({
      next: (requests) => {
        this.allRequests = requests || [];
        this.calculateStats();
        this.applyFilters();
      },
      error: (err) => {
        console.error('Erreur lors du chargement des demandes', err);
      }
    });
  }

  calculateStats(): void {
    this.stats = {
      total: this.allRequests.length,
      pending: this.allRequests.filter(r => r.status && r.status.includes('PENDING')).length,
      accepted: this.allRequests.filter(r => r.status && r.status.includes('ACCEPTED')).length,
      rejected: this.allRequests.filter(r => r.status && r.status.includes('REJECTED')).length,
      cancelled: this.allRequests.filter(r => r.status === 'CANCELLED').length,
      confirmed: this.allRequests.filter(r => r.status === 'CONFIRMED' || r.status === 'IN_PROGRESS' || r.status === 'COMPLETED').length
    };
  }

  applyFilters(): void {
    let result = [...this.allRequests];

    // Status filter
    if (this.activeStatusFilter !== 'ALL') {
      if (this.activeStatusFilter === 'PENDING') result = result.filter(r => r.status && r.status.includes('PENDING'));
      else if (this.activeStatusFilter === 'ACCEPTED') result = result.filter(r => r.status && r.status.includes('ACCEPTED'));
      else if (this.activeStatusFilter === 'REJECTED') result = result.filter(r => r.status && r.status.includes('REJECTED'));
      else if (this.activeStatusFilter === 'CONFIRMED') result = result.filter(r => r.status === 'CONFIRMED' || r.status === 'IN_PROGRESS' || r.status === 'COMPLETED');
      else result = result.filter(r => r.status === this.activeStatusFilter);
    }

    // Type filter
    if (this.activeTypeFilter !== 'ALL') {
      result = result.filter(r => r.type === this.activeTypeFilter);
    }

    // Search query
    const q = this.searchTerm.toLowerCase().trim();
    if (q) {
      result = result.filter(r => 
        (r.id != null && r.id.toString().includes(q)) ||
        (this.getTypeText(r.type) || '').toLowerCase().includes(q) ||
        (r.city || '').toLowerCase().includes(q) ||
        (r.vehicleName || '').toLowerCase().includes(q) ||
        (r.driverName || '').toLowerCase().includes(q) ||
        (r.ownerName || '').toLowerCase().includes(q) ||
        (this.getStatusText(r.status) || '').toLowerCase().includes(q)
      );
    }

    // Sorting
    switch (this.sortBy) {
      case 'NEWEST':
        result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
        break;
      case 'OLDEST':
        result.sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
        break;
      case 'BUDGET_DESC':
        result.sort((a, b) => (b.budget || b.pricePerDay || 0) - (a.budget || a.pricePerDay || 0));
        break;
      case 'BUDGET_ASC':
        result.sort((a, b) => (a.budget || a.pricePerDay || 0) - (b.budget || b.pricePerDay || 0));
        break;
    }

    this.filteredRequests = result;
  }

  setStatusFilter(status: string): void {
    this.activeStatusFilter = status;
    this.applyFilters();
  }

  onSearchChange(): void {
    this.applyFilters();
  }

  onSortChange(): void {
    this.applyFilters();
  }

  getTypeText(type: string): string {
    switch(type) {
      case 'VEHICLE_RENTAL': return 'Location véhicules';
      case 'DRIVER_WITH_CAR': return 'Chauffeur avec voiture';
      case 'CUSTOM_REQUEST': return 'Demande personnalisée';
      case 'MIXED_SERVICE': return 'Service mixte';
      default: return type || 'Non précisé';
    }
  }

  getStatusText(status: string): string {
    switch (status) {
      case 'PENDING': return 'En attente';
      case 'PENDING_OWNER': return 'En attente propriétaire';
      case 'PENDING_DRIVER': return 'En attente chauffeur';
      case 'ACCEPTED_OWNER': return 'Acceptée propriétaire';
      case 'REJECTED_OWNER': return 'Refusée propriétaire';
      case 'ACCEPTED_DRIVER': return 'Acceptée chauffeur';
      case 'REJECTED_DRIVER': return 'Refusée chauffeur';
      case 'CANCELLED': return 'Annulée';
      case 'CONFIRMED': return 'Confirmée';
      case 'IN_PROGRESS': return 'En cours';
      case 'COMPLETED': return 'Terminée';
      default: return status || 'Non précisé';
    }
  }

  getStatusBadgeClass(status: string): string {
    if (!status) return 'bg-warning text-dark';
    if (status.includes('ACCEPTED')) return 'bg-success text-white';
    if (status.includes('REJECTED')) return 'bg-danger text-white';
    if (status === 'CONFIRMED' || status === 'COMPLETED') return 'bg-primary text-white';
    if (status === 'CANCELLED') return 'bg-secondary text-white';
    if (status === 'IN_PROGRESS') return 'bg-info text-white';
    return 'bg-warning text-dark';
  }

  openDetails(req: any): void {
    this.selectedRequest = req;
    this.showDetailsModal = true;
  }

  closeModals(): void {
    this.showDetailsModal = false;
    this.showCancelModal = false;
    this.selectedRequest = null;
  }

  confirmCancel(req: any): void {
    this.selectedRequest = req;
    this.showCancelModal = true;
  }

  executeCancel(): void {
    if (!this.selectedRequest) return;
    
    this.companyService.cancelServiceRequest(this.selectedRequest.id).subscribe({
      next: () => {
        this.successMessage = "La demande a été annulée avec succès.";
        this.loadRequests();
        this.closeModals();
        setTimeout(() => this.successMessage = '', 3000);
      }
    });
  }

  contact(req: any): void {
    if (req.type === 'VEHICLE_RENTAL' || req.targetRole === 'OWNER') {
      this.router.navigate(['/company/conversations'], { queryParams: { ownerId: req.ownerId || 'owner_1' } });
    } else if (req.type === 'DRIVER_WITH_CAR' || req.targetRole === 'DRIVER') {
      this.router.navigate(['/company/conversations'], { queryParams: { driverId: req.driverId || 'driver_1' } });
    } else {
      this.router.navigate(['/company/conversations'], { queryParams: { type: 'support' } });
    }
  }

  confirmReservation(req: any): void {
    this.companyService.confirmReservation(req.id).subscribe({
      next: () => {
        this.successMessage = "Réservation confirmée avec succès !";
        this.loadRequests();
        setTimeout(() => this.successMessage = '', 3000);
      }
    });
  }
}
