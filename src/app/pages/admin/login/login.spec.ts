import { TestBed } from '@angular/core/testing';
import { HttpErrorResponse } from '@angular/common/http';
import { Router } from '@angular/router';
import { of, throwError } from 'rxjs';
import { AdminLogin } from './login';
import { AuthService } from '../../../services/auth.service';

describe('AdminLogin', () => {
  const login = vi.fn();
  const navigate = vi.fn();

  beforeEach(async () => {
    login.mockReset();
    navigate.mockReset();
    await TestBed.configureTestingModule({
      imports: [AdminLogin],
      providers: [
        { provide: AuthService, useValue: { login } },
        { provide: Router, useValue: { navigate } },
      ],
    }).compileComponents();
  });

  function setup() {
    const fixture = TestBed.createComponent(AdminLogin);
    fixture.detectChanges();
    const component = fixture.componentInstance;
    component.form.setValue({ email: 'admin@example.com', password: 'secret' });
    return { fixture, component };
  }

  it('goes to the panel after a successful login', () => {
    login.mockReturnValue(of({ email: 'admin@example.com' }));
    const { component } = setup();

    component.onSubmit();

    expect(login).toHaveBeenCalledWith('admin@example.com', 'secret');
    expect(navigate).toHaveBeenCalledWith(['/admin']);
  });

  it('shows a generic error and clears the password on wrong credentials', () => {
    login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 401 })));
    const { fixture, component } = setup();

    component.onSubmit();
    fixture.detectChanges();

    expect(navigate).not.toHaveBeenCalled();
    expect(component.form.controls.password.value).toBe('');
    expect(component.form.controls.email.value).toBe('admin@example.com');
    expect((fixture.nativeElement as HTMLElement).querySelector('[role="alert"]')?.textContent).toContain('Correo o contraseña incorrectos');
  });

  it('asks to wait when there are too many attempts', () => {
    login.mockReturnValue(throwError(() => new HttpErrorResponse({ status: 429 })));
    const { component } = setup();

    component.onSubmit();

    expect(component.error()).toContain('Demasiados intentos');
  });

  it('does not call the API with an invalid form', () => {
    const { component } = setup();
    component.form.setValue({ email: 'not-an-email', password: '' });

    component.onSubmit();

    expect(login).not.toHaveBeenCalled();
  });
});
