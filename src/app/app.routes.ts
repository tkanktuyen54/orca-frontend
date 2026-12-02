import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    pathMatch: 'full',
    loadComponent: () => import('./workspace.component').then((file) => file.WorkspaceComponent),
  },
  {
    path: 'internal-fuel-station',
    title: 'Cây dầu nội bộ',
    loadComponent: () =>
      import('./features/internal-fuel-stations/fuel-station-list.component').then(
        (file) => file.FuelStationListComponent,
      ),
  },
];
