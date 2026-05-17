import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule } from '@angular/router';
import { AuthService } from '../../../auth/auth.service';
import { PaymentService } from '../../../services/payment.service';

export interface Transaction {
  id: string;
  type: "PAYMENT" | "REFUND" | "SHARED_RIDE_PAYMENT" | "WALLET_TOPUP";
  title: string;
  description: string;
  rideId?: string;
  amount: number;
  method: string;
  status: 'PAID' | 'PENDING' | 'REFUNDED' | 'FAILED';
  date: string;
  route?: string;
  driverName?: string;
  receiptNumber: string;
}

@Component({
  selector: 'app-payments',
  standalone: true,
  imports: [CommonModule, FormsModule, RouterModule],
  templateUrl: './payments.component.html',
  styleUrls: ['./payments.component.css']
})
export class PaymentsComponent implements OnInit {
  transactions: Transaction[] = [];
  filteredTransactions: Transaction[] = [];
  
  // Financial Summary
  totalSpent = 0;
  totalPayments = 0;
  totalRefunds = 0;
  walletBalance = 0;
  loyaltyPoints = 0;
  couponsAvailable = 0;

  // Search & Filters
  searchTerm: string = '';
  activeTypeFilter: string = 'ALL';
  activeStatusFilter: string = 'ALL';
  activeMethodFilter: string = 'ALL';
  sortOrder: string = 'RECENT';

  // Modals
  selectedTransaction: Transaction | null = null;
  showDetailsModal = false;
  showReceiptModal = false;
  showRechargeModal = false;
  showBenefitsModal = false;

  // Recharge form
  rechargeAmount: number = 0;
  rechargeMethod: string = 'Carte bancaire';

  userName: string = 'Passager';

  constructor(
    private authService: AuthService,
    private paymentService: PaymentService
  ) {}

  ngOnInit(): void {
    const user = this.authService.getCurrentUser();
    if (user) {
      this.userName = `${user.firstName} ${user.lastName}`;
    }
    this.loadData();
  }

  loadData(): void {
    this.paymentService.getSummary().subscribe({
      next: (summary) => {
        if (summary) {
          this.totalSpent = summary.totalSpent || 0;
          this.totalRefunds = summary.refunds || 0;
          this.walletBalance = summary.gorideBalance || 0;
          this.totalPayments = summary.monthlyTransactionsCount || 0;
        }
      },
      error: (err) => console.error('Error fetching payment summary', err)
    });

    this.paymentService.getTransactions().subscribe({
      next: (txs) => {
        this.transactions = (txs || []).map((t: any) => ({
          id: String(t.id),
          type: this.mapTransactionType(t.type),
          title: t.details || 'Paiement GoRide',
          description: t.details || 'Transaction réalisée sur GoRide',
          rideId: t.relatedReservationId ? String(t.relatedReservationId) : undefined,
          amount: t.amount || 0,
          method: t.method || 'Carte bancaire',
          status: this.mapTransactionStatus(t.status),
          date: t.date || new Date().toISOString(),
          route: t.relatedVehicleName || 'Course GoRide',
          driverName: t.relatedVehicleName ? 'Chauffeur' : undefined,
          receiptNumber: t.transactionId || 'REC-' + Math.floor(100000 + Math.random() * 900000)
        }));
        this.calculateStats();
        this.applyFilters();
      },
      error: (err) => console.error('Error fetching transactions', err)
    });
  }

  private mapTransactionType(type: string): any {
    const t = (type || '').toUpperCase();
    if (t === 'REFUND') return 'REFUND';
    if (t === 'WALLET_TOPUP' || t === 'TOPUP') return 'WALLET_TOPUP';
    if (t === 'SHARED_RIDE_PAYMENT' || t === 'SHARED') return 'SHARED_RIDE_PAYMENT';
    return 'PAYMENT';
  }

  private mapTransactionStatus(status: string): any {
    const s = (status || '').toUpperCase();
    if (s === 'REFUNDED') return 'REFUNDED';
    if (s === 'PENDING') return 'PENDING';
    if (s === 'FAILED') return 'FAILED';
    return 'PAID';
  }

  syncPayments(current: Transaction[]): Transaction[] {
    return current;
  }

  getMockTransactions(): Transaction[] {
    return [];
  }

  calculateStats(): void {
    this.totalSpent = this.transactions
      .filter(t => t.status === 'PAID' && (t.type === 'PAYMENT' || t.type === 'SHARED_RIDE_PAYMENT'))
      .reduce((sum, t) => sum + t.amount, 0);
    
    this.totalPayments = this.transactions.filter(t => t.type === 'PAYMENT' || t.type === 'SHARED_RIDE_PAYMENT').length;
    this.totalRefunds = this.transactions.filter(t => t.status === 'REFUNDED').reduce((sum, t) => sum + t.amount, 0);
  }

  applyFilters(): void {
    let result = [...this.transactions];

    // Search
    if (this.searchTerm) {
      const q = this.searchTerm.toLowerCase();
      result = result.filter(t => 
        t.title.toLowerCase().includes(q) || 
        t.description.toLowerCase().includes(q) ||
        (t.route || '').toLowerCase().includes(q) ||
        (t.driverName || '').toLowerCase().includes(q) ||
        t.method.toLowerCase().includes(q) ||
        t.status.toLowerCase().includes(q) ||
        t.amount.toString().includes(q)
      );
    }

    // Filters
    if (this.activeTypeFilter !== 'ALL') result = result.filter(t => t.type === this.activeTypeFilter);
    if (this.activeStatusFilter !== 'ALL') result = result.filter(t => t.status === this.activeStatusFilter);
    if (this.activeMethodFilter !== 'ALL') result = result.filter(t => t.method === this.activeMethodFilter);

    // Sort
    result.sort((a, b) => {
      if (this.sortOrder === 'RECENT') return new Date(b.date).getTime() - new Date(a.date).getTime();
      if (this.sortOrder === 'OLDEST') return new Date(a.date).getTime() - new Date(b.date).getTime();
      if (this.sortOrder === 'AMOUNT_ASC') return a.amount - b.amount;
      if (this.sortOrder === 'AMOUNT_DESC') return b.amount - a.amount;
      return 0;
    });

    this.filteredTransactions = result;
  }

  openDetails(t: Transaction): void {
    this.selectedTransaction = t;
    this.showDetailsModal = true;
  }

  openReceipt(t: Transaction): void {
    this.selectedTransaction = t;
    this.showReceiptModal = true;
  }

  confirmRecharge(): void {
    if (this.rechargeAmount <= 0) return;

    const newTrans: Transaction = {
      id: 'TOPUP-' + Date.now(),
      type: 'WALLET_TOPUP',
      title: 'Recharge solde GoRide',
      description: 'Recharge portefeuille GoRide via ' + this.rechargeMethod,
      amount: this.rechargeAmount,
      method: this.rechargeMethod,
      status: 'PAID',
      date: new Date().toISOString(),
      receiptNumber: 'REC-' + Math.floor(100000 + Math.random() * 900000)
    };

    this.transactions.unshift(newTrans);
    this.walletBalance += this.rechargeAmount;
    this.saveToStorage();
    this.calculateStats();
    this.applyFilters();
    this.showRechargeModal = false;
    this.rechargeAmount = 0;
    alert('Votre solde a été rechargé avec succès !');
  }

  saveToStorage(): void {
    localStorage.setItem('client_payments', JSON.stringify(this.transactions));
    localStorage.setItem('goride_wallet_balance', this.walletBalance.toString());
  }

  printReceipt(): void {
    window.print();
  }

  downloadReceipt(): void {
    alert('Téléchargement du reçu simulé pour la démo.');
  }

  getStatusLabel(status: string): string {
    switch(status) {
      case 'PAID': return 'Payé';
      case 'PENDING': return 'En attente';
      case 'REFUNDED': return 'Remboursé';
      case 'FAILED': return 'Échoué';
      default: return status;
    }
  }

  getIcon(type: string): string {
    switch(type) {
      case 'PAYMENT': return 'ion-md-car';
      case 'SHARED_RIDE_PAYMENT': return 'ion-md-people';
      case 'REFUND': return 'ion-md-refresh';
      case 'WALLET_TOPUP': return 'ion-md-wallet';
      default: return 'ion-md-cash';
    }
  }
}
