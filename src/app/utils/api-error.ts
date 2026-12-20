import { HttpErrorResponse } from '@angular/common/http';

/** Turns an API error into a readable message (Nest sends a string or a list of validation messages). */
export function apiErrorMessage(error: unknown, fallback = 'Ocurrió un error. Inténtalo de nuevo.'): string {
  if (error instanceof HttpErrorResponse) {
    if (error.status === 0) return 'No se pudo conectar con el servidor.';
    const message = error.error?.message;
    if (Array.isArray(message)) return message.join('. ');
    if (typeof message === 'string' && message) return message;
  }
  return fallback;
}
