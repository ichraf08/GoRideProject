import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { DriverRequestService, DriverRequest } from '../../services/driver-request.service';

@Component({
  selector: 'app-requests',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './requests.component.html',
  styleUrls: ['./requests.component.css']
})
export class RequestsComponent implements OnInit {
  allRequests: DriverRequest[] = [];
  filteredRequests: DriverRequest[] = [];
  companyRequests: any[] = [];
  isLoading = true;
  
  // States
  showDetailsModal = false;
  showAcceptModal = false;
  showRejectModal = false;
  selectedRequest: DriverRequest | null = null;
  successMessage: string | null = null;
  errorMessage: string | null = null;
  
  // Filters
  activeFilter = 'ALL';
  searchTerm = '';
  sortBy = 'NEWEST';
  
  // Stats
  stats = {
    total: 0,
    pending: 0,
    accepted: 0,
    rejected: 0,
    cancelled: 0
  };

  constructor(
    private requestService: DriverRequestService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.loadRequests();
    this.loadCompanyRequests();
    
    // Handle query params (e.g. from dashboard)
    this.route.queryParams.subscribe(params => {
      if (params['tripId'] || params['requestId']) {
        this.searchTerm = params['tripId'] || params['requestId'];
        this.applyFilters();
      }
    });
  }

  loadCompanyRequests(): void {
    try {
      this.companyRequests = JSON.parse(localStorage.getItem('goride_driver_company_requests') || '[]');
    } catch (e) {
      console.error('Error parsing company requests', e);
      this.companyRequests = [];
    }
  }

  respondCompanyRequest(id: string, status: string): void {
    if (status === 'REJECTED_DRIVER' && !confirm('Voulez-vous vraiment refuser cette demande d\'entreprise ?')) return;

    // update in driver reqs
    const index = this.companyRequests.findIndex(r => r.id === id);
    if (index > -1) {
      this.companyRequests[index].status = status;
      localStorage.setItem('goride_driver_company_requests', JSON.stringify(this.companyRequests));
      
      // update in company reqs
      let companyReqs = [];
      try {
        companyReqs = JSON.parse(localStorage.getItem('company_service_requests') || '[]');
      } catch (e) {
        console.error('Error parsing company service requests', e);
      }
      const cIndex = companyReqs.findIndex((r: any) => r.id === id);
      if (cIndex > -1) {
        companyReqs[cIndex].status = status;
        localStorage.setItem('company_service_requests', JSON.stringify(companyReqs));
      }
      this.successMessage = "Réponse envoyée à l'entreprise.";
      setTimeout(() => this.successMessage = null, 3000);
    }
  }

  loadRequests(): void {
    console.log('Loading driver pending requests...');
    this.isLoading = true;
    this.requestService.getRequests().subscribe({
      next: (data) => {
        console.log('Driver requests response:', data);
        this.allRequests = data;
        this.calculateStats();
        this.applyFilters();
        this.isLoading = false;
        this.errorMessage = null;
      },
      error: (err) => {
        console.error('Driver requests error:', err);
        this.isLoading = false;
        this.errorMessage = "Impossible de charger les demandes reçues. Vérifiez votre connexion ou les droits d'accès.";
      }
    });
  }

  calculateStats(): void {
    this.stats = {
      total: this.allRequests.length,
      pending: this.allRequests.filter(r => r.status === 'PENDING').length,
      accepted: this.allRequests.filter(r => r.status === 'ACCEPTED').length,
      rejected: this.allRequests.filter(r => r.status === 'REJECTED').length,
      cancelled: this.allRequests.filter(r => r.status === 'CANCELLED').length
    };
  }

  applyFilters(): void {
    let result = [...this.allRequests];

    // Status Filter
    if (this.activeFilter !== 'ALL') {
      result = result.filter(r => r.status === this.activeFilter);
    }

    // Search Query
    const q = this.searchTerm.trim().toLowerCase();
    if (q) {
      result = result.filter(r => 
        (r.clientName || '').toLowerCase().includes(q) ||
        (r.from || '').toLowerCase().includes(q) ||
        (r.to || '').toLowerCase().includes(q) ||
        (r.vehicleType || '').toLowerCase().includes(q) ||
        (this.getStatusLabel(r.status)).toLowerCase().includes(q)
      );
    }

    // Sorting
    switch (this.sortBy) {
      case 'NEWEST':
        result.sort((a, b) => new Date(b.requestDate).getTime() - new Date(a.requestDate).getTime());
        break;
      case 'OLDEST':
        result.sort((a, b) => new Date(a.requestDate).getTime() - new Date(b.requestDate).getTime());
        break;
      case 'PRICE_DESC':
        result.sort((a, b) => b.estimatedAmount - a.estimatedAmount);
        break;
      case 'PRICE_ASC':
        result.sort((a, b) => a.estimatedAmount - b.estimatedAmount);
        break;
      case 'DIST_DESC':
        result.sort((a, b) => this.parseDistance(b.distance) - this.parseDistance(a.distance));
        break;
      case 'DIST_ASC':
        result.sort((a, b) => this.parseDistance(a.distance) - this.parseDistance(b.distance));
        break;
    }

    this.filteredRequests = result;
  }

  private parseDistance(dist: string): number {
    return parseFloat(dist.replace(/[^0-9.]/g, '')) || 0;
  }

  setFilter(filter: string): void {
    this.activeFilter = filter;
    this.applyFilters();
  }

  onSearchChange(): void {
    this.applyFilters();
  }

  onSortChange(): void {
    this.applyFilters();
  }

  // --- Actions ---

  openDetails(req: DriverRequest): void {
    this.selectedRequest = req;
    this.showDetailsModal = true;
  }

  closeDetails(): void {
    this.showDetailsModal = false;
    this.selectedRequest = null;
  }

  openAcceptModal(req: DriverRequest): void {
    this.selectedRequest = req;
    this.showAcceptModal = true;
  }

  closeAcceptModal(): void {
    this.showAcceptModal = false;
    this.selectedRequest = null;
  }

  confirmAccept(): void {
    if (!this.selectedRequest) return;
    
    this.requestService.updateStatus(this.selectedRequest.id, 'ACCEPTED').subscribe(() => {
      this.successMessage = "Demande acceptée avec succès.";
      this.loadRequests();
      this.closeAcceptModal();
      setTimeout(() => this.successMessage = null, 3000);
    });
  }

  openRejectModal(req: DriverRequest): void {
    this.selectedRequest = req;
    this.showRejectModal = true;
  }

  closeRejectModal(): void {
    this.showRejectModal = false;
    this.selectedRequest = null;
  }

  confirmReject(): void {
    if (!this.selectedRequest) return;
    
    this.requestService.updateStatus(this.selectedRequest.id, 'REJECTED').subscribe(() => {
      this.successMessage = "Demande refusée.";
      this.loadRequests();
      this.closeRejectModal();
      setTimeout(() => this.successMessage = null, 3000);
    });
  }

  goToChat(req: DriverRequest): void {
    this.router.navigate(['/driver/conversations'], { 
      queryParams: { requestId: req.id, clientId: 'client_id_mock' } 
    });
  }

  goToTrips(req: DriverRequest): void {
    this.router.navigate(['/driver/trips'], { queryParams: { requestId: req.id } });
  }

  getStatusLabel(status: string): string {
    const labels: any = {
      'PENDING': 'En attente',
      'ACCEPTED': 'Acceptée',
      'REJECTED': 'Refusée',
      'CANCELLED': 'Annulée'
    };
    return labels[status] || status;
  }

  getStatusClass(status: string): string {
    const classes: any = {
      'PENDING': 'status-pending',
      'ACCEPTED': 'status-accepted',
      'REJECTED': 'status-rejected',
      'CANCELLED': 'status-cancelled'
    };
    return classes[status] || '';
  }
}
