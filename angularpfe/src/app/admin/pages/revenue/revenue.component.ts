import { Component, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-admin-revenue',
  templateUrl: './revenue.component.html',
  styleUrls: ['./revenue.component.css']
})
export class RevenueComponent implements OnInit {
  payments: any[] = [];
  recentRevenue: any[] = [];
  topPartners: any[] = [];
  
  stats = {
    totalCA: 0,
    commissions: 0,
    netPartners: 0,
    successPayments: 0,
    pendingPayments: 0,
    growth: 0
  };

  monthlyData: any[] = [];
  serviceBreakdown: any[] = [];

  selectedPartner: any = null;
  selectedRevenue: any = null;
  showPartnerModal: boolean = false;
  showRevenueModal: boolean = false;

  constructor(private router: Router, private http: HttpClient) {}

  ngOnInit(): void {
    this.loadData();
  }

  loadData(): void {
    this.http.get<any[]>(`${environment.apiUrl}/admin/payments`).subscribe({
      next: (data) => {
        this.payments = (data || []).map(t => {
          t.payerName = t.user ? ((t.user.firstName || '') + ' ' + (t.user.lastName || '')) : 'Client GoRide';
          t.receiverName = 'Chauffeur / Plateforme';
          t.serviceLabel = t.title || 'Course';
          t.commission = t.amount * 0.1;
          t.netAmount = t.amount * 0.9;
          t.method = 'CARD';
          t.date = t.createdAt || new Date().toISOString();
          return t;
        });

        this.recentRevenue = this.payments.slice(0, 6);
        this.calculateFinancials();
      },
      error: (err) => console.error('Error loading payments for revenue:', err)
    });

    this.topPartners = [];
  }

  calculateFinancials(): void {
    const paid = this.payments.filter(p => p.status === 'COMPLETED' || p.status === 'PAID');
    const pending = this.payments.filter(p => p.status === 'PENDING');
    
    const totalPaid = paid.reduce((acc, p) => acc + p.amount, 0);
    const totalComm = paid.reduce((acc, p) => acc + (p.commission || 0), 0);

    this.stats = {
      totalCA: totalPaid,
      commissions: totalComm,
      netPartners: totalPaid - totalComm,
      successPayments: paid.length,
      pendingPayments: pending.length,
      growth: 0
    };

    this.serviceBreakdown = [
      { name: 'Courses passagers', amount: totalPaid, count: paid.length, commission: totalComm, percentage: 100 }
    ];
  }

  // Modals
  openPartnerDetails(partner: any): void {
    this.selectedPartner = partner;
    this.showPartnerModal = true;
  }

  closePartnerModal(): void {
    this.showPartnerModal = false;
    this.selectedPartner = null;
  }

  openRevenueDetails(revenue: any): void {
    this.selectedRevenue = revenue;
    this.showRevenueModal = true;
  }

  closeRevenueModal(): void {
    this.showRevenueModal = false;
    this.selectedRevenue = null;
  }

  // Redirections
  goToPayments(partnerName?: string): void {
    const queryParams: any = {};
    if (partnerName) queryParams.searchTerm = partnerName;
    this.router.navigate(['/admin/payments'], { queryParams });
  }

  goToServices(partnerName?: string): void {
    const queryParams: any = {};
    if (partnerName) queryParams.searchTerm = partnerName;
    this.router.navigate(['/admin/services'], { queryParams });
  }

  goToInvoices(): void {
    this.router.navigate(['/admin/payments'], { queryParams: { tab: 'invoices' } });
  }

  exportReport(): void {
    alert('Rapport financier prêt pour impression');
    window.print();
  }

  // Helpers
  getTypeLabel(type: string): string {
    const labels: any = {
      'PASSENGER_PAYMENT': 'Course passager',
      'COMPANY_PAYMENT': 'Paiement entreprise',
      'TENANT_PAYMENT': 'Location véhicule',
      'REFUND': 'Remboursement',
      'DRIVER_PAYOUT': 'Versement chauffeur',
      'OWNER_PAYOUT': 'Versement propriétaire'
    };
    return labels[type] || 'Transaction';
  }

  getStatusClass(status: string): string {
    if (status === 'PAID') return 'bg-success-soft text-success';
    if (status === 'PENDING') return 'bg-warning-soft text-warning';
    if (status === 'REFUNDED') return 'bg-danger-soft text-danger';
    return 'bg-light';
  }
}
