import { TestBed } from '@angular/core/testing';
import { provideRouter, Router, UrlTree } from '@angular/router';
import { firstValueFrom, Observable, of } from 'rxjs';
import { adminGuard, guestGuard } from './admin.guards';
import { AuthService } from '../services/auth.service';

describe('admin guards', () => {
  const hasSession = vi.fn<() => Observable<boolean>>();

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter([]), { provide: AuthService, useValue: { hasSession } }],
    });
  });

  const run = (guard: typeof adminGuard) =>
    firstValueFrom(TestBed.runInInjectionContext(() => guard({} as never, {} as never)) as Observable<boolean | UrlTree>);
  const url = (result: boolean | UrlTree) => (result instanceof UrlTree ? TestBed.inject(Router).serializeUrl(result) : result);

  it('adminGuard sends visitors without a session to the login page', async () => {
    hasSession.mockReturnValue(of(false));
    expect(url(await run(adminGuard))).toBe('/admin/login');
  });

  it('adminGuard lets the admin in', async () => {
    hasSession.mockReturnValue(of(true));
    expect(await run(adminGuard)).toBe(true);
  });

  it('guestGuard sends a logged-in admin to the panel', async () => {
    hasSession.mockReturnValue(of(true));
    expect(url(await run(guestGuard))).toBe('/admin');
  });

  it('guestGuard shows the login page without a session', async () => {
    hasSession.mockReturnValue(of(false));
    expect(await run(guestGuard)).toBe(true);
  });
});
