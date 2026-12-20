import { Routes } from '@angular/router';
import { adminGuard, guestGuard } from '../../guards/admin.guards';

export const adminRoutes: Routes = [
  {
    path: 'login',
    canActivate: [guestGuard],
    loadComponent: () => import('./login/login').then((m) => m.AdminLogin),
  },
  {
    path: '',
    canActivate: [adminGuard],
    loadComponent: () => import('./layout/admin-layout').then((m) => m.AdminLayout),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'projects' },
      { path: 'projects', loadComponent: () => import('./projects/admin-projects').then((m) => m.AdminProjects) },
      { path: 'technologies', loadComponent: () => import('./technologies/admin-technologies').then((m) => m.AdminTechnologies) },
      { path: 'services', loadComponent: () => import('./services/admin-services').then((m) => m.AdminServices) },
    ],
  },
];
