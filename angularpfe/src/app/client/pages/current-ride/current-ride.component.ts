import { Component, OnInit, OnDestroy } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterModule, Router } from '@angular/router';
import { RideRequestService, RideRequest } from '../../../services/ride-request.service';

@Component({
  selector: 'app-current-ride',
  template: `
<div class="current-ride-page animate__animated animate__fadeIn">
  <!-- Header -->
  <header class="page-header mb-4 d-flex justify-content-between align-items-center">
    <div>
      <h1 class="fw-bold text-primary mb-1">Suivi de trajet</h1>
      <p class="text-muted mb-0" *ngIf="activeRide">Suivez votre course en temps réel.</p>
    </div>
    <button class="btn btn-outline-secondary rounded-pill px-4" routerLink="/client/reservations">
      <i class="ion-md-list me-2"></i>Mes trajets
    </button>
  </header>

  <!-- NO ACTIVE RIDE -->
  <div class="card p-5 text-center border-0 shadow-sm rounded-4" *ngIf="!activeRide && !isLoading">
    <div class="empty-icon mb-4">
      <span class="ion-md-car text-muted" style="font-size: 5rem;"></span>
    </div>
    <h3 class="fw-bold">Aucun trajet actif</h3>
    <p class="text-muted mb-4">Vous n'avez pas de course en attente ou en cours pour le moment.</p>
    <button class="btn btn-primary px-5 py-3 rounded-pill shadow-lg" routerLink="/client/request-ride">
      Commander une course
    </button>
  </div>

  <!-- SEARCHING STATE (PENDING) -->
  <div class="searching-card p-5 text-center border-0 shadow-sm rounded-4 bg-white" *ngIf="activeRide?.status === 'PENDING'">
    <div class="radar-animation mb-5">
      <div class="circle"></div>
      <div class="circle delay-1"></div>
      <div class="circle delay-2"></div>
      <div class="car-icon"><i class="ion-md-car text-primary"></i></div>
    </div>
    <h2 class="fw-bold text-primary mb-3">Recherche de chauffeur...</h2>
    <p class="text-muted fs-5 mb-4">Nous connectons votre demande aux chauffeurs les plus proches.</p>
    <div class="request-summary p-4 bg-light rounded-4 d-inline-block text-start mb-4">
      <div class="mb-2"><span class="fw-bold">Départ:</span> {{ activeRide?.departure }}</div>
      <div class="mb-2"><span class="fw-bold">Arrivée:</span> {{ activeRide?.destination }}</div>
      <div><span class="fw-bold">Estimation:</span> {{ activeRide?.estimatedPrice }} DT</div>
    </div>
    <div>
      <button class="btn btn-outline-danger px-5 py-3 rounded-pill" (click)="cancelRide()">Annuler la demande</button>
    </div>
  </div>

  <!-- RIDE CONTENT (ACCEPTED, IN_PROGRESS, COMPLETED) -->
  <div class="row g-4" *ngIf="activeRide && activeRide.status !== 'PENDING'">
    <!-- Left Column: Map & Status -->
    <div class="col-lg-8">
      <div class="map-sim-container card border-0 shadow-sm rounded-4 overflow-hidden mb-4">
        <div class="map-overlay p-3 d-flex justify-content-between align-items-start">
          <span class="badge bg-primary px-3 py-2 rounded-pill shadow" *ngIf="activeRide.status === 'ACCEPTED' || activeRide.status === 'DRIVER_ARRIVING'">
            <i class="ion-md-time me-2"></i>Chauffeur arrive dans 4 min
          </span>
          <span class="badge bg-success px-3 py-2 rounded-pill shadow" *ngIf="activeRide.status === 'IN_PROGRESS'">
            <i class="ion-md-navigate me-2"></i>Course en cours - Arrivée dans 8 min
          </span>
          <span class="badge bg-dark px-3 py-2 rounded-pill shadow" *ngIf="activeRide.status === 'COMPLETED'">
            <i class="ion-md-checkmark-circle me-2"></i>Trajet terminé
          </span>
        </div>
        
        <!-- Simulated Map Grid -->
        <div class="map-grid">
          <div class="sim-path" [ngClass]="activeRide.status"></div>
          <div class="marker passenger" title="Moi"><i class="ion-md-person"></i></div>
          <div class="marker driver animate__animated animate__pulse animate__infinite" 
               [ngClass]="activeRide.status"
               *ngIf="activeRide.status !== 'COMPLETED'">
            <i class="ion-md-car"></i>
          </div>
          <div class="marker destination" title="Arrivée"><i class="ion-md-pin"></i></div>
          <div class="map-text">Suivi en temps réel simulé</div>
        </div>
      </div>

      <!-- Route Card -->
      <div class="card border-0 shadow-sm rounded-4 p-4">
        <h5 class="fw-bold mb-4">Détails de l'itinéraire</h5>
        <div class="route-timeline">
          <div class="timeline-item">
            <div class="timeline-icon start"></div>
            <div class="timeline-content">
              <span class="label">Point de départ</span>
              <div class="val">{{ activeRide.departure }}</div>
            </div>
          </div>
          <div class="timeline-item">
            <div class="timeline-icon end"></div>
            <div class="timeline-content">
              <span class="label">Destination finale</span>
              <div class="val">{{ activeRide.destination }}</div>
            </div>
          </div>
        </div>
      </div>
    </div>

    <!-- Right Column: Driver & Actions -->
    <div class="col-lg-4">
      <!-- Driver Card -->
      <div class="card border-0 shadow-sm rounded-4 p-4 mb-4 text-center" *ngIf="activeRide.status !== 'COMPLETED'">
        <div class="driver-avatar-large mx-auto mb-3">
          {{ activeRide.driverName?.charAt(0) || 'D' }}
        </div>
        <h4 class="fw-bold mb-1">{{ activeRide.driverName || 'Votre chauffeur' }}</h4>
        <div class="text-warning mb-3">
          <i class="ion-md-star"></i> 4.9 <span class="text-muted">(128 courses)</span>
        </div>
        <div class="vehicle-tag bg-light p-2 rounded-3 mb-4 fw-bold text-primary">
          {{ activeRide.vehicleModel || 'Véhicule GoRide' }}
        </div>
        
        <div class="d-grid gap-3">
          <button class="btn btn-primary py-3 rounded-pill" (click)="contactDriver()">
            <i class="ion-md-chatbubbles me-2"></i>Contacter le chauffeur
          </button>
          <button class="btn btn-outline-primary py-3 rounded-pill" (click)="showPhoneModal = true">
            <i class="ion-md-call me-2"></i>Appeler le chauffeur
          </button>
        </div>
      </div>

      <!-- Ride Info Card -->
      <div class="card border-0 shadow-sm rounded-4 p-4 mb-4">
        <h5 class="fw-bold mb-3">Infos trajet</h5>
        <div class="d-flex justify-content-between mb-2">
          <span class="text-muted">Type:</span>
          <span class="fw-bold">{{ activeRide.rideType === 'INDIVIDUAL' ? 'Individuel' : 'Collaboratif' }}</span>
        </div>
        <div class="d-flex justify-content-between mb-2">
          <span class="text-muted">Prix:</span>
          <span class="fw-bold text-primary">{{ activeRide.estimatedPrice }} DT</span>
        </div>
        <div class="d-flex justify-content-between">
          <span class="text-muted">Paiement:</span>
          <span class="fw-bold">{{ activeRide.paymentMethod }}</span>
        </div>
      </div>

      <!-- Simulation Buttons (DEMO ONLY) -->
      <div class="card border-0 shadow-sm rounded-4 p-4 bg-dark text-white mb-4" *ngIf="activeRide.status !== 'COMPLETED'">
        <h6 class="text-warning fw-bold mb-3"><i class="ion-md-flask me-2"></i>Outils de Démo</h6>
        <div class="d-grid gap-2">
          <button class="btn btn-sm btn-outline-warning" *ngIf="activeRide.status === 'ACCEPTED' || activeRide.status === 'DRIVER_ARRIVING'" (click)="startRide()">
            Simuler : Démarrer la course
          </button>
          <button class="btn btn-sm btn-outline-success" *ngIf="activeRide.status === 'IN_PROGRESS'" (click)="completeRide()">
            Simuler : Terminer la course
          </button>
        </div>
      </div>

      <!-- Completed Actions -->
      <div class="card border-0 shadow-sm rounded-4 p-4 text-center" *ngIf="activeRide.status === 'COMPLETED'">
        <div class="icon-circle bg-success bg-opacity-10 text-success mx-auto mb-3">
          <i class="ion-md-checkmark-circle fs-1"></i>
        </div>
        <h4 class="fw-bold mb-3">Course terminée !</h4>
        <p class="text-muted mb-4">Nous espérons que vous avez passé un bon trajet avec {{ activeRide.driverName || 'votre chauffeur' }}.</p>
        <div class="d-grid gap-3">
          <button class="btn btn-warning py-3 rounded-pill fw-bold" (click)="leaveReview()">
            Laisser un avis
          </button>
          <button class="btn btn-outline-secondary py-3 rounded-pill" routerLink="/client/payments">
            Voir le reçu
          </button>
        </div>
      </div>
    </div>
  </div>

  <!-- PHONE MODAL -->
  <div class="modal-overlay" *ngIf="showPhoneModal" (click)="showPhoneModal = false">
    <div class="modal-card mini animate__animated animate__zoomIn" (click)="$event.stopPropagation()">
      <div class="p-5 text-center">
        <div class="driver-avatar-medium mx-auto mb-3">{{ activeRide?.driverName?.charAt(0) }}</div>
        <h4 class="fw-bold mb-1">{{ activeRide?.driverName }}</h4>
        <div class="text-muted mb-4">Chauffeur GoRide</div>
        <div class="phone-number fs-3 fw-bold text-primary mb-4">+216 22 123 456</div>
        <button class="btn btn-secondary w-100 py-3 rounded-pill" (click)="showPhoneModal = false">Fermer</button>
      </div>
    </div>
  </div>
</div>

<style>
  .current-ride-page { padding: 20px; max-width: 1200px; margin: 0 auto; }
  .radar-animation { position: relative; width: 150px; height: 150px; margin: 0 auto; }
  .circle { 
    position: absolute; width: 100%; height: 100%; border: 3px solid #2563eb; 
    border-radius: 50%; animation: radar 2s infinite linear; opacity: 0;
  }
  .circle.delay-1 { animation-delay: 0.6s; }
  .circle.delay-2 { animation-delay: 1.2s; }
  .car-icon { 
    position: absolute; top: 50%; left: 50%; transform: translate(-50%, -50%); 
    font-size: 3rem; background: white; z-index: 10; padding: 10px; border-radius: 50%;
  }
  @keyframes radar {
    0% { transform: scale(0.2); opacity: 0.8; }
    100% { transform: scale(1.5); opacity: 0; }
  }

  .map-sim-container { height: 400px; position: relative; background: #e5e7eb; }
  .map-grid { 
    height: 100%; background-image: radial-gradient(#d1d5db 1px, transparent 1px); 
    background-size: 20px 20px; position: relative; 
  }
  .sim-path { 
    position: absolute; top: 50%; left: 10%; width: 80%; height: 4px; 
    background: #cbd5e1; border-radius: 2px; transform: translateY(-50%);
  }
  .marker { 
    position: absolute; width: 40px; height: 40px; border-radius: 50%; 
    display: flex; align-items: center; justify-content: center; font-size: 1.2rem;
    box-shadow: 0 4px 10px rgba(0,0,0,0.2); z-index: 20;
  }
  .marker.passenger { top: 50%; left: 10%; transform: translate(-50%, -50%); background: #10b981; color: white; }
  .marker.destination { top: 50%; left: 90%; transform: translate(-50%, -50%); background: #ef4444; color: white; }
  .marker.driver { top: 50%; background: #2563eb; color: white; transition: all 2s ease-in-out; }
  
  .marker.driver.ACCEPTED { left: 25%; transform: translate(-50%, -50%); }
  .marker.driver.DRIVER_ARRIVING { left: 15%; transform: translate(-50%, -50%); }
  .marker.driver.IN_PROGRESS { left: 50%; transform: translate(-50%, -50%); }
  
  .map-text { position: absolute; bottom: 15px; left: 15px; font-size: 0.75rem; color: #94a3b8; font-weight: 600; }

  .route-timeline { position: relative; padding-left: 30px; }
  .route-timeline::before { 
    content: ''; position: absolute; left: 7px; top: 10px; bottom: 10px; 
    width: 2px; background: #e2e8f0; border-radius: 2px;
  }
  .timeline-item { position: relative; margin-bottom: 25px; }
  .timeline-item:last-child { margin-bottom: 0; }
  .timeline-icon { 
    position: absolute; left: -30px; width: 16px; height: 16px; 
    border-radius: 50%; border: 3px solid white; z-index: 2;
  }
  .timeline-icon.start { background: #10b981; top: 4px; }
  .timeline-icon.end { background: #ef4444; bottom: 4px; }
  .timeline-content .label { display: block; font-size: 0.75rem; color: #94a3b8; font-weight: 600; }
  .timeline-content .val { font-size: 1rem; font-weight: 700; color: #1e293b; }

  .driver-avatar-large { 
    width: 80px; height: 80px; background: #2563eb; color: white; border-radius: 24px; 
    display: flex; align-items: center; justify-content: center; font-size: 2rem; font-weight: 800;
  }
  .driver-avatar-medium { 
    width: 60px; height: 60px; background: #2563eb; color: white; border-radius: 18px; 
    display: flex; align-items: center; justify-content: center; font-size: 1.5rem; font-weight: 800;
  }
  .icon-circle { width: 80px; height: 80px; border-radius: 50%; display: flex; align-items: center; justify-content: center; }

  .modal-overlay { 
    position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(0,0,0,0.5); 
    display: flex; align-items: center; justify-content: center; z-index: 1000; padding: 20px;
  }
  .modal-card { background: white; border-radius: 32px; width: 100%; max-width: 400px; box-shadow: 0 30px 60px rgba(0,0,0,0.2); }
</style>
`
})
export class CurrentRideComponent implements OnInit, OnDestroy {
  activeRide: RideRequest | null = null;
  isLoading = true;
  showPhoneModal = false;
  private pollInterval: any;

  constructor(
    private router: Router,
    private rideRequestService: RideRequestService
  ) {}

  ngOnInit(): void {
    this.checkActiveRequest();
    // Refresh every 3 seconds to pick up status changes from driver dashboard
    this.pollInterval = setInterval(() => this.checkActiveRequest(), 3000);
  }

  ngOnDestroy(): void {
    if (this.pollInterval) clearInterval(this.pollInterval);
  }

  checkActiveRequest(): void {
    this.rideRequestService.getMyCurrentRide().subscribe({
      next: (ride) => {
        this.activeRide = ride;
        this.isLoading = false;
      },
      error: (err) => {
        console.error('Error fetching current ride', err);
        this.isLoading = false;
      }
    });
  }

  cancelRide(): void {
    if (!this.activeRide || !this.activeRide.id) return;
    this.rideRequestService.cancelRideRequest(this.activeRide.id).subscribe({
      next: () => {
        this.router.navigate(['/client/reservations']);
      },
      error: (err) => console.error('Error cancelling ride', err)
    });
  }

  startRide(): void {
    this.updateStatus('IN_PROGRESS');
  }

  completeRide(): void {
    if (!this.activeRide) return;
    this.updateStatus('COMPLETED');
  }

  private updateStatus(newStatus: any): void {
    // This would typically be handled by the backend during the trip lifecycle.
    // For demo purposes, we can still use the service to update status if needed.
    if (!this.activeRide || !this.activeRide.id) return;
    this.activeRide.status = newStatus;
  }

  contactDriver(): void {
    if (this.activeRide?.driverId) {
      this.router.navigate(['/client/conversations'], { queryParams: { driverId: this.activeRide.driverId, rideId: this.activeRide.id } });
    } else {
      this.router.navigate(['/client/conversations'], { queryParams: { rideId: this.activeRide?.id } });
    }
  }

  leaveReview(): void {
    this.router.navigate(['/client/reviews'], { queryParams: { rideId: this.activeRide?.id } });
  }
}
