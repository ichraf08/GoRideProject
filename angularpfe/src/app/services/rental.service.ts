import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { RentalContract, RentalRequest, Vehicle } from '../models/rental.model';

@Injectable({
  providedIn: 'root'
})
export class RentalService {
  private apiUrl = 'http://localhost:8081/api';

  constructor(private http: HttpClient) {}

  // Vehicle endpoints
  getAvailableVehicles(): Observable<Vehicle[]> {
    return this.http.get<Vehicle[]>(`${this.apiUrl}/fleet/vehicles/available`);
  }

  getFleetVehicles(): Observable<Vehicle[]> {
    return this.http.get<Vehicle[]>(`${this.apiUrl}/fleet/vehicles`);
  }

  addVehicle(vehicle: Partial<Vehicle>): Observable<Vehicle> {
    return this.http.post<Vehicle>(`${this.apiUrl}/fleet/vehicles`, vehicle);
  }

  deleteVehicle(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/fleet/vehicles/${id}`);
  }

  // Rental endpoints
  bookVehicle(request: RentalRequest): Observable<RentalContract> {
    return this.http.post<RentalContract>(`${this.apiUrl}/rentals/book`, request);
  }

  getClientReservations(): Observable<RentalContract[]> {
    return this.http.get<RentalContract[]>(`${this.apiUrl}/rentals/client`);
  }

  getOwnerReservations(): Observable<RentalContract[]> {
    return this.http.get<RentalContract[]>(`${this.apiUrl}/rentals/owner`);
  }

  respondToReservation(id: number, status: string, newPrice?: number): Observable<RentalContract> {
    const body: any = { status };
    if (newPrice !== undefined) body.newPrice = newPrice;
    return this.http.patch<RentalContract>(`${this.apiUrl}/rentals/${id}/respond`, body);
  }

  getOwnerCalendar(): Observable<any[]> {
    return this.http.get<any[]>(`${this.apiUrl}/rentals/owner/calendar`);
  }

  cancelReservation(id: string | number): Observable<RentalContract> {
    return this.http.patch<RentalContract>(`${this.apiUrl}/rentals/${id}/cancel`, {});
  }

  requestExtension(id: string | number, newEndDate: string): Observable<any> {
    return this.http.post<any>(`${this.apiUrl}/rentals/${id}/extend`, { newEndDate });
  }

  getInvoice(id: string | number): Observable<any> {
    return this.http.get<any>(`${this.apiUrl}/rentals/${id}/invoice`);
  }
}
