import { Component, OnInit } from '@angular/core';

interface FavoriteVehicle {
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
  isAvailable: boolean;
  image?: string;
}

@Component({
  selector: 'app-favorites',
  templateUrl: './favorites.component.html',
  styleUrls: ['./favorites.component.css']
})
export class FavoritesComponent implements OnInit {

  vehicles: FavoriteVehicle[] = [
    {
      id: 1,
      name: 'Hyundai i20',
      category: 'Économique',
      city: 'Tunis',
      price: 80,
      rating: 4.8,
      transmission: 'Automatique',
      fuel: 'Essence',
      seats: 5,
      owner: 'GoRide Tunis',
      isAvailable: true
    },
    {
      id: 2,
      name: 'Kia Sportage',
      category: 'SUV',
      city: 'La Marsa',
      price: 150,
      rating: 4.7,
      transmission: 'Automatique',
      fuel: 'Diesel',
      seats: 5,
      owner: 'Elite Cars',
      isAvailable: true
    },
    {
      id: 3,
      name: 'BMW Série 3',
      category: 'Luxe',
      city: 'Lac 2',
      price: 250,
      rating: 4.9,
      transmission: 'Automatique',
      fuel: 'Essence',
      seats: 5,
      owner: 'Prestige Rental',
      isAvailable: true
    },
    {
      id: 4,
      name: 'Renault Clio',
      category: 'Compacte',
      city: 'Ariana',
      price: 90,
      rating: 4.6,
      transmission: 'Manuelle',
      fuel: 'Essence',
      seats: 5,
      owner: 'GoRide Ariana',
      isAvailable: true
    },
    {
      id: 5,
      name: 'Peugeot 208',
      category: 'Compacte',
      city: 'Sousse',
      price: 95,
      rating: 4.5,
      transmission: 'Automatique',
      fuel: 'Essence',
      seats: 5,
      owner: 'Sahel Rent',
      isAvailable: true
    },
    {
      id: 6,
      name: 'Toyota Yaris',
      category: 'Économique',
      city: 'Tunis',
      price: 85,
      rating: 4.5,
      transmission: 'Automatique',
      fuel: 'Hybride',
      seats: 5,
      owner: 'EcoMove',
      isAvailable: false
    }
  ];

  filteredVehicles: FavoriteVehicle[] = [];
  
  // Filters
  searchQuery: string = '';
  selectedCategory: string = 'Toutes';
  selectedAvailability: string = 'Tous';
  maxPrice: number = 500;
  sortBy: string = 'recent';
  // Toast state
  toastMessage: string | null = null;

  constructor() { }

  ngOnInit(): void {
    this.loadFavorites();
  }

  loadFavorites(): void {
    const savedFavs = JSON.parse(localStorage.getItem('client_favorites') || '[]');
    this.applyFilters();
  }

  applyFilters(): void {
    const savedFavs = JSON.parse(localStorage.getItem('client_favorites') || '[]');
    const favoriteVehicles = this.vehicles.filter(v => savedFavs.includes(v.id));

    this.filteredVehicles = favoriteVehicles.filter(v => {
      const matchSearch = v.name.toLowerCase().includes(this.searchQuery.toLowerCase()) || 
                          v.city.toLowerCase().includes(this.searchQuery.toLowerCase());
      
      const matchCategory = this.selectedCategory === 'Toutes' || v.category === this.selectedCategory;
      
      const matchAvailability = this.selectedAvailability === 'Tous' || 
                                (this.selectedAvailability === 'Disponibles' && v.isAvailable) ||
                                (this.selectedAvailability === 'Indisponibles' && !v.isAvailable);
      
      const matchPrice = v.price <= this.maxPrice;

      return matchSearch && matchCategory && matchAvailability && matchPrice;
    });

    this.applySort();
  }

  applySort(): void {
    if (this.sortBy === 'price-asc') {
      this.filteredVehicles.sort((a, b) => a.price - b.price);
    } else if (this.sortBy === 'price-desc') {
      this.filteredVehicles.sort((a, b) => b.price - a.price);
    } else if (this.sortBy === 'rating') {
      this.filteredVehicles.sort((a, b) => b.rating - a.rating);
    }
  }

  removeFromFavorites(id: number): void {
    let savedFavs = JSON.parse(localStorage.getItem('client_favorites') || '[]');
    savedFavs = savedFavs.filter((favId: number) => favId !== id);
    localStorage.setItem('client_favorites', JSON.stringify(savedFavs));
    
    this.applyFilters();
    this.showToast('Véhicule retiré des favoris');
  }

  private showToast(msg: string): void {
    this.toastMessage = msg;
    setTimeout(() => this.toastMessage = null, 3000);
  }

  getStat(key: string): string | number {
    const savedFavs = JSON.parse(localStorage.getItem('client_favorites') || '[]');
    const favoriteVehicles = this.vehicles.filter(v => savedFavs.includes(v.id));

    switch (key) {
      case 'total': return favoriteVehicles.length;
      case 'available': return favoriteVehicles.filter(v => v.isAvailable).length;
      case 'unavailable': return favoriteVehicles.filter(v => !v.isAvailable).length;
      case 'avgPrice': {
        if (favoriteVehicles.length === 0) return 0;
        const total = favoriteVehicles.reduce((acc, v) => acc + v.price, 0);
        return Math.round(total / favoriteVehicles.length);
      }
      default: return 0;
    }
  }

  resetFilters(): void {
    this.searchQuery = '';
    this.selectedCategory = 'Toutes';
    this.selectedAvailability = 'Tous';
    this.maxPrice = 500;
    this.sortBy = 'recent';
    this.applyFilters();
  }
}
