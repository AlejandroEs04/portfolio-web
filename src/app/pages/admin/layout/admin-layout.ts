import { Component, inject } from '@angular/core';
import { Router, RouterLink, RouterLinkActive, RouterOutlet } from '@angular/router';
import { AuthService } from '../../../services/auth.service';

@Component({
  selector: 'app-admin-layout',
  imports: [RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './admin-layout.html',
})
export class AdminLayout {
  protected auth = inject(AuthService);
  private router = inject(Router);

  readonly sections = [
    { path: 'projects', label: 'Proyectos' },
    { path: 'technologies', label: 'Tecnologías' },
    { path: 'services', label: 'Servicios' },
  ];

  logout() {
    this.auth.logout().subscribe({
      complete: () => this.router.navigate(['/admin/login']),
    });
  }
}
