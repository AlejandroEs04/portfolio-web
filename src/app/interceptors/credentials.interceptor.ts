import { HttpInterceptorFn } from '@angular/common/http';
import { environment } from '../../environments/environment';

/** True for requests to our API: under apiUrl, or relative URLs when the API is same-origin. */
export function isApiRequest(url: string, apiUrl = environment.apiUrl): boolean {
  return apiUrl ? url.startsWith(apiUrl) : !/^[a-z][a-z\d+\-.]*:\/\//i.test(url);
}

/**
 * Sends the session cookie to the API. Needed in development, where the API runs on another
 * port; harmless in production, where the app and the API share the origin.
 */
export const credentialsInterceptor: HttpInterceptorFn = (req, next) =>
  next(isApiRequest(req.url) ? req.clone({ withCredentials: true }) : req);
