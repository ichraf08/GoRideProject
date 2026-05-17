import { Component, OnInit } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { HttpClient } from '@angular/common/http';
import { environment } from 'src/environments/environment';

@Component({
  selector: 'app-admin-payments',
  templateUrl: './payments.component.html',
  styleUrls: ['./payments.component.css']
})
export class PaymentsComponent implements OnInit {
  activeTab: 'transactions' | 'invoices' | 'refunds' | 'commissions' = 'transactions';
  
  transactions: any[] = [];
  invoices: any[] = [];
  
  filteredTransactions: any[] = [];
  filteredInvoices: any[] = [];
  
  searchTerm: string = '';
  transactionFilter: string = 'ALL';
  invoiceFilter: string = 'ALL';
  currentSort: string = 'NEWEST';
  
  serviceFilterId: string | null = null;

  stats = {
    totalEncashed: 0,
    successCount: 0,
    pendingInvoices: 0,
    refundsCount: 0,
    totalCommissions: 0,
    failedCount: 0
  };

  selectedPayment: any = null;
  selectedInvoice: any = null;
  showPaymentModal: boolean = false;
  showInvoiceModal: boolean = false;
  activeDropdownId: string | null = null;

  constructor(
    private route: ActivatedRoute, 
    private router: Router,
    private http: HttpClient
  ) {}

  ngOnInit(): void {
    this.loadData();
    
    this.route.queryParams.subscribe(params => {
      if (params['tab']) {
        this.activeTab = params['tab'] as any;
      }
      if (params['serviceId']) {
        this.serviceFilterId = params['serviceId'];
        this.searchTerm = params['serviceId'];
      }
      this.applyFilters();
    });
  }

  loadData(): void {
    this.http.get<any[]>(`${environment.apiUrl}/admin/payments`).subscribe({
      next: (data) => {
        this.transactions = (data || []).map(t => {
          t.payerName = t.user ? ((t.user.firstName || '') + ' ' + (t.user.lastName || '')) : 'Client GoRide';
          t.receiverName = 'Chauffeur / Plateforme';
          t.serviceLabel = t.title || 'Course';
          t.commission = t.amount * 0.1;
          t.netAmount = t.amount * 0.9;
          t.method = 'CARD';
          t.date = t.createdAt || new Date().toISOString();
          return t;
        });
        this.calculateStats();
        this.applyFilters();
      },
      error: (err) => console.error('Error loading payments:', err)
    });

    this.http.get<any>(`${environment.apiUrl}/admin/payments/stats`).subscribe({
      next: (statsData) => {
        if (statsData) {
          this.stats = {
            totalEncashed: statsData.totalCollected || 0,
            successCount: statsData.successfulCount || 0,
            pendingInvoices: statsData.pendingInvoices || 0,
            refundsCount: statsData.refundCount || 0,
            totalCommissions: statsData.commissionTotal || 0,
            failedCount: statsData.failedCount || 0
          };
        }
      },
      error: (err) => {
        console.error('Error loading payment stats', err);
        // Fallback to 0 if error
        this.stats = {
          totalEncashed: 0,
          successCount: 0,
          pendingInvoices: 0,
          refundsCount: 0,
          totalCommissions: 0,
          failedCount: 0
        };
      }
    });

    this.invoices = [];
  }

  calculateStats(): void {
    // Stats are now purely loaded from the backend (/api/admin/payments/stats)
    // Removed local calculation to avoid discrepancies and fake data artifacts.
  }

  switchTab(tab: any): void {
    this.activeTab = tab;
    this.applyFilters();
  }

  applyFilters(): void {
    this.filterTransactions();
    this.filterInvoices();
  }

  filterTransactions(): void {
    let result = [...this.transactions];
    
    // Status Filter
    if (this.transactionFilter === 'PAID') result = result.filter(t => t.status === 'PAID');
    else if (this.transactionFilter === 'PENDING') result = result.filter(t => t.status === 'PENDING');
    else if (this.transactionFilter === 'FAILED') result = result.filter(t => t.status === 'FAILED');
    else if (this.transactionFilter === 'REFUNDED') result = result.filter(t => t.type === 'REFUND');
    
    // Role Filter (Custom logic for the demo)
    else if (this.transactionFilter === 'COMPANY') result = result.filter(t => t.type === 'COMPANY_PAYMENT' || t.payerName.includes('SARL') || t.payerName.includes('Banque') || t.payerName.includes('Hôtel'));
    else if (this.transactionFilter === 'PASSENGER') result = result.filter(t => t.type === 'PASSENGER_PAYMENT');
    else if (this.transactionFilter === 'DRIVER') result = result.filter(t => t.type === 'DRIVER_PAYOUT' || t.receiverName.includes('Ahmed'));

    // Search
    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase();
      result = result.filter(t => 
        t.payerName.toLowerCase().includes(term) ||
        t.receiverName.toLowerCase().includes(term) ||
        t.serviceLabel.toLowerCase().includes(term) ||
        t.id.toLowerCase().includes(term) ||
        (t.relatedServiceId && t.relatedServiceId.toLowerCase().includes(term)) ||
        (t.invoiceId && t.invoiceId.toLowerCase().includes(term))
      );
    }

    // Sort
    this.sortData(result, 'transactions');
  }

  filterInvoices(): void {
    let result = [...this.invoices];
    
    if (this.invoiceFilter !== 'ALL') {
      result = result.filter(i => i.status === this.invoiceFilter);
    }

    if (this.searchTerm.trim()) {
      const term = this.searchTerm.toLowerCase();
      result = result.filter(i => 
        i.invoiceNumber.toLowerCase().includes(term) ||
        i.clientName.toLowerCase().includes(term) ||
        i.serviceLabel.toLowerCase().includes(term) ||
        (i.relatedServiceId && i.relatedServiceId.toLowerCase().includes(term))
      );
    }

    this.sortData(result, 'invoices');
  }

  sortData(data: any[], type: 'transactions' | 'invoices'): void {
    if (this.currentSort === 'NEWEST') {
      data.sort((a, b) => new Date(b.date || b.issueDate).getTime() - new Date(a.date || a.issueDate).getTime());
    } else if (this.currentSort === 'OLDEST') {
      data.sort((a, b) => new Date(a.date || a.issueDate).getTime() - new Date(b.date || b.issueDate).getTime());
    } else if (this.currentSort === 'AMOUNT_DESC') {
      data.sort((a, b) => (b.amount || b.total) - (a.amount || a.total));
    } else if (this.currentSort === 'AMOUNT_ASC') {
      data.sort((a, b) => (a.amount || a.total) - (b.amount || b.total));
    }

    if (type === 'transactions') this.filteredTransactions = data;
    else this.filteredInvoices = data;
  }

  clearServiceFilter(): void {
    this.serviceFilterId = null;
    this.searchTerm = '';
    this.applyFilters();
    // Update URL without reloading
    this.router.navigate([], { queryParams: { serviceId: null, tab: this.activeTab }, queryParamsHandling: 'merge' });
  }

  // Labels
  getTypeLabel(type: string): string {
    const labels: any = {
      'PASSENGER_PAYMENT': 'Paiement passager',
      'TENANT_PAYMENT': 'Paiement locataire',
      'COMPANY_PAYMENT': 'Paiement entreprise',
      'DRIVER_PAYOUT': 'Versement chauffeur',
      'OWNER_PAYOUT': 'Versement propriétaire',
      'GORIDE_COMMISSION': 'Commission GoRide',
      'REFUND': 'Remboursement'
    };
    return labels[type] || 'Transaction';
  }

  getStatusLabel(status: string): string {
    const labels: any = {
      'PAID': 'Payé',
      'PENDING': 'En attente',
      'FAILED': 'Échoué',
      'REFUNDED': 'Remboursé',
      'CANCELLED': 'Annulé',
      'OVERDUE': 'En retard'
    };
    return labels[status] || status;
  }

  getMethodLabel(method: string): string {
    const labels: any = {
      'CARD': 'Carte Bancaire',
      'CASH': 'Espèces',
      'BANK_TRANSFER': 'Virement',
      'GORIDE_WALLET': 'Portefeuille'
    };
    return labels[method] || method;
  }

  getStatusClass(status: string): string {
    if (status === 'PAID') return 'bg-success-soft text-success';
    if (status === 'PENDING') return 'bg-warning-soft text-warning';
    if (status === 'FAILED' || status === 'OVERDUE') return 'bg-danger-soft text-danger';
    if (status === 'REFUNDED') return 'bg-info-soft text-info';
    if (status === 'CANCELLED') return 'bg-light text-muted';
    return 'bg-light';
  }

  // Modals
  openPaymentDetails(payment: any): void {
    this.selectedPayment = { ...payment };
    this.showPaymentModal = true;
  }

  closePaymentModal(): void {
    this.showPaymentModal = false;
    this.selectedPayment = null;
  }

  openInvoiceDetails(invoice: any): void {
    this.selectedInvoice = { ...invoice };
    this.showInvoiceModal = true;
  }

  closeInvoiceModal(): void {
    this.showInvoiceModal = false;
    this.selectedInvoice = null;
  }

  toggleDropdown(id: string, event: Event): void {
    event.stopPropagation();
    this.activeDropdownId = this.activeDropdownId === id ? null : id;
  }

  closeDropdowns(): void {
    this.activeDropdownId = null;
  }

  // Actions
  markAsPaid(item: any, type: 'payment' | 'invoice'): void {
    if (confirm('Marquer comme payé ? Cette action est irréversible.')) {
      if (type === 'payment') {
        const idx = this.transactions.findIndex(t => t.id === item.id);
        if (idx !== -1) {
          this.transactions[idx].status = 'PAID';
          // Also sync with invoice if exists
          if (item.invoiceId) {
            const invIdx = this.invoices.findIndex(i => i.invoiceNumber === item.invoiceId);
            if (invIdx !== -1) this.invoices[invIdx].status = 'PAID';
          }
        }
      } else {
        const idx = this.invoices.findIndex(i => i.id === item.id);
        if (idx !== -1) {
          this.invoices[idx].status = 'PAID';
          // Also sync with payment if exists
          const trxIdx = this.transactions.findIndex(t => t.invoiceId === item.invoiceNumber);
          if (trxIdx !== -1) this.transactions[trxIdx].status = 'PAID';
        }
      }
      this.saveAndRefresh();
    }
  }

  cancelPayment(payment: any): void {
    if (confirm('Annuler ce paiement ?')) {
      const idx = this.transactions.findIndex(t => t.id === payment.id);
      if (idx !== -1) {
        this.transactions[idx].status = 'CANCELLED';
        this.saveAndRefresh();
      }
    }
  }

  saveAndRefresh(): void {
    localStorage.setItem('admin_payments', JSON.stringify(this.transactions));
    localStorage.setItem('admin_invoices', JSON.stringify(this.invoices));
    this.loadData();
    this.applyFilters();
    this.closePaymentModal();
    this.closeInvoiceModal();
  }

  printInvoice(): void {
    window.print();
  }

  goToService(id: string): void {
    this.router.navigate(['/admin/services'], { queryParams: { searchTerm: id } });
  }

  goToSupport(id: string): void {
    this.router.navigate(['/admin/support'], { queryParams: { serviceId: id } });
  }
}
