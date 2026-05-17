import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'src/environments/environment';
import { map } from 'rxjs/operators';

export interface DriverRequest {
  id: any;
  clientName: string;
  clientAvatar: string;
  clientRating: number;
  from: string;
  to: string;
  distance: string;
  duration: string;
  vehicleType: string;
  paymentMethod: string;
  estimatedAmount: number;
  status: 'PENDING' | 'ACCEPTED' | 'REJECTED' | 'CANCELLED' | 'IN_PROGRESS' | 'COMPLETED';
  requestDate: string;
  clientMessage?: string;
}

@Injectable({
  providedIn: 'root'
})
export class DriverRequestService {
  private apiUrl = `${environment.apiUrl}/rides/requests`;

  constructor(private http: HttpClient) {}

  getRequests(): Observable<DriverRequest[]> {
    return this.http.get<any[]>(`${this.apiUrl}/driver/pending`).pipe(
      map(requests => requests.map(r => this.mapToDriverRequest(r)))
    );
  }

  updateStatus(id: any, status: string): Observable<any> {
    const endpoint = status === 'ACCEPTED' ? 'accept' : 'reject';
    return this.http.put(`${this.apiUrl}/${id}/${endpoint}`, {});
  }

  private mapToDriverRequest(r: any): DriverRequest {
    console.log('[DEBUG] Mapping ride request:', r);
    return {
      id: r.id,
      clientName: r.clientName || `${r.client?.firstName || ''} ${r.client?.lastName || ''}`.trim() || r.client?.email || 'Client supprimé',
      clientAvatar: r.client?.photoUrl || 'assets/images/person_1.jpg',
      clientRating: 4.8,
      from: r.departure || 'Non renseigné',
      to: r.destination || 'Non renseigné',
      distance: '10 km', 
      duration: '20 min',
      vehicleType: r.rideType === 'INDIVIDUAL' ? 'Individuel' : 'Collaboratif',
      paymentMethod: r.paymentMethod || 'Non spécifié',
      estimatedAmount: r.estimatedPrice || 0,
      status: r.status,
      requestDate: r.createdAt,
      clientMessage: r.comment
    };
  }
}
