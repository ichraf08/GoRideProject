import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { Trip, TripDTO, Booking, BookingDTO } from '../models/trip.model';

@Injectable({
  providedIn: 'root'
})
export class TripService {
  private apiUrl = 'http://localhost:8081/api';

  constructor(private http: HttpClient) { }

  // ═══════════════════════════════════════
  // TRIP METHODS (DRIVER & PUBLIC)
  // ═══════════════════════════════════════

  // Get all available trips for passengers
  getAvailableTrips(): Observable<Trip[]> {
    return this.http.get<Trip[]>(`${this.apiUrl}/trips`);
  }

  // Get a single trip detail
  getTripById(id: number): Observable<Trip> {
    return this.http.get<Trip>(`${this.apiUrl}/trips/${id}`);
  }

  // Driver: Create a new trip
  createTrip(tripData: TripDTO): Observable<Trip> {
    return this.http.post<Trip>(`${this.apiUrl}/driver/trips`, tripData);
  }

  // Driver: Get my published trips
  getMyPublishedTrips(): Observable<Trip[]> {
    return this.http.get<Trip[]>(`${this.apiUrl}/driver/trips`);
  }

  // Driver: Cancel a trip
  cancelTrip(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/driver/trips/${id}`);
  }

  // ═══════════════════════════════════════
  // BOOKING METHODS (PASSENGER)
  // ═══════════════════════════════════════

  // Passenger: Book seats on a trip
  bookTrip(bookingData: BookingDTO): Observable<Booking> {
    return this.http.post<Booking>(`${this.apiUrl}/bookings`, bookingData);
  }

  // Passenger: Get my reservations
  getMyBookings(): Observable<Booking[]> {
    return this.http.get<Booking[]>(`${this.apiUrl}/bookings/me`);
  }

  // Passenger: Cancel a reservation
  cancelBooking(id: number): Observable<any> {
    return this.http.delete(`${this.apiUrl}/bookings/${id}`);
  }

  // Driver: Get bookings for a specific trip
  getBookingsByTrip(tripId: number): Observable<Booking[]> {
    return this.http.get<Booking[]>(`${this.apiUrl}/bookings/trip/${tripId}`);
  }
}
