import { HttpClient } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { Observable } from 'rxjs';
import { environment } from '../../../environments/environment';
import { Technology } from '../../types';

@Injectable({ providedIn: 'root' })
export class AdminTechnologiesService {
  private http = inject(HttpClient);
  private base = `${environment.apiUrl}/technologies`;

  list(): Observable<Technology[]> {
    return this.http.get<Technology[]>(this.base);
  }

  create(name: string): Observable<Technology> {
    return this.http.post<Technology>(this.base, { name });
  }

  rename(id: number, name: string): Observable<Technology> {
    return this.http.patch<Technology>(`${this.base}/${id}`, { name });
  }

  delete(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
