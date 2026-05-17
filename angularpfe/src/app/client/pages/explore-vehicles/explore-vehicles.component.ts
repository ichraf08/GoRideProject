import { Component, OnInit } from '@angular/core';
import { Router, ActivatedRoute } from '@angular/router';
import { RentalService } from '../../../services/rental.service';
import { RentalRequest, Vehicle as BackendVehicle } from '../../../models/rental.model';

interface ExploreVehicle {
  id: number;
  name: string;
  category: string;
  city: string;
  price: number;
  rating: number;
  transmission: string;
  fuel: string;
  seats: number;
  owner: string;
  image?: string;
  description?: string;
  isAvailable: boolean;
  isFavorite: boolean;
}

@Component({
  selector: 'app-explore-vehicles',
  templateUrl: './explore-vehicles.component.html',
  styleUrls: ['./explore-vehicles.component.css']
})
export class ExploreVehiclesComponent implements OnInit {
  viewMode: 'list' | 'map' = 'list';
  selectedVehicle: ExploreVehicle | null = null;
  
  // Modals state
  showRentModal = false;
  showDetailsModal = false;
  vehicleToRent: ExploreVehicle | null = null;
  vehicleDetails: ExploreVehicle | null = null;
  
  // Toast state
  toastMessage: string | null = null;

  // Search & Filters state
  searchQuery = '';
  searchLocation = '';
  startDate: string = '';
  endDate: string = '';
  pickupLocation = '';
  returnLocation = '';
  reservationMessage = '';
  errorMessage = '';
  isSubmitting = false;
  
  selectedCategory = 'Toutes';
  selectedTransmission = 'Toutes';
  selectedFuel = 'Tous';
  maxPrice = 500;
  minRating = 0;
  
  sortBy = 'default';

  vehicles: ExploreVehicle[] = [];
  filteredVehicles: ExploreVehicle[] = [];
  isLoading = false;

  constructor(
    private router: Router, 
    private route: ActivatedRoute,
    private rentalService: RentalService
  ) { }

  ngOnInit(): void {
    this.loadVehicles();
  }

  loadVehicles(): void {
    this.isLoading = true;
    this.rentalService.getAvailableVehicles().subscribe({
      next: (data: BackendVehicle[]) => {
        // Map backend vehicles to frontend ExploreVehicle interface
        this.vehicles = data.map(v => ({
          id: v.id!,
          name: `${v.brand} ${v.model}`,
          category: v.category || 'Standard',
          city: v.location || 'Tunis',
          price: v.dailyPrice || 0,
          rating: v.rating || 4.5,
          transmission: v.transmission || 'Automatique',
          fuel: v.fuelType || 'Essence',
          seats: v.seats || 5,
          owner: v.owner ? `${v.owner.firstName} ${v.owner.lastName}` : 'GoRide Owner',
          image: v.photoUrl || 'assets/images/cars/default.png',
          description: v.description,
          isAvailable: v.status === 'AVAILABLE',
          isFavorite: false
        }));

        // Restore favorites
        const savedFavs = JSON.parse(localStorage.getItem('client_favorites') || '[]');
        this.vehicles.forEach(v => {
          if (savedFavs.includes(v.id)) v.isFavorite = true;
        });

        this.filteredVehicles = [...this.vehicles];
        this.isLoading = false;
        
        // Handle Query Params after loading vehicles
        this.route.queryParams.subscribe(params => {
          if (params['search']) this.searchQuery = params['search'];
          if (params['category']) this.selectedCategory = params['category'];
          
          this.applyFilters();

          // If specific vehicleId, we could open details or just ensure it's in the list
          if (params['vehicleId']) {
            const v = this.vehicles.find(veh => veh.id === Number(params['vehicleId']));
            if (v) {
              // Optionnel: On peut scroller vers lui ou l'ouvrir
              console.log('[DEBUG] Highlighting vehicle from params:', v.name);
            }
          }
        });
      },
      error: (err) => {
        console.error('Erreur lors du chargement des véhicules:', err);
        this.isLoading = false;
        // Fallback to empty or previous data if error
        this.filteredVehicles = [...this.vehicles];
      }
    });
  }

  toggleView(mode: 'list' | 'map'): void { 
    this.viewMode = mode; 
    this.selectedVehicle = null;
  }

  selectVehicle(vehicle: any): void {
    this.selectedVehicle = vehicle;
  }

  closePopup(): void {
    this.selectedVehicle = null;
  }

  applyFilters(): void {
    const query = this.searchQuery.toLowerCase().trim();
    const loc = this.searchLocation.toLowerCase().trim();

    this.filteredVehicles = this.vehicles.filter(v => {
      const matchSearch = !query || 
                          v.name.toLowerCase().includes(query) || 
                          v.category.toLowerCase().includes(query) ||
                          v.city.toLowerCase().includes(query) ||
                          v.owner.toLowerCase().includes(query);
                          
      const matchLocation = !loc || v.city.toLowerCase().includes(loc);
      const matchCategory = this.selectedCategory === 'Toutes' || v.category === this.selectedCategory;
      const matchTransmission = this.selectedTransmission === 'Toutes' || v.transmission === this.selectedTransmission;
      const matchFuel = this.selectedFuel === 'Tous' || v.fuel === this.selectedFuel;
      const matchPrice = v.price <= this.maxPrice;
      const matchRating = v.rating >= this.minRating;

      return matchSearch && matchLocation && matchCategory && matchTransmission && matchFuel && matchPrice && matchRating;
    });

    this.applySort();
  }

  applySort(): void {
    switch (this.sortBy) {
      case 'price-asc':
        this.filteredVehicles.sort((a, b) => a.price - b.price);
        break;
      case 'price-desc':
        this.filteredVehicles.sort((a, b) => b.price - a.price);
        break;
      case 'rating':
        this.filteredVehicles.sort((a, b) => b.rating - a.rating);
        break;
      case 'recent':
        this.filteredVehicles.sort((a, b) => b.id - a.id); // Simulated recency
        break;
      default:
        // Keep default order (by id or relevance)
        break;
    }
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.searchLocation = '';
    this.startDate = '';
    this.endDate = '';
    this.selectedCategory = 'Toutes';
    this.selectedTransmission = 'Toutes';
    this.selectedFuel = 'Tous';
    this.maxPrice = 500;
    this.minRating = 0;
    this.sortBy = 'default';
    this.applyFilters();
  }

  toggleFavorite(vehicle: any): void {
    vehicle.isFavorite = !vehicle.isFavorite;
    
    // Save to localStorage
    const savedFavs = JSON.parse(localStorage.getItem('client_favorites') || '[]');
    if (vehicle.isFavorite) {
      if (!savedFavs.includes(vehicle.id)) savedFavs.push(vehicle.id);
      this.showToast('Véhicule ajouté aux favoris');
    } else {
      const index = savedFavs.indexOf(vehicle.id);
      if (index > -1) savedFavs.splice(index, 1);
      this.showToast('Véhicule retiré des favoris');
    }
    localStorage.setItem('client_favorites', JSON.stringify(savedFavs));
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    setTimeout(() => this.toastMessage = null, 3000);
  }

  // --- Modal Logic ---

  openRentModal(vehicle: any): void {
    this.vehicleToRent = vehicle;
    this.pickupLocation = this.searchLocation || vehicle.city;
    this.returnLocation = this.searchLocation || vehicle.city;
    this.reservationMessage = '';
    this.errorMessage = '';
    this.showRentModal = true;
  }

  closeRentModal(): void {
    this.showRentModal = false;
    this.vehicleToRent = null;
  }

  private parseDate(dateStr: string): Date | null {
    if (!dateStr) return null;
    
    // Support DD/MM/YYYY
    if (dateStr.includes('/')) {
      const parts = dateStr.split('/');
      if (parts.length === 3) {
        return new Date(Number(parts[2]), Number(parts[1]) - 1, Number(parts[0]));
      }
    }
    
    // Support YYYY-MM-DD
    if (dateStr.includes('-')) {
      const parts = dateStr.split('-');
      if (parts.length === 3 && parts[0].length === 4) {
        return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
      }
    }
    
    const d = new Date(dateStr);
    return isNaN(d.getTime()) ? null : d;
  }

  private formatDateISO(dateStr: string): string {
    const d = this.parseDate(dateStr);
    if (!d) return dateStr;
    const month = ('0' + (d.getMonth() + 1)).slice(-2);
    const day = ('0' + d.getDate()).slice(-2);
    return `${d.getFullYear()}-${month}-${day}`;
  }

  confirmBooking(): void {
    this.errorMessage = '';

    if (!this.vehicleToRent) return;

    if (!this.startDate || !this.endDate || !this.pickupLocation || !this.returnLocation) {
      this.errorMessage = 'Veuillez remplir toutes les informations de location.';
      return;
    }

    const start = this.parseDate(this.startDate);
    const end = this.parseDate(this.endDate);

    if (!start || !end || isNaN(start.getTime()) || isNaN(end.getTime())) {
      this.errorMessage = 'Veuillez fournir des dates valides.';
      return;
    }

    if (end < start) {
      this.errorMessage = 'La date de retour doit être après la date de début.';
      return;
    }

    this.isSubmitting = true;

    console.log('--- RENTAL REQUEST DEBUG ---');
    console.log('Selected Vehicle:', this.vehicleToRent);
    console.log('Vehicle ID:', this.vehicleToRent.id);
    console.log('Dates before conversion:', { start: this.startDate, end: this.endDate });
    console.log('Dates after conversion:', { 
      start: this.formatDateISO(this.startDate), 
      end: this.formatDateISO(this.endDate) 
    });
    console.log('Days calculated:', this.calculateTotal() / this.vehicleToRent.price);

    const request: RentalRequest = {
      vehicleId: this.vehicleToRent.id,
      startDate: this.formatDateISO(this.startDate),
      endDate: this.formatDateISO(this.endDate),
      pickupLocation: this.pickupLocation,
      returnLocation: this.returnLocation,
      message: this.reservationMessage
    };

    console.log('Payload sent:', request);
    console.log('Endpoint called: POST http://localhost:8081/api/rentals/book');

    this.rentalService.bookVehicle(request).subscribe({
      next: () => {
        this.isSubmitting = false;
        this.closeRentModal();
        this.showToast('Votre demande de location a été envoyée avec succès.');
        this.router.navigate(['/client/reservations']);
      },
      error: (err) => {
        this.isSubmitting = false;
        console.error('API Error Response:', err);
        
        if (err.status === 0) {
          this.errorMessage = 'Impossible de contacter le serveur. Vérifiez que le backend est lancé et que CORS est configuré.';
        } else if (err.status === 401 || err.status === 403) {
          this.errorMessage = 'Votre session a expiré. Veuillez vous reconnecter.';
        } else if (err.status === 400) {
          this.errorMessage = err.error?.message || err.error?.error || 'Requête invalide.';
        } else if (err.status === 500) {
          this.errorMessage = 'Erreur serveur lors de la création de la demande.';
        } else {
          this.errorMessage = err.error?.message || 'Impossible de créer la demande. Veuillez réessayer.';
        }
      }
    });
  }

  openDetails(vehicle: any): void {
    this.vehicleDetails = vehicle;
    this.showDetailsModal = true;
  }

  closeDetailsModal(): void {
    this.showDetailsModal = false;
    this.vehicleDetails = null;
  }

  calculateTotal(): number {
    if (!this.startDate || !this.endDate || !this.vehicleToRent) return 0;
    
    console.log('[DEBUG] calculateTotal - Raw Dates:', { start: this.startDate, end: this.endDate });
    
    const start = this.parseDate(this.startDate);
    const end = this.parseDate(this.endDate);
    
    console.log('[DEBUG] calculateTotal - Parsed Dates:', { start, end });
    
    if (!start || !end || isNaN(start.getTime()) || isNaN(end.getTime())) return 0;
    
    // Set hours to 0 to avoid DST issues
    start.setHours(0, 0, 0, 0);
    end.setHours(0, 0, 0, 0);
    
    const diffTime = end.getTime() - start.getTime();
    let diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    
    console.log('[DEBUG] calculateTotal - Diff Days:', diffDays);
    
    // Inclusive count: Aug 8 to Sep 8 is 31 days (if we count both ends or just the nights)
    if (diffDays <= 0) diffDays = 1;
    
    const total = diffDays * this.vehicleToRent.price;
    console.log('[DEBUG] calculateTotal - Result:', total);
    return total;
  }
}
