import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Service, ServiceInput, ServicePlan, ServicePlanInput } from '../../types';

@Injectable({ providedIn: 'root' })
export class AdminServicesService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;
  private base = `${environment.apiUrl}/services`;

  list(): Observable<Service[]> {
    return this.http.get<Service[]>(this.base);
  }

  create(input: ServiceInput): Observable<Service> {
    return this.http.post<Service>(this.base, input);
  }

  update(id: number, input: Partial<ServiceInput>): Observable<Service> {
    return this.http.patch<Service>(`${this.base}/${id}`, input);
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }

  createPlan(serviceId: number, input: ServicePlanInput): Observable<ServicePlan> {
    return this.http.post<ServicePlan>(`${this.base}/${serviceId}/plans`, input);
  }

  updatePlan(serviceId: number, planId: number, input: Partial<ServicePlanInput>): Observable<ServicePlan> {
    return this.http.patch<ServicePlan>(`${this.base}/${serviceId}/plans/${planId}`, input);
  }

  deletePlan(serviceId: number, planId: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${serviceId}/plans/${planId}`);
  }

  /** Uploads an image (e.g. a service logo) and returns its public URL. */
  uploadImage(file: File): Observable<{ url: string }> {
    const body = new FormData();
    body.append('file', file);
    return this.http.post<{ url: string }>(`${this.apiUrl}/upload`, body);
  }
}
