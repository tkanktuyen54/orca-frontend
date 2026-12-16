import { Routes } from '@angular/router';
import { leaveEditor } from './features/purchase-plans/purchase-editor/purchase-leave.guard';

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
  {
    path: 'postpaid-payments',
    pathMatch: 'full',
    redirectTo: 'postpaid-payments/purchase',
  },
  {
    path: 'postpaid-payments/purchase',
    title: 'Thanh toán trả sau',
    loadComponent: () =>
      import('./features/postpaid-payments/postpaid-overview.component').then(
        (file) => file.PostpaidOverviewComponent,
      ),
  },
  {
    path: 'purchase-plans',
    title: 'Mua dầu',
    loadComponent: () =>
      import('./features/purchase-plans/purchase-list/purchase-list.component').then(
        (file) => file.PurchaseListComponent,
      ),
  },
  {
    path: 'purchase-plans/requests/new',
    title: 'Tạo kế hoạch mua dầu',
    canDeactivate: [leaveEditor],
    loadComponent: () =>
      import('./features/purchase-plans/purchase-editor/purchase-editor.component').then(
        (file) => file.PurchaseEditorComponent,
      ),
  },
  {
    path: 'purchase-plans/requests/:id/edit',
    title: 'Sửa kế hoạch mua dầu',
    canDeactivate: [leaveEditor],
    loadComponent: () =>
      import('./features/purchase-plans/purchase-editor/purchase-editor.component').then(
        (file) => file.PurchaseEditorComponent,
      ),
  },
  {
    path: 'purchase-plans/requests/:id',
    title: 'Kế hoạch mua dầu',
    loadComponent: () =>
      import('./features/purchase-plans/purchase-detail/purchase-request-detail.component').then(
        (file) => file.PurchaseRequestDetailComponent,
      ),
  },
  {
    path: 'purchase-plans/plans/:id',
    title: 'Kế hoạch mua dầu',
    loadComponent: () =>
      import('./features/purchase-plans/purchase-detail/purchase-plan-detail.component').then(
        (file) => file.PurchasePlanDetailComponent,
      ),
  },
  {
    path: 'purchase-plans/orders/:id',
    title: 'Chi tiết mua dầu',
    loadComponent: () =>
      import('./features/purchase-plans/purchase-detail/purchase-order-detail.component').then(
        (file) => file.PurchaseOrderDetailComponent,
      ),
  },
];
