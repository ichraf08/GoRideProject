import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { CompanyService } from '../../../services/company.service';

@Component({
  selector: 'app-company-payments',
  standalone: true,
  imports: [CommonModule, RouterModule, FormsModule],
  templateUrl: './company-payments.component.html',
  styleUrls: ['./company-payments.component.css']
})
export class CompanyPaymentsComponent implements OnInit {
  invoices: any[] = [];
  payments: any[] = [];
  filteredItems: any[] = [];
  
  searchTerm = '';
  filterType = 'ALL';
  sortBy = 'NEWEST';

  stats = {
    totalSpent: 0,
    pendingInvoices: 0,
    paidInvoices: 0,
    refunds: 0
  };

  showInvoiceModal = false;
  showPaymentModal = false;
  showReceiptModal = false;
  showDetailsModal = false;
  
  selectedInvoice: any = null;
  selectedPayment: any = null;

  paymentSettings: any = null;
  companySettings: any = null;
  
  showPinInput = false;
  paymentPin = "";
  pinError = "";

  constructor(private companyService: CompanyService) {}

  ngOnInit(): void {
    this.loadData();
    this.loadPaymentSettings();
    this.loadCompanySettings();
  }

  loadCompanySettings(): void {
    this.companyService.getSettings().subscribe({
      next: (settingsStr) => {
        if (settingsStr && settingsStr !== '{}') {
          this.companySettings = JSON.parse(settingsStr);
        }
      }
    });
  }

  loadPaymentSettings(): void {
    this.paymentSettings = {
      preferredPaymentMethod: "Carte bancaire entreprise",
      methods: [
        { id: "CARD_COMPANY", label: "Carte bancaire entreprise", details: "Visa *** 4455", active: true },
        { id: "BANK_TRANSFER", label: "Virement bancaire", details: "IBAN TN03 224...", active: true },
        { id: "GOCORP_BALANCE", label: "Solde GoCorp", details: "1 250 DT disponibles", active: true }
      ]
    };
  }

  updatePreferredMethod(methodLabel: string): void {
    this.paymentSettings.preferredPaymentMethod = methodLabel;
  }

  loadData(): void {
    this.companyService.getPayments().subscribe({
      next: (payData) => {
        if (payData) {
          this.invoices = (payData.invoices || []).map((i: any) => ({
            id: i.id,
            invoiceNumber: 'FAC-' + i.id,
            serviceTitle: i.description || 'Service de transport',
            amount: i.amount || 0,
            status: i.status || 'PENDING',
            date: i.createdAt ? new Date(i.createdAt).toLocaleDateString() : ''
          }));

          this.payments = (payData.transactions || []).map((p: any) => ({
            id: p.id,
            title: p.description || 'Paiement de service',
            serviceTitle: p.description || 'Service de transport',
            amount: p.amount || 0,
            method: p.type || 'Virement bancaire',
            status: p.status || 'PAID',
            date: p.createdAt ? new Date(p.createdAt).toLocaleDateString() : ''
          }));

          const summary = payData.summary || { totalSpent: 0, pendingInvoices: 0, paidInvoices: 0, refunds: 0 };
          this.stats = {
            totalSpent: summary.totalSpent || 0,
            pendingInvoices: summary.pendingInvoices || 0,
            paidInvoices: summary.paidInvoices || 0,
            refunds: summary.refunds || 0
          };

          this.applyFilters();
        }
      },
      error: (err) => {
        console.error('Erreur de chargement des paiements', err);
      }
    });
  }

  applyFilters(): void {
    let all = [
      ...this.invoices.map(i => ({ ...i, itemType: 'INVOICE' })),
      ...this.payments.map(p => ({ ...p, itemType: 'PAYMENT' }))
    ];

    const q = this.searchTerm.toLowerCase().trim();
    if (q) {
      all = all.filter(item => 
        (item.invoiceNumber || '').toLowerCase().includes(q) ||
        (item.serviceTitle || '').toLowerCase().includes(q) ||
        (item.title || '').toLowerCase().includes(q) ||
        item.status.toLowerCase().includes(q)
      );
    }

    if (this.filterType !== 'ALL') {
      if (this.filterType === 'PENDING') all = all.filter(i => i.itemType === 'INVOICE' && i.status === 'PENDING');
      else if (this.filterType === 'PAID_INVOICES') all = all.filter(i => i.itemType === 'INVOICE' && i.status === 'PAID');
      else if (this.filterType === 'PAYMENTS') all = all.filter(i => i.itemType === 'PAYMENT');
      else if (this.filterType === 'REFUNDS') all = all.filter(i => i.itemType === 'PAYMENT' && i.type === 'REFUND');
    }

    all.sort((a, b) => {
      const dateA = new Date(a.date).getTime();
      const dateB = new Date(b.date).getTime();
      if (this.sortBy === 'NEWEST') return dateB - dateA;
      if (this.sortBy === 'OLDEST') return dateA - dateB;
      if (this.sortBy === 'AMOUNT_ASC') return a.amount - b.amount;
      if (this.sortBy === 'AMOUNT_DESC') return b.amount - a.amount;
      return 0;
    });

    this.filteredItems = all;
  }

  openInvoice(invoice: any): void {
    this.selectedInvoice = invoice;
    this.showInvoiceModal = true;
  }

  openPayModal(invoice: any): void {
    this.selectedInvoice = invoice;
    this.showPaymentModal = true;
  }

  processPayment(method: string): void {
    if (!this.selectedInvoice) return;

    if (this.companySettings?.displayAndSecurity?.paymentPinEnabled) {
      this.showPinInput = true;
      this.showPaymentModal = false;
      return;
    }

    this.executePayment(method);
  }

  verifyPinAndPay(): void {
    if (this.paymentPin === "1234") {
      this.executePayment(this.paymentSettings?.preferredPaymentMethod || "Carte");
      this.showPinInput = false;
      this.paymentPin = "";
      this.pinError = "";
    } else {
      this.pinError = "Code PIN incorrect (Demo: 1234)";
    }
  }

  executePayment(method: string): void {
    if (!this.selectedInvoice) return;

    this.selectedInvoice.status = 'PAID';
    const invoiceIndex = this.invoices.findIndex(i => i.id === this.selectedInvoice.id);
    if (invoiceIndex > -1) this.invoices[invoiceIndex] = this.selectedInvoice;

    const newPayment = {
      id: 'PAY-' + Date.now(),
      title: 'Paiement ' + this.selectedInvoice.invoiceNumber,
      serviceTitle: this.selectedInvoice.serviceTitle,
      amount: this.selectedInvoice.amount,
      method: method,
      status: 'PAID',
      date: new Date().toISOString()
    };
    this.payments.unshift(newPayment);

    this.stats.totalSpent += this.selectedInvoice.amount;
    this.stats.pendingInvoices = Math.max(0, this.stats.pendingInvoices - 1);
    this.stats.paidInvoices += 1;

    this.applyFilters();
    this.showPaymentModal = false;
    this.selectedInvoice = null;
  }

  openDetails(payment: any): void {
    this.selectedPayment = payment;
    this.showDetailsModal = true;
  }

  openReceipt(payment: any): void {
    this.selectedPayment = payment;
    this.showReceiptModal = true;
  }

  closeModals(): void {
    this.showInvoiceModal = false;
    this.showPaymentModal = false;
    this.showDetailsModal = false;
    this.showReceiptModal = false;
    this.selectedInvoice = null;
    this.selectedPayment = null;
  }
}
