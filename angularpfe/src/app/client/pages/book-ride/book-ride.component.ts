import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RouterModule, Router } from '@angular/router';
import { TripService } from '../../../services/trip.service';
import { BookingDTO } from '../../../models/trip.model';

interface Trip {
  id: string;
  departureCity: string;
  departureAddress: string;
  arrivalCity: string;
  arrivalAddress: string;
  date: string;
  time: string;
  driverId: string;
  driverName: string;
  driverRating: number;
  driverTripsCount: number;
  vehicleName: string;
  availableSeats: number;
  totalSeats: number;
  pricePerSeat: number;
  luggageAllowed: boolean;
  petsAllowed: boolean;
  comment?: string;
  status: string;
}

@Component({
  selector: 'app-book-ride',
  template: `
<div class="available-rides-page">
  <!-- Header Section -->
  <div class="page-header mb-5 animate__animated animate__fadeInDown">
    <h1 class="display-5 fw-bold text-dark">Explorer les trajets</h1>
    <p class="lead text-muted">Parcourez les trajets collaboratifs proposés par les chauffeurs et réservez votre place.</p>
  </div>

  <!-- Success Alert -->
  <div class="alert alert-success border-0 shadow-sm rounded-4 p-4 mb-4 animate__animated animate__bounceIn" *ngIf="successMessage">
    <div class="d-flex align-items-center justify-content-between">
      <div class="d-flex align-items-center">
        <div class="icon-circle bg-success text-white me-3">
          <i class="ion-md-checkmark"></i>
        </div>
        <div>
          <h5 class="mb-0 fw-bold">Réservation confirmée !</h5>
          <p class="mb-0 opacity-75">Votre place a été réservée avec succès.</p>
        </div>
      </div>
      <div class="d-flex gap-2">
        <button class="btn btn-dark rounded-pill px-4" routerLink="/client/reservations">Mes trajets</button>
        <button class="btn btn-outline-dark rounded-pill" (click)="successMessage = false">Fermer</button>
      </div>
    </div>
  </div>

  <!-- Search & Filters Card -->
  <section class="filters-card card border-0 shadow-sm rounded-4 p-4 mb-5">
    <div class="row g-4">
      <!-- Search Input -->
      <div class="col-12">
        <div class="search-box">
          <i class="ion-md-search"></i>
          <input 
            type="text" 
            [(ngModel)]="searchQuery" 
            (input)="applyFilters()"
            placeholder="Rechercher par ville, adresse, chauffeur ou véhicule..."
            class="form-control-lg border-0 bg-light w-100 ps-5 rounded-4">
        </div>
      </div>

      <!-- Quick Filters -->
      <div class="col-md-3">
        <label class="form-label fw-bold text-muted small text-uppercase">Période</label>
        <select class="form-select border-0 bg-light rounded-4 p-3 fw-bold" [(ngModel)]="filters.date" (change)="applyFilters()">
          <option value="all">Tous les trajets</option>
          <option value="today">Aujourd'hui</option>
          <option value="tomorrow">Demain</option>
          <option value="week">Cette semaine</option>
        </select>
      </div>

      <div class="col-md-3">
        <label class="form-label fw-bold text-muted small text-uppercase">Prix Max</label>
        <select class="form-select border-0 bg-light rounded-4 p-3 fw-bold" [(ngModel)]="filters.price" (change)="applyFilters()">
          <option value="all">Tous les prix</option>
          <option value="under10">Moins de 10 DT</option>
          <option value="10to20">10 à 20 DT</option>
          <option value="above20">Plus de 20 DT</option>
        </select>
      </div>

      <div class="col-md-3">
        <label class="form-label fw-bold text-muted small text-uppercase">Places</label>
        <select class="form-select border-0 bg-light rounded-4 p-3 fw-bold" [(ngModel)]="filters.seats" (change)="applyFilters()">
          <option value="1">1 place mini</option>
          <option value="2">2 places mini</option>
          <option value="3">3 places mini</option>
        </select>
      </div>

      <div class="col-md-3">
        <label class="form-label fw-bold text-muted small text-uppercase">Tri</label>
        <select class="form-select border-0 bg-light rounded-4 p-3 fw-bold" [(ngModel)]="sortBy" (change)="applyFilters()">
          <option value="recent">Plus récents</option>
          <option value="price-asc">Prix croissant</option>
          <option value="price-desc">Prix décroissant</option>
          <option value="rating">Meilleure note</option>
        </select>
      </div>

      <!-- Feature Toggles -->
      <div class="col-12 d-flex gap-3 mt-2">
        <button class="btn btn-light rounded-pill px-4 py-2 fw-bold" 
                [class.btn-primary]="filters.luggage" 
                (click)="toggleFilter('luggage')">
          <i class="ion-md-briefcase me-2"></i>Bagages autorisés
        </button>
        <button class="btn btn-light rounded-pill px-4 py-2 fw-bold" 
                [class.btn-primary]="filters.pets" 
                (click)="toggleFilter('pets')">
          <i class="ion-md-paw me-2"></i>Animaux autorisés
        </button>
        <button class="btn btn-link text-muted ms-auto" (click)="resetFilters()">Réinitialiser</button>
      </div>
    </div>
  </section>

  <!-- Trips Grid -->
  <main class="row g-4" *ngIf="filteredTrips.length > 0; else emptyState">
    <div class="col-xl-4 col-md-6 animate__animated animate__fadeInUp" *ngFor="let t of filteredTrips; let i = index" [style.animation-delay]="i * 0.1 + 's'">
      <div class="trip-card card h-100 border-0 shadow-sm rounded-5 overflow-hidden">
        <!-- Card Header -->
        <div class="card-header bg-white p-4 border-0 pb-0">
          <div class="d-flex justify-content-between align-items-start">
            <div class="d-flex align-items-center">
              <div class="driver-avatar rounded-4 shadow-sm me-3 text-white fw-bold d-flex align-items-center justify-content-center">
                {{ t.driverName?.charAt(0) }}
              </div>
              <div>
                <h6 class="mb-0 fw-bold text-dark">{{ t.driverName }}</h6>
                <div class="small text-warning">
                  <i class="ion-md-star"></i> {{ t.driverRating }} 
                  <span class="text-muted ms-1">({{ t.driverTripsCount }} courses)</span>
                </div>
              </div>
            </div>
            <div class="price-tag bg-primary-soft text-primary px-3 py-2 rounded-4 fw-bold">
              {{ t.pricePerSeat }} DT <small class="text-muted">/place</small>
            </div>
          </div>
        </div>

        <!-- Card Body -->
        <div class="card-body p-4">
          <!-- Route -->
          <div class="route-display mb-4">
            <div class="route-step mb-3">
              <span class="dot-start"></span>
              <div>
                <div class="city-name fw-bold text-dark">{{ t.departureCity }}</div>
                <div class="address-name small text-muted">{{ t.departureAddress }}</div>
              </div>
            </div>
            <div class="route-line"></div>
            <div class="route-step">
              <span class="dot-end"></span>
              <div>
                <div class="city-name fw-bold text-dark">{{ t.arrivalCity }}</div>
                <div class="address-name small text-muted">{{ t.arrivalAddress }}</div>
              </div>
            </div>
          </div>

          <!-- Trip Meta -->
          <div class="d-flex flex-wrap gap-2 mb-4">
            <div class="meta-pill">
              <i class="ion-md-calendar"></i> {{ formatDate(t.date) }} {{ t.time }}
            </div>
            <div class="meta-pill">
              <i class="ion-md-car"></i> {{ t.vehicleName }}
            </div>
            <div class="meta-pill" [class.text-danger]="t.availableSeats === 1">
              <i class="ion-md-people"></i> {{ t.availableSeats }} / {{ t.totalSeats }} places
            </div>
          </div>

          <!-- Comment -->
          <p class="text-muted small italic mb-4" *ngIf="t.comment">
            "{{ t.comment }}"
          </p>
        </div>

        <!-- Card Footer -->
        <div class="card-footer bg-white p-4 pt-0 border-0">
          <div class="row g-2">
            <div class="col-5">
              <button class="btn btn-light w-100 py-3 rounded-4 fw-bold" (click)="openDetails(t)">Détails</button>
            </div>
            <div class="col-7">
              <button class="btn btn-primary w-100 py-3 rounded-4 fw-bold shadow" (click)="openBooking(t)">Réserver</button>
            </div>
          </div>
        </div>
      </div>
    </div>
  </main>

  <!-- Empty State -->
  <ng-template #emptyState>
    <div class="text-center py-5 mt-5">
      <div class="mb-4 opacity-25">
        <i class="ion-md-car-outline" style="font-size: 8rem;"></i>
      </div>
      <h2 class="fw-bold text-dark">Aucun trajet disponible</h2>
      <p class="text-muted">Nous n'avons trouvé aucun trajet correspondant à vos critères.</p>
      <button class="btn btn-primary rounded-pill px-5 mt-3" (click)="resetFilters()">Réinitialiser les filtres</button>
    </div>
  </ng-template>

  <!-- DETAILS MODAL -->
  <div class="modal-overlay" *ngIf="showDetailsModal && selectedTrip" (click)="closeDetails()">
    <div class="modal-card animate__animated animate__zoomIn" (click)="$event.stopPropagation()">
      <div class="p-4 border-bottom d-flex justify-content-between align-items-center">
        <h4 class="mb-0 fw-bold">Détails du trajet</h4>
        <button class="btn-close-circle" (click)="closeDetails()"><i class="ion-md-close"></i></button>
      </div>
      <div class="modal-body p-4">
        <!-- Driver Profile -->
        <div class="d-flex align-items-center p-3 bg-light rounded-4 mb-4">
          <div class="driver-avatar large rounded-4 me-3 text-white fw-bold d-flex align-items-center justify-content-center">
            {{ selectedTrip?.driverName?.charAt(0) }}
          </div>
          <div>
            <h5 class="mb-0 fw-bold">{{ selectedTrip?.driverName }}</h5>
            <div class="text-warning small"><i class="ion-md-star"></i> {{ selectedTrip?.driverRating }} ({{ selectedTrip?.driverTripsCount }} trajets)</div>
          </div>
        </div>

        <div class="row g-4 mb-4">
          <div class="col-12">
            <div class="p-3 border rounded-4 bg-light">
              <div class="mb-3">
                <span class="badge bg-success mb-2">DÉPART</span>
                <div class="fw-bold fs-5">{{ selectedTrip?.departureCity }}</div>
                <div class="text-muted">{{ selectedTrip?.departureAddress }}</div>
              </div>
              <div>
                <span class="badge bg-danger mb-2">ARRIVÉE</span>
                <div class="fw-bold fs-5">{{ selectedTrip?.arrivalCity }}</div>
                <div class="text-muted">{{ selectedTrip?.arrivalAddress }}</div>
              </div>
            </div>
          </div>
          <div class="col-6">
            <label class="text-muted small d-block mb-1">DATE & HEURE</label>
            <div class="fw-bold"><i class="ion-md-time me-2 text-primary"></i>{{ formatDate(selectedTrip?.date || '') }} à {{ selectedTrip?.time }}</div>
          </div>
          <div class="col-6">
            <label class="text-muted small d-block mb-1">VÉHICULE</label>
            <div class="fw-bold"><i class="ion-md-car me-2 text-primary"></i>{{ selectedTrip?.vehicleName }}</div>
          </div>
          <div class="col-6">
            <label class="text-muted small d-block mb-1">PLACES RESTANTES</label>
            <div class="fw-bold"><i class="ion-md-people me-2 text-primary"></i>{{ selectedTrip?.availableSeats }} places</div>
          </div>
          <div class="col-6">
            <label class="text-muted small d-block mb-1">PRIX UNITAIRE</label>
            <div class="fw-bold text-primary fs-5">{{ selectedTrip?.pricePerSeat }} DT</div>
          </div>
        </div>

        <div class="options-grid mb-4">
          <div class="option-pill" [class.active]="selectedTrip?.luggageAllowed">
            <i class="ion-md-briefcase"></i> Bagages
          </div>
          <div class="option-pill" [class.active]="selectedTrip?.petsAllowed">
            <i class="ion-md-paw"></i> Animaux
          </div>
        </div>

        <div class="p-3 bg-warning-soft rounded-4 border-start border-warning border-4 italic" *ngIf="selectedTrip?.comment">
          "{{ selectedTrip?.comment }}"
        </div>
      </div>
      <div class="modal-footer p-4 border-top">
        <button class="btn btn-primary w-100 py-3 rounded-4 fw-bold shadow" (click)="openBooking(selectedTrip!)">Réserver maintenant</button>
      </div>
    </div>
  </div>

  <!-- BOOKING MODAL -->
  <div class="modal-overlay" *ngIf="showBookingModal && selectedTrip" (click)="closeBooking()">
    <div class="modal-card mini animate__animated animate__fadeInUp" (click)="$event.stopPropagation()">
      <div class="p-4 border-bottom text-center">
        <h4 class="mb-0 fw-bold">Réserver votre place</h4>
      </div>
      <div class="modal-body p-4 text-center">
        <div class="mb-4">
          <p class="text-muted mb-1">{{ selectedTrip?.departureCity }} → {{ selectedTrip?.arrivalCity }}</p>
          <div class="fw-bold fs-5 text-dark">{{ formatDate(selectedTrip?.date || '') }} à {{ selectedTrip?.time }}</div>
        </div>

        <div class="seat-selector mb-4 p-3 bg-light rounded-5 d-inline-flex align-items-center gap-4">
          <button class="btn-circle-action" (click)="changeSeats(-1)" [disabled]="bookingSeats <= 1">
            <i class="ion-md-remove"></i>
          </button>
          <div class="text-center">
            <div class="fs-2 fw-bold text-dark">{{ bookingSeats }}</div>
            <div class="small text-muted">places</div>
          </div>
          <button class="btn-circle-action" (click)="changeSeats(1)" [disabled]="bookingSeats >= (selectedTrip?.availableSeats || 1)">
            <i class="ion-md-add"></i>
          </button>
        </div>

        <div class="form-group mb-4 text-start">
          <label class="fw-bold small text-muted text-uppercase mb-2">Méthode de paiement</label>
          <div class="d-flex flex-column gap-2">
            <div class="payment-option p-3 rounded-4 border d-flex align-items-center cursor-pointer" 
                 [class.active]="paymentMethod === 'Espèces'"
                 (click)="paymentMethod = 'Espèces'">
              <i class="ion-md-cash fs-4 me-3"></i>
              <div class="fw-bold">Espèces au chauffeur</div>
              <i class="ion-md-checkmark-circle ms-auto fs-4" *ngIf="paymentMethod === 'Espèces'"></i>
            </div>
            <div class="payment-option p-3 rounded-4 border d-flex align-items-center cursor-pointer" 
                 [class.active]="paymentMethod === 'Carte'"
                 (click)="paymentMethod = 'Carte'">
              <i class="ion-md-card fs-4 me-3"></i>
              <div class="fw-bold">Carte bancaire / GoRide Pay</div>
              <i class="ion-md-checkmark-circle ms-auto fs-4" *ngIf="paymentMethod === 'Carte'"></i>
            </div>
          </div>
        </div>

        <div class="total-bar p-3 rounded-4 bg-primary text-white d-flex justify-content-between align-items-center">
          <span class="fw-bold">TOTAL À PAYER</span>
          <span class="fs-3 fw-bold">{{ (selectedTrip?.pricePerSeat || 0) * bookingSeats }} DT</span>
        </div>
      </div>
      <div class="modal-footer p-4 border-top">
        <div class="d-flex gap-2 w-100">
          <button class="btn btn-light flex-grow-1 py-3 rounded-4 fw-bold" (click)="closeBooking()">Annuler</button>
          <button class="btn btn-primary flex-grow-1 py-3 rounded-4 fw-bold shadow" (click)="confirmBooking()">Confirmer</button>
        </div>
      </div>
    </div>
  </div>
</div>

<style>
  .available-rides-page { padding: 30px; background-color: #f8fafc; min-height: 100vh; }
  .driver-avatar { width: 45px; height: 45px; background: linear-gradient(135deg, #2563eb, #3b82f6); font-size: 1.2rem; }
  .driver-avatar.large { width: 70px; height: 70px; font-size: 2rem; }
  .bg-primary-soft { background-color: #eff6ff; }
  .bg-warning-soft { background-color: #fffbeb; }
  .price-tag { font-size: 1.1rem; }
  .route-display { position: relative; padding-left: 20px; }
  .route-step { position: relative; z-index: 2; padding-left: 15px; }
  .dot-start { position: absolute; left: -2px; top: 8px; width: 12px; height: 12px; background: #10b981; border: 3px solid #fff; border-radius: 50%; box-shadow: 0 0 0 4px rgba(16,185,129,0.1); }
  .dot-end { position: absolute; left: -2px; top: 8px; width: 12px; height: 12px; background: #ef4444; border: 3px solid #fff; border-radius: 50%; box-shadow: 0 0 0 4px rgba(239,68,68,0.1); }
  .route-line { position: absolute; left: 3px; top: 20px; bottom: 20px; width: 2px; background: #e2e8f0; }
  .meta-pill { background: #fff; border: 1px solid #e2e8f0; padding: 6px 12px; border-radius: 50px; font-size: 0.8rem; font-weight: 600; color: #475569; display: flex; align-items: center; gap: 6px; }
  .meta-pill i { color: #2563eb; }
  .italic { font-style: italic; }
  .trip-card { transition: all 0.3s cubic-bezier(0.4, 0, 0.2, 1); border: 1px solid #f1f5f9 !important; }
  .trip-card:hover { transform: translateY(-10px); box-shadow: 0 20px 40px rgba(0,0,0,0.1) !important; }
  
  .search-box { position: relative; }
  .search-box i { position: absolute; left: 20px; top: 50%; transform: translateY(-50%); color: #94a3b8; font-size: 1.3rem; }

  .modal-overlay { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(15, 23, 42, 0.6); backdrop-filter: blur(10px); display: flex; align-items: center; justify-content: center; z-index: 9999; padding: 20px; }
  .modal-card { background: #fff; border-radius: 40px; width: 100%; max-width: 600px; box-shadow: 0 40px 80px rgba(0,0,0,0.3); overflow: hidden; }
  .modal-card.mini { max-width: 450px; }
  .btn-close-circle { width: 40px; height: 40px; border-radius: 50%; border: none; background: #f1f5f9; color: #475569; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
  .btn-close-circle:hover { background: #e2e8f0; color: #000; }
  
  .option-pill { padding: 10px 20px; border-radius: 15px; background: #f1f5f9; color: #94a3b8; font-weight: 700; font-size: 0.8rem; display: flex; align-items: center; gap: 8px; }
  .option-pill.active { background: #dcfce7; color: #166534; }
  
  .btn-circle-action { width: 50px; height: 50px; border-radius: 50%; border: 2px solid #e2e8f0; background: #fff; color: #2563eb; font-size: 1.5rem; display: flex; align-items: center; justify-content: center; transition: 0.2s; }
  .btn-circle-action:hover:not(:disabled) { border-color: #2563eb; background: #2563eb; color: #fff; }
  .btn-circle-action:disabled { opacity: 0.5; cursor: not-allowed; }
  
  .payment-option { cursor: pointer; border: 2px solid #f1f5f9; transition: 0.2s; }
  .payment-option:hover { border-color: #2563eb; }
  .payment-option.active { border-color: #2563eb; background-color: #eff6ff; }
  .payment-option.active i.ion-md-checkmark-circle { color: #2563eb; }

  .icon-circle { width: 50px; height: 50px; border-radius: 50%; display: flex; align-items: center; justify-content: center; font-size: 1.5rem; }
</style>
`
})
export class BookRideComponent implements OnInit {
  allTrips: Trip[] = [];
  filteredTrips: Trip[] = [];
  successMessage = false;
  
  // State
  searchQuery = '';
  sortBy = 'recent';
  filters = {
    date: 'all',
    price: 'all',
    seats: '1',
    luggage: false,
    pets: false
  };

  // Modals
  showDetailsModal = false;
  showBookingModal = false;
  selectedTrip: Trip | null = null;
  bookingSeats = 1;
  paymentMethod = 'Espèces';

  constructor(private router: Router, private tripService: TripService) {}

  ngOnInit(): void {
    this.loadTrips();
  }

  loadTrips(): void {
    this.tripService.getAvailableTrips().subscribe({
      next: (res: any[]) => {
        this.allTrips = (res || []).map(t => this.normalizeTrip(t)).filter(t => t.availableSeats > 0);
        this.applyFilters();
      },
      error: (err) => {
        console.error("Erreur de chargement des trajets", err);
        this.allTrips = [];
        this.applyFilters();
      }
    });
  }

  normalizeTrip(t: any): Trip {
    const depTime = t.departureTime ? new Date(t.departureTime) : new Date();
    const dateStr = depTime.toISOString().split('T')[0];
    const timeStr = depTime.toTimeString().split(' ')[0].substring(0, 5);

    return {
      id: String(t.id),
      departureCity: t.departure || 'Ville inconnue',
      departureAddress: t.notes || 'Adresse non spécifiée',
      arrivalCity: t.destination || 'Destination inconnue',
      arrivalAddress: t.notes || 'Adresse non spécifiée',
      date: dateStr,
      time: timeStr,
      driverId: String(t.driverId || ''),
      driverName: t.driverName || 'Chauffeur GoRide',
      driverRating: t.driverRating || 4.5,
      driverTripsCount: 20,
      vehicleName: t.vehicleName || 'Véhicule standard',
      availableSeats: t.availableSeats || 0,
      totalSeats: 4,
      pricePerSeat: t.pricePerSeat || 0,
      luggageAllowed: true,
      petsAllowed: false,
      comment: t.notes || '',
      status: t.status || 'PUBLISHED'
    };
  }

  applyFilters(): void {
    let result = [...this.allTrips];

    // 1. Search Query
    if (this.searchQuery.trim()) {
      const q = this.searchQuery.toLowerCase();
      result = result.filter(t => 
        (t.departureCity || '').toLowerCase().includes(q) ||
        (t.arrivalCity || '').toLowerCase().includes(q) ||
        (t.departureAddress || '').toLowerCase().includes(q) ||
        (t.arrivalAddress || '').toLowerCase().includes(q) ||
        (t.driverName || '').toLowerCase().includes(q) ||
        (t.vehicleName || '').toLowerCase().includes(q) ||
        (t.comment || '').toLowerCase().includes(q)
      );
    }

    // 2. Period Filter
    const now = new Date();
    const todayStr = now.toISOString().split('T')[0];
    const tomorrowStr = new Date(now.getTime() + 86400000).toISOString().split('T')[0];
    const nextWeekStr = new Date(now.getTime() + 7 * 86400000).toISOString().split('T')[0];

    if (this.filters.date !== 'all') {
      result = result.filter(t => {
        if (this.filters.date === 'today') return t.date === todayStr;
        if (this.filters.date === 'tomorrow') return t.date === tomorrowStr;
        if (this.filters.date === 'week') return t.date >= todayStr && t.date <= nextWeekStr;
        return true;
      });
    }

    // 3. Price Filter
    if (this.filters.price !== 'all') {
      result = result.filter(t => {
        if (this.filters.price === 'under10') return t.pricePerSeat < 10;
        if (this.filters.price === '10to20') return t.pricePerSeat >= 10 && t.pricePerSeat <= 20;
        if (this.filters.price === 'above20') return t.pricePerSeat > 20;
        return true;
      });
    }

    // 4. Seats Filter
    const minSeats = parseInt(this.filters.seats, 10);
    result = result.filter(t => t.availableSeats >= minSeats);

    // 5. Toggles (Luggage & Pets)
    if (this.filters.luggage) result = result.filter(t => t.luggageAllowed);
    if (this.filters.pets) result = result.filter(t => t.petsAllowed);

    // 6. Sorting
    this.sortTrips(result);

    this.filteredTrips = result;
  }

  sortTrips(list: Trip[]): void {
    switch (this.sortBy) {
      case 'recent': 
        list.sort((a, b) => b.id.localeCompare(a.id)); 
        break;
      case 'price-asc': 
        list.sort((a, b) => a.pricePerSeat - b.pricePerSeat); 
        break;
      case 'price-desc': 
        list.sort((a, b) => b.pricePerSeat - a.pricePerSeat); 
        break;
      case 'rating': 
        list.sort((a, b) => b.driverRating - a.driverRating); 
        break;
      case 'soon':
        list.sort((a, b) => {
          const dateTimeA = (a.date || '') + (a.time || '');
          const dateTimeB = (b.date || '') + (b.time || '');
          return dateTimeA.localeCompare(dateTimeB);
        });
        break;
    }
  }

  toggleFilter(key: 'luggage' | 'pets'): void {
    (this.filters as any)[key] = !(this.filters as any)[key];
    this.applyFilters();
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.filters = {
      date: 'all',
      price: 'all',
      seats: '1',
      luggage: false,
      pets: false
    };
    this.sortBy = 'recent';
    this.applyFilters();
  }

  formatDate(dateStr: string): string {
    if (!dateStr) return '';
    const today = new Date().toISOString().split('T')[0];
    const tomorrow = new Date(Date.now() + 86400000).toISOString().split('T')[0];
    if (dateStr === today) return "Aujourd'hui";
    if (dateStr === tomorrow) return "Demain";
    const d = new Date(dateStr);
    return d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  }

  openDetails(t: Trip): void {
    this.selectedTrip = t;
    this.showDetailsModal = true;
  }

  closeDetails(): void {
    this.showDetailsModal = false;
  }

  openBooking(t: Trip): void {
    this.selectedTrip = t;
    this.bookingSeats = 1;
    this.paymentMethod = 'Espèces';
    this.showBookingModal = true;
    this.showDetailsModal = false;
  }

  closeBooking(): void {
    this.showBookingModal = false;
  }

  changeSeats(delta: number): void {
    if (!this.selectedTrip) return;
    const newVal = this.bookingSeats + delta;
    if (newVal >= 1 && newVal <= this.selectedTrip.availableSeats) {
      this.bookingSeats = newVal;
    }
  }

  confirmBooking(): void {
    if (!this.selectedTrip) return;

    const bookingData: BookingDTO = {
      tripId: Number(this.selectedTrip.id),
      seatsBooked: this.bookingSeats
    };

    this.tripService.bookTrip(bookingData).subscribe({
      next: () => {
        this.successMessage = true;
        this.showBookingModal = false;
        this.loadTrips();
        setTimeout(() => {
          this.successMessage = false;
        }, 8000);
      },
      error: (err) => {
        alert(err?.error?.message || "Erreur lors de la réservation.");
      }
    });
  }
}
