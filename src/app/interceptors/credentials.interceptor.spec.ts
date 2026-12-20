import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { credentialsInterceptor, isApiRequest } from './credentials.interceptor';
import { environment } from '../../environments/environment';

describe('credentialsInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideHttpClient(withInterceptors([credentialsInterceptor])), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
  });

  afterEach(() => httpMock.verify());

  it('sends credentials with API requests', () => {
    http.get(`${environment.apiUrl}/auth/me`).subscribe();
    const req = httpMock.expectOne(`${environment.apiUrl}/auth/me`);
    expect(req.request.withCredentials).toBe(true);
    req.flush({});
  });

  it('does not send credentials to other origins', () => {
    http.get('https://example.org/data.json').subscribe();
    const req = httpMock.expectOne('https://example.org/data.json');
    expect(req.request.withCredentials).toBe(false);
    req.flush({});
  });
});

describe('isApiRequest', () => {
  it('matches URLs under a configured API URL', () => {
    expect(isApiRequest('http://localhost:3000/projects', 'http://localhost:3000')).toBe(true);
    expect(isApiRequest('https://cdn.example.org/x', 'http://localhost:3000')).toBe(false);
  });

  it('matches relative URLs when the API is same-origin', () => {
    expect(isApiRequest('/projects', '')).toBe(true);
    expect(isApiRequest('https://cdn.example.org/x', '')).toBe(false);
  });
});
