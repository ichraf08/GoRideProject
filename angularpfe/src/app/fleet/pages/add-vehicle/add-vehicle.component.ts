import { Component, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, Validators, ReactiveFormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { RentalService } from '../../../services/rental.service';
import { CommonModule } from '@angular/common';

@Component({
  selector: 'app-add-vehicle',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './add-vehicle.component.html',
  styleUrls: ['./add-vehicle.component.css']
})
export class AddVehicleComponent implements OnInit {
  vehicleForm!: FormGroup;
  isSubmitting = false;
  successMessage = '';
  errorMessage = '';

  constructor(
    private fb: FormBuilder,
    private router: Router,
    private rentalService: RentalService
  ) {}

  ngOnInit(): void {
    this.vehicleForm = this.fb.group({
      brand: ['', [Validators.required, Validators.minLength(2)]],
      model: ['', [Validators.required, Validators.minLength(1)]],
      licensePlate: ['', [Validators.required, Validators.pattern(/^[0-9]+ TUN [0-9]+$/i)]],
      year: [new Date().getFullYear(), [Validators.required, Validators.min(1900), Validators.max(new Date().getFullYear() + 1)]],
      transmission: ['Manuelle', Validators.required],
      fuelType: ['Essence', Validators.required],
      seats: [5, [Validators.required, Validators.min(1), Validators.max(9)]],
      dailyPrice: [120, [Validators.required, Validators.min(1)]],
      location: ['', Validators.required],
      color: ['', Validators.required],
      category: ['STANDARD', Validators.required],
      hasAC: [true],
      mileage: [0, [Validators.required, Validators.min(0)]],
      insuranceInfo: ['', Validators.required],
      depositAmount: [500, [Validators.required, Validators.min(0)]],
      consumption: ['', Validators.required],
      description: ['', [Validators.maxLength(500)]],
      photoUrl: ['', Validators.required],
      hasWifi: [false],
      hasBabySeat: [false],
      luggageCapacity: [2, [Validators.required, Validators.min(0)]]
    });
  }

  onSubmit(): void {
    if (this.vehicleForm.invalid) {
      this.vehicleForm.markAllAsTouched();
      return;
    }

    this.isSubmitting = true;
    this.errorMessage = '';
    
    const payload = {
      ...this.vehicleForm.value,
      imageUrl: this.vehicleForm.value.photoUrl
    };
    this.rentalService.addVehicle(payload).subscribe({
      next: (res: any) => {
        this.successMessage = 'Véhicule ajouté avec succès !';
        this.isSubmitting = false;
        setTimeout(() => this.router.navigate(['/fleet/vehicles']), 1500);
      },
      error: (err: any) => {
        this.errorMessage = err.error?.message || 'Erreur lors de l\'ajout';
        this.isSubmitting = false;
      }
    });
  }
}
