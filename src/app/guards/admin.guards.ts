import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { map } from 'rxjs';
import { AuthService } from '../services/auth.service';

/** Admin pages need a session; without one, go to the login page. */
export const adminGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.hasSession().pipe(map((ok) => ok || router.createUrlTree(['/admin/login'])));
};

/** The login page is pointless with a session; go straight to the panel. */
export const guestGuard: CanActivateFn = () => {
  const auth = inject(AuthService);
  const router = inject(Router);
  return auth.hasSession().pipe(map((ok) => (ok ? router.createUrlTree(['/admin']) : true)));
};
