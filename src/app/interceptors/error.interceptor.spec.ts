import { TestBed } from '@angular/core/testing';
import { HttpClient, provideHttpClient, withInterceptors } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Router } from '@angular/router';
import { ToastrService } from 'ngx-toastr';
import { errorInterceptor } from './error.interceptor';
import { AuthService } from '../services/auth.service';

describe('errorInterceptor', () => {
  let http: HttpClient;
  let httpMock: HttpTestingController;
  let auth: AuthService;
  const router = { url: '/', navigate: vi.fn() };
  const toastr = { warning: vi.fn() };

  beforeEach(() => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    router.navigate.mockReset();
    toastr.warning.mockReset();
    TestBed.configureTestingModule({
      providers: [
        provideHttpClient(withInterceptors([errorInterceptor])),
        provideHttpClientTesting(),
        { provide: Router, useValue: router },
        { provide: ToastrService, useValue: toastr },
      ],
    });
    http = TestBed.inject(HttpClient);
    httpMock = TestBed.inject(HttpTestingController);
    auth = TestBed.inject(AuthService);
    auth.currentUser.set({ email: 'admin@example.com' });
  });

  afterEach(() => httpMock.verify());

  function fail401(url: string) {
    http.patch(url, {}).subscribe({ error: () => undefined });
    httpMock.expectOne(url).flush({ message: 'Authentication required' }, { status: 401, statusText: 'Unauthorized' });
  }

  it('redirects to the login page when the session expires inside the panel', () => {
    router.url = '/admin/projects';
    fail401('/projects/1');

    expect(auth.currentUser()).toBeNull();
    expect(toastr.warning).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledWith(['/admin/login']);
  });

  it('warns only once when several requests fail together', () => {
    router.url = '/admin/projects';
    fail401('/projects/1');
    fail401('/projects/2');

    expect(toastr.warning).toHaveBeenCalledTimes(1);
    expect(router.navigate).toHaveBeenCalledTimes(1);
  });

  it('does not redirect on public pages', () => {
    router.url = '/projects';
    fail401('/projects/1');

    expect(router.navigate).not.toHaveBeenCalled();
    expect(auth.currentUser()).not.toBeNull();
  });

  it('does not redirect for the auth probes', () => {
    router.url = '/admin/projects';
    fail401('/auth/me');

    expect(router.navigate).not.toHaveBeenCalled();
  });
});
