import { Routes } from '@angular/router';
import { adminGuard } from './core/admin.guard';

export const routes: Routes = [
  {
    path: 'login',
    title: 'Entrar · SkyFence',
    loadComponent: () => import('./features/login/login').then((m) => m.Login),
  },
  {
    path: '',
    canActivate: [adminGuard],
    canActivateChild: [adminGuard],
    loadComponent: () => import('./features/shell/shell').then((m) => m.Shell),
    children: [
      { path: '', pathMatch: 'full', redirectTo: 'zonas' },
      {
        path: 'zonas',
        title: 'Zonas · SkyFence',
        loadComponent: () => import('./features/zones/zones').then((m) => m.Zones),
      },
      {
        path: 'alertas',
        title: 'Alertas · SkyFence',
        loadComponent: () => import('./features/alerts/alerts').then((m) => m.Alerts),
      },
      {
        path: 'usuarios',
        title: 'Usuarios · SkyFence',
        loadComponent: () => import('./features/users/users').then((m) => m.Users),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
