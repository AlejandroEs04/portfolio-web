import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';

/** Auth endpoints answer 401 as a normal outcome; they must not trigger a redirect. */
const AUTH_PROBES = ['/auth/me', '/auth/login'];

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const router = inject(Router);
  const auth = inject(AuthService);
  const toastr = inject(ToastrService);

  return next(req).pipe(
    catchError((error) => {
      console.error('[API Error]', error);

      const isAuthProbe = AUTH_PROBES.some((path) => req.url.endsWith(path));
      const inAdmin = router.url.startsWith('/admin') && !router.url.startsWith('/admin/login');

      if (error instanceof HttpErrorResponse && error.status === 401 && !isAuthProbe && inAdmin) {
        // Several requests can fail together; only the first one redirects and warns.
        if (auth.isLoggedIn()) {
          auth.clear();
          toastr.warning('Tu sesión expiró. Inicia sesión de nuevo.', 'Sesión expirada');
          router.navigate(['/admin/login']);
        }
      }

      return throwError(() => error);
    }),
  );
};
