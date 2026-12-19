import { loadRemote } from '@module-federation/enhanced/runtime';
import { Route } from '@angular/router';

export const appRoutes: Route[] = [
  {
    path: '',
    loadComponent: () => import('./blotter/blotter-page.component').then((m) => m.BlotterPageComponent),
    children: [
      {
        path: 'ticket',
        // The order ticket is a separate Nx app, fetched through Module Federation when the route opens.
        loadChildren: () => loadRemote<{ remoteRoutes: Route[] }>('orderTicket/Routes').then((m) => m?.remoteRoutes ?? []),
      },
    ],
  },
  { path: '**', redirectTo: '' },
];
