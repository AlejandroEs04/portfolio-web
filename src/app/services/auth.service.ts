import { HttpClient, HttpErrorResponse } from '@angular/common/http';
import { computed, inject, Injectable, signal } from '@angular/core';
import { catchError, finalize, map, Observable, of, tap, throwError } from 'rxjs';
import { environment } from '../../environments/environment';
import { AdminUser } from '../types';

@Injectable({ providedIn: 'root' })
export class AuthService {
  private http = inject(HttpClient);
  private apiUrl = environment.apiUrl;

  /** The logged-in admin, or null. The session itself lives in an httpOnly cookie. */
  readonly currentUser = signal<AdminUser | null>(null);
  readonly isLoggedIn = computed(() => this.currentUser() !== null);

  login(email: string, password: string): Observable<AdminUser> {
    return this.http
      .post<AdminUser>(`${this.apiUrl}/auth/login`, { email, password })
      .pipe(tap((user) => this.currentUser.set(user)));
  }

  logout(): Observable<void> {
    return this.http.post<void>(`${this.apiUrl}/auth/logout`, {}).pipe(
      catchError(() => of(undefined)),
      finalize(() => this.clear()),
    );
  }

  /** Asks the API who is logged in; resolves to null when there is no valid session. */
  me(): Observable<AdminUser | null> {
    return this.http.get<AdminUser>(`${this.apiUrl}/auth/me`).pipe(
      tap((user) => this.currentUser.set(user)),
      catchError((error: HttpErrorResponse) => {
        this.clear();
        return error.status === 401 ? of(null) : throwError(() => error);
      }),
    );
  }

  /** Resolves to true when there is a session, reusing the cached user when known. */
  hasSession(): Observable<boolean> {
    if (this.currentUser()) return of(true);
    return this.me().pipe(
      map((user) => user !== null),
      catchError(() => of(false)),
    );
  }

  clear(): void {
    this.currentUser.set(null);
  }
}
