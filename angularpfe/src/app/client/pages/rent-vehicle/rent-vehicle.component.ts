import { Component, OnInit } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { RentalService } from '../../../services/rental.service';
import { Vehicle, RentalRequest } from '../../../models/rental.model';
import { AuthService } from '../../../auth/auth.service';

@Component({
  selector: 'app-rent-vehicle',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './rent-vehicle.component.html',
  styleUrls: ['./rent-vehicle.component.css']
})
export class RentVehicleComponent implements OnInit {
  vehicles: Vehicle[] = [];
  filteredVehicles: Vehicle[] = [];
  isLoading = true;

  // Filters
  filterBrand = '';
  filterMaxPrice: number | null = null;
  filterTransmission = '';

  // Booking Modal
  selectedVehicle: Vehicle | null = null;
  bookingRequest: RentalRequest = {
    vehicleId: 0,
    startDate: '',
    endDate: '',
    proposedPrice: 0,
    clientNotes: ''
  };
  isDriver = false;
  isBooking = false;

  constructor(
    private rentalService: RentalService,
    private authService: AuthService
  ) {}

  ngOnInit(): void {
    this.loadVehicles();
    const user = this.authService.getCurrentUser();
    this.isDriver = user?.roles?.includes('ROLE_DRIVER') || false;
  }

  loadVehicles(): void {
    this.rentalService.getAvailableVehicles().subscribe({
      next: (data: Vehicle[]) => {
        this.vehicles = data;
        this.filteredVehicles = data;
        this.isLoading = false;
      },
      error: (err: any) => {
        console.error('Erreur', err);
        this.isLoading = false;
      }
    });
  }

  applyFilters(): void {
    this.filteredVehicles = this.vehicles.filter(v => {
      let match = true;
      if (this.filterBrand && !v.brand.toLowerCase().includes(this.filterBrand.toLowerCase())) match = false;
      if (this.filterMaxPrice && v.dailyPrice > this.filterMaxPrice) match = false;
      if (this.filterTransmission && v.transmission !== this.filterTransmission) match = false;
      return match;
    });
  }

  openBooking(v: Vehicle): void {
    this.selectedVehicle = v;
    this.bookingRequest = {
      vehicleId: v.id!,
      startDate: '',
      endDate: '',
      proposedPrice: v.dailyPrice,
      clientNotes: ''
    };
  }

  closeBooking(): void {
    this.selectedVehicle = null;
  }

  get discountPreview(): number {
    if (!this.selectedVehicle || !this.bookingRequest.proposedPrice) return 0;
    return this.isDriver ? (this.bookingRequest.proposedPrice * 0.1) : 0; // 10% discount
  }

  get finalPricePreview(): number {
    if (!this.selectedVehicle || !this.bookingRequest.proposedPrice) return 0;
    return this.bookingRequest.proposedPrice - this.discountPreview;
  }

  submitBooking(): void {
    if (!this.bookingRequest.startDate || !this.bookingRequest.endDate) {
      alert('Veuillez sélectionner les dates');
      return;
    }
    
    this.isBooking = true;
    this.rentalService.bookVehicle(this.bookingRequest).subscribe({
      next: (res: any) => {
        alert('Réservation envoyée avec succès !');
        this.isBooking = false;
        this.closeBooking();
      },
      error: (err: any) => {
        alert('Erreur: ' + (err.error?.message || err.message));
        this.isBooking = false;
      }
    });
  }
}
