import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Observable, Subscription } from 'rxjs';
import { HlmCheckbox } from '../../../components/checkbox/hlm-checkbox';
import { PurchaseApi } from '../purchase-api.service';
import { PurchaseConfirmDialogComponent } from '../purchase-confirm-dialog.component';
import { purchaseProblem } from '../purchase-errors';
import {
  fileNameOf,
  formatDateTime,
  formatMoney,
  formatNumber,
  initial,
  initials,
  saveBlob,
  supplierMark,
} from '../purchase-format';
import {
  EmployeeRef,
  ListFilter,
  ListKind,
  Lookups,
  OrderRow,
  Page,
  PAGE_SIZES,
  PlanRow,
  RequestAction,
  RequestRow,
  STATUS_LABELS,
  AnyStatus,
  SupplierBrief,
  SupplierRef,
} from '../purchase-plans.model';
import { PurchaseRejectDialogComponent } from '../purchase-reject-dialog.component';
import {
  PurchaseShellComponent,
  PurchaseToaster,
} from '../purchase-shell/purchase-shell.component';
import { PurchaseStatusTagComponent } from '../purchase-status-tag.component';
import {
  ColumnDef,
  ColumnKey,
  defaultVisible,
  GROUP_OPTIONS,
  GroupKey,
  PURCHASE_COLUMNS,
  STATUS_OPTIONS,
} from './purchase-columns';

export const SEARCH_DEBOUNCE_MS = 300;
type Tab = 'plans' | 'orders';
type View = 'official' | 'requests';
type Row = RequestRow | PlanRow | OrderRow;
type Menu = 'group' | 'columns' | null;

interface RowGroup {
  label: string;
  rows: Row[];
}

/** UC12.01.01 và UC12.01.07: tab Đơn mua / Kế hoạch mua (Chính thức, Chờ duyệt) theo frame 542:7351, 5167:21487, 1776:13249. */
@Component({
  selector: 'app-purchase-list',
  imports: [
    HlmCheckbox,
    PurchaseShellComponent,
    PurchaseStatusTagComponent,
    PurchaseConfirmDialogComponent,
    PurchaseRejectDialogComponent,
  ],
  providers: [PurchaseApi],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './purchase-list.component.html',
  styleUrls: [
    '../purchase-ui.scss',
    './purchase-list.component.scss',
    './purchase-list-table.scss',
  ],
})
export class PurchaseListComponent {
  private readonly api = inject(PurchaseApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toaster = inject(PurchaseToaster);

  protected readonly pageSizes = PAGE_SIZES;
  protected readonly groupOptions = GROUP_OPTIONS;
  protected readonly statusLabels = STATUS_LABELS;

  protected readonly tab = signal<Tab>('plans');
  protected readonly view = signal<View>('official');
  protected readonly lookups = signal<Lookups | null>(null);
  protected readonly lookupError = signal<string | null>(null);
  protected readonly suppliers = signal<SupplierRef[]>([]);
  protected readonly employees = signal<EmployeeRef[]>([]);

  protected readonly filter = signal<ListFilter>({});
  protected readonly page = signal(1);
  protected readonly pageSize = signal(50);
  protected readonly rows = signal<Row[]>([]);
  protected readonly totalCount = signal(0);
  protected readonly pendingCount = signal<number | null>(null);
  protected readonly loading = signal(false);
  protected readonly loadError = signal<string | null>(null);
  protected readonly searchText = signal('');
  protected readonly showFilters = signal(true);
  protected readonly menu = signal<Menu>(null);
  protected readonly group = signal<GroupKey>('');
  protected readonly visible = signal<Record<ListKind, ColumnKey[]>>({
    requests: defaultVisible('requests'),
    plans: defaultVisible('plans'),
    orders: defaultVisible('orders'),
  });
  protected readonly selected = signal<number[]>([]);
  protected readonly exportBusy = signal(false);
  protected readonly bulkRejecting = signal(false);
  protected readonly bulkBusy = signal(false);
  protected readonly bulkError = signal<string | null>(null);
  protected readonly cancelling = signal<OrderRow | null>(null);
  protected readonly cancelBusy = signal(false);
  protected readonly rowMenuOpen = signal<number | null>(null);
  protected readonly rowRejecting = signal<RequestRow | null>(null);
  protected readonly rowConfirm = signal<{ row: RequestRow; action: 'delete' | 'recall' } | null>(
    null,
  );
  protected readonly rowBusy = signal(false);
  protected readonly rowError = signal<string | null>(null);
  protected readonly searchHint = computed(() =>
    this.kind() === 'requests'
      ? 'Tìm theo mã yêu cầu, tên người phụ trách, tên nhà cung cấp đề xuất'
      : this.kind() === 'plans'
        ? 'Tìm theo mã kế hoạch, nhà cung cấp, người phụ trách (không tìm theo trạng thái)'
        : 'Tìm theo mã đơn mua, mã kế hoạch, nhà cung cấp, người phụ trách',
  );

  protected readonly kind = computed<ListKind>(() =>
    this.tab() === 'orders' ? 'orders' : this.view() === 'requests' ? 'requests' : 'plans',
  );
  protected readonly canSeeRequests = computed(() => {
    const permissions = this.lookups()?.permissions;
    return !!permissions && (permissions.create || permissions.approve);
  });
  protected readonly canCreate = computed(
    () => this.kind() === 'requests' && !!this.lookups()?.permissions.create,
  );
  protected readonly canApprove = computed(() => !!this.lookups()?.permissions.approve);
  protected readonly columnWidths = computed<Partial<Record<ColumnKey, string>>>(() => {
    switch (this.kind()) {
      case 'plans':
        return {
          code: '@min-[1400px]:w-[200px]',
          listedPricePerLiter: '@min-[1400px]:w-[220px]',
          responsible: '@min-[1400px]:w-[352px]',
        };
      case 'orders':
        return {
          code: '@min-[1400px]:w-[148px]',
          supplier: '@min-[1400px]:w-[300px]',
          responsible: '@min-[1400px]:w-[240px]',
        };
      case 'requests':
        return { code: 'w-[152px]' };
    }
  });
  protected readonly columns = computed<ColumnDef[]>(() => {
    const keys = this.visible()[this.kind()];
    return PURCHASE_COLUMNS[this.kind()].filter(
      (column) => column.fixed || keys.includes(column.key),
    );
  });
  protected readonly allColumns = computed(() => PURCHASE_COLUMNS[this.kind()]);
  protected readonly statusOptions = computed(() => STATUS_OPTIONS[this.kind()]);
  protected readonly hasFilters = computed(() =>
    Object.entries(this.filter()).some(
      ([, value]) => value !== null && value !== undefined && value !== '',
    ),
  );
  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.totalCount() / this.pageSize())),
  );
  protected readonly pages = computed(() => pageWindow(this.page(), this.pageCount()));
  protected readonly selectable = computed(() =>
    this.kind() === 'requests' && this.canApprove()
      ? (this.rows() as RequestRow[])
          .filter((row) => row.status === 'pendingApproval')
          .map((row) => row.id)
      : [],
  );
  protected readonly allSelected = computed(
    () =>
      this.selectable().length > 0 && this.selectable().every((id) => this.selected().includes(id)),
  );
  protected readonly groups = computed<RowGroup[]>(() => groupRows(this.rows(), this.group()));

  private currentActor: string | null = null;
  private searchTimer?: ReturnType<typeof setTimeout>;
  private listSubscription?: Subscription;

  constructor() {
    const subscription = this.route.queryParamMap.subscribe((query) => {
      const actor = query.get('actor');
      const actorChanged = this.lookups() !== null && actor !== this.currentActor;
      this.currentActor = actor;
      this.api.useActor(actor);
      this.tab.set(query.get('tab') === 'orders' ? 'orders' : 'plans');
      this.view.set(query.get('view') === 'requests' ? 'requests' : 'official');
      if (!this.lookups() || actorChanged) this.loadLookups();
      else this.resetAndLoad();
    });
    inject(DestroyRef).onDestroy(() => {
      subscription.unsubscribe();
      this.listSubscription?.unsubscribe();
      clearTimeout(this.searchTimer);
    });
  }

  protected loadLookups(): void {
    this.lookupError.set(null);
    this.api.lookups().subscribe({
      next: (lookups) => {
        this.lookups.set(lookups);
        if (this.view() === 'requests' && !this.canSeeRequests()) this.view.set('official');
        this.api.suppliers().subscribe((suppliers) => this.suppliers.set(suppliers));
        this.api.employees().subscribe((employees) => this.employees.set(employees));
        this.resetAndLoad();
      },
      error: async (error) => this.lookupError.set((await purchaseProblem(error)).message),
    });
  }

  protected changeTab(tab: Tab, view: View = 'official'): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { tab, view: tab === 'plans' ? view : null },
      queryParamsHandling: 'merge',
    });
  }

  protected typeSearch(value: string): void {
    this.searchText.set(value);
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(
      () => this.updateFilter({ search: value.trim() || null }),
      SEARCH_DEBOUNCE_MS,
    );
  }

  protected updateFilter(change: Partial<ListFilter>): void {
    this.filter.update((current) => ({ ...current, ...change }));
    this.page.set(1);
    this.load();
  }

  protected numberOrNull(value: string): number | null {
    const digits = value.replace(/[^\d]/g, '');
    return digits ? Number(digits) : null;
  }

  protected clearFilters(): void {
    clearTimeout(this.searchTimer);
    this.searchText.set('');
    this.filter.set({});
    this.page.set(1);
    this.load();
  }

  protected goToPage(page: number): void {
    if (page < 1 || page > this.pageCount() || page === this.page()) return;
    this.page.set(page);
    this.load();
  }

  protected changePageSize(size: string): void {
    this.pageSize.set(Number(size));
    this.page.set(1);
    this.load();
  }

  protected toggleColumn(key: ColumnKey): void {
    const kind = this.kind();
    this.visible.update((current) => {
      const keys = current[kind];
      return {
        ...current,
        [kind]: keys.includes(key) ? keys.filter((item) => item !== key) : [...keys, key],
      };
    });
  }

  protected isVisible(key: ColumnKey): boolean {
    return this.visible()[this.kind()].includes(key);
  }

  protected toggleMenu(menu: Menu): void {
    this.menu.set(this.menu() === menu ? null : menu);
  }

  protected toggleRow(id: number, checked: boolean): void {
    this.selected.update((current) =>
      checked ? [...new Set([...current, id])] : current.filter((item) => item !== id),
    );
  }

  protected toggleAll(checked: boolean): void {
    this.selected.set(checked ? this.selectable() : []);
  }

  protected openRow(row: Row): void {
    const kind = this.kind();
    const path =
      kind === 'requests'
        ? ['requests', row.id]
        : kind === 'plans'
          ? ['plans', row.id]
          : ['orders', row.id];
    void this.router.navigate(['/purchase-plans', ...path], { queryParamsHandling: 'merge' });
  }

  protected create(): void {
    void this.router.navigate(['/purchase-plans/requests/new'], { queryParamsHandling: 'merge' });
  }

  protected export(): void {
    const kind = this.kind();
    this.exportBusy.set(true);
    const columns = this.columns().map((column) => column.key);
    this.api.exportList(kind, { ...this.filter() }, columns).subscribe({
      next: (response) => {
        this.exportBusy.set(false);
        saveBlob(response.body ?? new Blob(), fileNameOf(response.headers, kind + '.xlsx'));
      },
      error: async (error) => {
        this.exportBusy.set(false);
        this.notify((await purchaseProblem(error)).message, 'error');
      },
    });
  }

  protected confirmBulkReject(reason: string): void {
    this.bulkBusy.set(true);
    this.bulkError.set(null);
    this.api.bulkReject(this.selected(), reason).subscribe({
      next: (result) => {
        this.bulkBusy.set(false);
        this.bulkRejecting.set(false);
        this.selected.set([]);
        const skipped = result.skippedCount
          ? ` ${result.skippedCount} yêu cầu không từ chối được.`
          : '';
        this.notify(
          `Đã từ chối ${result.succeededCount}/${result.totalCount} yêu cầu.${skipped}`,
          result.skippedCount ? 'error' : 'success',
        );
        this.load();
      },
      error: async (error) => {
        this.bulkBusy.set(false);
        this.bulkError.set((await purchaseProblem(error)).message);
      },
    });
  }

  protected confirmCancel(): void {
    const order = this.cancelling();
    if (!order) return;
    this.cancelBusy.set(true);
    this.api.cancelOrder(order.id, order.version).subscribe({
      next: (mutation) => {
        this.cancelBusy.set(false);
        this.cancelling.set(null);
        this.notify(mutation.message);
        this.load();
      },
      error: async (error) => {
        this.cancelBusy.set(false);
        this.cancelling.set(null);
        this.notify((await purchaseProblem(error)).message, 'error');
        this.load();
      },
    });
  }

  // Cột thao tác (Action Matrix UC12.01.01 §3.4, UC12.01.07) ----------------------------------------------------------------

  /** Tối đa 2 icon hiển thị; action phụ vào menu ⋯. */
  protected rowIcons(row: Row): { key: string; label: string; icon: string; tone: string }[] {
    if (this.kind() === 'orders') {
      return this.asOrder(row).availableActions.includes('cancel')
        ? [{ key: 'cancel', label: 'Huỷ đơn', icon: 'purchase-plans/trash.svg', tone: 'neutral' }]
        : [];
    }
    const actions = this.asRequest(row).availableActions;
    const icons: { key: string; label: string; icon: string; tone: string }[] = [];
    if (actions.includes('edit'))
      icons.push({
        key: 'edit',
        label: 'Sửa',
        icon: 'purchase-plans/pencil-line.svg',
        tone: 'neutral',
      });
    if (actions.includes('reject'))
      icons.push({
        key: 'reject',
        label: 'Từ chối',
        icon: 'purchase-plans/x-red.svg',
        tone: 'danger',
      });
    if (actions.includes('approve'))
      icons.push({
        key: 'approve',
        label: 'Phê duyệt',
        icon: 'purchase-plans/check-green.svg',
        tone: 'primary',
      });
    if (actions.includes('recall') && !actions.includes('approve')) {
      icons.push({
        key: 'recall',
        label: 'Thu hồi',
        icon: 'purchase-plans/arrow-u-down-left.svg',
        tone: 'warning',
      });
    }
    return icons;
  }

  protected rowMenu(row: Row): { key: RequestAction; label: string }[] {
    if (this.kind() !== 'requests') return [];
    const actions = this.asRequest(row).availableActions;
    const items: { key: RequestAction; label: string }[] = [];
    if (actions.includes('delete')) items.push({ key: 'delete', label: 'Xoá' });
    if (actions.includes('recall') && actions.includes('approve'))
      items.push({ key: 'recall', label: 'Thu hồi' });
    return items;
  }

  protected runRowAction(row: Row, key: string): void {
    if (key === 'cancel') {
      this.cancelling.set(this.asOrder(row));
      return;
    }
    const request = this.asRequest(row);
    if (key === 'edit') {
      void this.router.navigate(['/purchase-plans/requests', row.id, 'edit'], {
        queryParamsHandling: 'merge',
      });
    } else if (key === 'approve') {
      void this.router.navigate(['/purchase-plans/requests', row.id], {
        queryParams: { mode: 'approve' },
        queryParamsHandling: 'merge',
      });
    } else if (key === 'reject') {
      this.rowError.set(null);
      this.rowRejecting.set(request);
    } else if (key === 'delete' || key === 'recall') {
      this.rowConfirm.set({ row: request, action: key });
    }
  }

  protected confirmRowReject(row: RequestRow, reason: string): void {
    this.rowBusy.set(true);
    this.rowError.set(null);
    this.api.reject(row.id, { version: row.version, reason }).subscribe({
      next: (mutation) => {
        this.rowBusy.set(false);
        this.rowRejecting.set(null);
        this.notify(mutation.message);
        this.load();
      },
      error: async (error) => {
        this.rowBusy.set(false);
        this.rowError.set((await purchaseProblem(error)).message);
      },
    });
  }

  protected confirmRowAction(): void {
    const pending = this.rowConfirm();
    if (!pending) return;
    this.rowBusy.set(true);
    const request =
      pending.action === 'delete'
        ? this.api.deleteRequest(pending.row.id, pending.row.version)
        : this.api.recall(pending.row.id, pending.row.version);
    request.subscribe({
      next: (mutation) => {
        this.rowBusy.set(false);
        this.rowConfirm.set(null);
        this.notify(mutation.message);
        this.load();
      },
      error: async (error) => {
        this.rowBusy.set(false);
        this.rowConfirm.set(null);
        this.notify((await purchaseProblem(error)).message, 'error');
        this.load();
      },
    });
  }

  // Ô hiển thị --------------------------------------------------------------------------------------------------------------

  protected asRequest(row: Row): RequestRow {
    return row as RequestRow;
  }

  protected asPlan(row: Row): PlanRow {
    return row as PlanRow;
  }

  protected asOrder(row: Row): OrderRow {
    return row as OrderRow;
  }

  protected supplierOf(row: Row): SupplierBrief | null {
    return 'supplier' in row ? row.supplier : null;
  }

  protected rowStatus(row: Row): AnyStatus {
    return row.status;
  }

  protected readonly money = formatMoney;
  protected readonly number = formatNumber;
  protected readonly dateTime = formatDateTime;
  protected readonly initial = initial;
  protected readonly initials = initials;
  protected readonly mark = supplierMark;

  private resetAndLoad(): void {
    clearTimeout(this.searchTimer);
    // Rows and actions belong to the previous tab until the new response arrives.
    this.rows.set([]);
    this.rowMenuOpen.set(null);
    this.totalCount.set(0);
    this.searchText.set('');
    this.filter.set({});
    this.page.set(1);
    this.selected.set([]);
    this.menu.set(null);
    this.load();
  }

  private load(): void {
    if (!this.lookups()?.permissions.view) return;
    const kind = this.kind();
    if (kind === 'requests' && !this.canSeeRequests()) return;
    const query: ListFilter = { ...this.filter(), page: this.page(), pageSize: this.pageSize() };
    const request: Observable<Page<Row>> =
      kind === 'requests'
        ? this.api.requests(query)
        : kind === 'plans'
          ? this.api.plans(query)
          : this.api.orders(query);
    this.loading.set(true);
    this.loadError.set(null);
    this.listSubscription?.unsubscribe();
    this.listSubscription = request.subscribe({
      next: (page) => {
        this.loading.set(false);
        this.rows.set(page.items);
        this.totalCount.set(page.totalCount);
        if (page.pendingCount !== undefined) this.pendingCount.set(page.pendingCount);
        this.selected.update((current) =>
          current.filter((id) => page.items.some((row) => row.id === id)),
        );
      },
      error: async (error) => {
        this.loading.set(false);
        this.rows.set([]);
        this.totalCount.set(0);
        this.loadError.set((await purchaseProblem(error)).message);
      },
    });
    if (kind !== 'requests' && this.canSeeRequests() && this.pendingCount() === null) {
      this.api.requests({ page: 1, pageSize: 1 }).subscribe({
        next: (page) => this.pendingCount.set(page.pendingCount ?? 0),
        error: () => undefined,
      });
    }
  }

  private notify(message: string, tone: 'success' | 'error' = 'success'): void {
    this.toaster.notify(message, tone);
  }
}

function pageWindow(current: number, count: number): (number | null)[] {
  if (count <= 7) return Array.from({ length: count }, (_, index) => index + 1);
  const pages = new Set(
    [1, 2, current - 1, current, current + 1, count - 1, count].filter(
      (page) => page >= 1 && page <= count,
    ),
  );
  const sorted = [...pages].sort((a, b) => a - b);
  const result: (number | null)[] = [];
  sorted.forEach((page, index) => {
    if (index > 0 && page - sorted[index - 1] > 1) result.push(null);
    result.push(page);
  });
  return result;
}

/** Nhóm trên trang hiện tại (Q19), giữ thứ tự xuất hiện đầu tiên của từng nhóm. */
function groupRows(rows: Row[], key: GroupKey): RowGroup[] {
  if (!key) return [{ label: '', rows }];
  const groups = new Map<string, Row[]>();
  for (const row of rows) {
    const label =
      key === 'status'
        ? STATUS_LABELS[row.status]
        : key === 'responsible'
          ? (row.responsible?.fullName ?? 'Chưa có người phụ trách')
          : 'supplier' in row
            ? row.supplier.name
            : (row as RequestRow).suppliers.map((supplier) => supplier.name).join(', ') ||
              'Chưa chọn nhà cung cấp';
    groups.set(label, [...(groups.get(label) ?? []), row]);
  }
  return [...groups].map(([label, items]) => ({ label, rows: items }));
}
