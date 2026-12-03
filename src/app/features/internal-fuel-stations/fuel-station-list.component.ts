import { HlmTableContainer } from '../../components/table/hlm-table';
import { HlmSelectImports } from '../../components/select';
import { HlmLabel } from '../../components/label/hlm-label';
import { HlmTextarea } from '../../components/textarea/hlm-textarea';
import { HlmNativeDialog } from '../../components/dialog/hlm-native-dialog';
import { HlmTabNav, HlmTabNavTrigger } from '../../components/tabs/hlm-tab-nav';
import { HlmPagination, HlmPaginationEllipsis } from '../../components/pagination/hlm-pagination';
import { HlmBadge } from '../../components/badge/hlm-badge';
import { CdkScrollable } from '@angular/cdk/scrolling';
import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  effect,
  ElementRef,
  inject,
  Injector,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, RouterLink } from '@angular/router';
import { FormsModule } from '@angular/forms';
import { firstValueFrom, Observable } from 'rxjs';
import { HlmButtonImports } from '../../components/button';
import { downloadFuelFile, FuelStationApi } from './fuel-station-api.service';
import { fuelError, fuelMessage } from './fuel-station-errors';
import { FuelStationPanelComponent } from './fuel-station-panel.component';
import { REQUEST_COLUMNS } from './fuel-station-list.constant';
import { FuelStationTableOfficialComponent } from './fuel-station-table-official/fuel-station-table-official.component';
import { FuelStationTableRequestComponent } from './fuel-station-table-request/fuel-station-table-request.component';
import { FuelGroupField, FuelRequestSelection } from './fuel-station-table.model';
import {
  FuelStationToolbarComponent,
  FuelToolbarMenu,
} from './fuel-station-toolbar/fuel-station-toolbar.component';
import {
  ACTION_LABELS,
  BulkAction,
  BulkResult,
  FuelFilters,
  FuelLookups,
  FuelPage,
  FuelPanel,
  FuelTab,
  RequestAction,
  RequestPage,
  RequestRow,
  StationRow,
} from './fuel-station.model';

type Confirmation = { action: BulkAction; count: number };
const emptyColumns: Record<FuelTab, readonly string[]> = {
  official: ['name', 'status', 'representative', 'address'],
  requests: REQUEST_COLUMNS.map(({ key }) => key),
};

@Component({
  selector: 'app-fuel-station-list',
  imports: [
    CdkScrollable,
    HlmTableContainer,
    HlmSelectImports,
    HlmLabel,
    HlmTextarea,
    HlmNativeDialog,
    HlmTabNav,
    HlmTabNavTrigger,
    HlmPagination,
    HlmPaginationEllipsis,
    HlmBadge,
    RouterLink,
    FormsModule,
    HlmButtonImports,
    FuelStationPanelComponent,
    FuelStationTableOfficialComponent,
    FuelStationTableRequestComponent,
    FuelStationToolbarComponent,
  ],
  providers: [FuelStationApi],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './fuel-station-list.component.html',
  styleUrls: [
    './fuel-station-ui.scss',
    './fuel-station-shell.scss',
    './fuel-station-list.component.scss',
  ],
})
export class FuelStationListComponent {
  private readonly api = inject(FuelStationApi);
  private readonly route = inject(ActivatedRoute);
  private readonly injector = inject(Injector);
  private readonly tableScroll = viewChild<ElementRef<HTMLDivElement>>('tableScroll');

  protected readonly tab = signal<FuelTab>('official');
  protected readonly lookups = signal<FuelLookups | null>(null);
  protected readonly lookupError = signal('');
  protected readonly rows = signal<StationRow[]>([]);
  protected readonly requests = signal<RequestRow[]>([]);
  protected readonly total = signal(0);
  protected readonly pending = signal<number | null>(null);
  protected readonly page = signal(1);
  protected readonly pageSize = signal(50);
  protected readonly pageSizes = [10, 20, 50, 100] as const;
  protected readonly pageCount = computed(() =>
    Math.max(1, Math.ceil(this.total() / this.pageSize())),
  );
  protected readonly pages = computed(() =>
    Array.from({ length: this.pageCount() }, (_, index) => index + 1).filter(
      (page) => page === 1 || page === this.pageCount() || Math.abs(page - this.page()) <= 2,
    ),
  );
  protected readonly loading = signal(false);
  protected readonly loadError = signal('');
  protected readonly search = signal('');
  protected readonly filters = signal<FuelFilters>({});
  protected readonly menu = signal<FuelToolbarMenu | null>(null);
  protected readonly groupField = signal<FuelGroupField>('');
  protected readonly collapsed = signal(false);
  protected readonly exportBusy = signal(false);
  protected readonly panel = signal<FuelPanel | null>(null);
  protected readonly confirmation = signal<Confirmation | null>(null);
  protected readonly result = signal<BulkResult | null>(null);
  protected readonly reason = signal('');
  protected readonly actionBusy = signal(false);
  protected readonly actionError = signal('');
  protected readonly notice = signal('');
  protected readonly noticeError = signal(false);
  protected readonly visibleColumns = signal(emptyColumns);
  private readonly reload = signal(0);
  private readonly selection = signal(new Set<number>());
  private readonly exclusions = signal(new Set<number>());
  protected readonly allMatching = signal(false);
  protected readonly selectionBusy = signal(false);
  private readonly matchingCount = signal(0);
  private selectionVersion = 0;
  private searchTimer?: ReturnType<typeof setTimeout>;
  private noticeTimer?: ReturnType<typeof setTimeout>;
  private pendingVersion = 0;

  protected readonly canSeeRequests = computed(() => {
    const permissions = this.lookups()?.permissions;
    return !!(permissions?.create || permissions?.approve);
  });
  protected readonly canApprove = computed(() => this.lookups()?.permissions.approve ?? false);
  protected readonly selectedCount = computed(() =>
    this.allMatching() ? this.matchingCount() - this.exclusions().size : this.selection().size,
  );
  protected readonly requestSelection = computed<FuelRequestSelection>(() => {
    const allMatching = this.allMatching();
    const count = this.selectedCount();
    const status = this.filters().status;
    return {
      permitted: this.canApprove(),
      checked: allMatching && count > 0,
      indeterminate: allMatching ? count < this.matchingCount() : count > 0,
      disabled:
        this.loading() ||
        !!this.loadError() ||
        this.selectionBusy() ||
        !this.total() ||
        (!!status && status !== 'pendingApproval'),
      busy: this.selectionBusy(),
      ids: new Set(
        this.requests()
          .filter((row) => this.selected(row))
          .map((row) => row.id),
      ),
    };
  });
  protected readonly creatorOptions = computed(() => {
    const values = new Map(this.knownCreators());
    const actor = this.lookups()?.actor;
    if (actor) values.set(actor.id, actor.name);
    return [...values.entries()];
  });
  private readonly knownCreators = signal(new Map<number, string>());

  protected readonly actions = ACTION_LABELS;
  protected readonly errorText = fuelMessage;
  protected readonly navigation = [
    { label: 'Cây dầu mua ngoài', icon: 'map-pin' },
    { label: 'Chi nhánh', icon: 'map-pin' },
    { label: 'Xưởng', icon: 'factory' },
    { label: 'Phương tiện vận tải', icon: 'truck' },
  ];

  constructor() {
    this.api.useActor(this.route.snapshot.queryParamMap.get('actor'));
    inject(DestroyRef).onDestroy(() => {
      clearTimeout(this.searchTimer);
      clearTimeout(this.noticeTimer);
    });
    void this.loadLookups();
    effect((onCleanup) => {
      this.reload();
      const lookups = this.lookups();
      const tab = this.tab();
      const filters = this.filters();
      const page = this.page();
      const pageSize = this.pageSize();
      if (!lookups?.permissions.view) return;

      this.loading.set(true);
      this.loadError.set('');
      let active = true;
      const request: Observable<FuelPage<StationRow> | RequestPage> =
        tab === 'official'
          ? this.api.official(filters, page, pageSize)
          : this.api.requests(filters, page, pageSize);
      const subscription = request.subscribe({
        next: (response) => {
          if ('pendingCount' in response) {
            this.requests.set(response.items);
            this.pending.set(response.pendingCount);
            this.knownCreators.update(
              (previous) =>
                new Map([
                  ...previous,
                  ...response.items.map(
                    (row) => [row.createdById, row.createdByDisplayName] as const,
                  ),
                ]),
            );
          } else {
            this.rows.set(response.items);
          }
          this.total.set(response.totalCount);
          this.loading.set(false);
          if (page > this.pageCount()) this.page.set(this.pageCount());
        },
        error: async (error: unknown) => {
          const message = await fuelError(error);
          if (active) {
            this.loadError.set(message);
            this.loading.set(false);
          }
        },
      });
      onCleanup(() => {
        active = false;
        subscription.unsubscribe();
      });
    });
  }

  protected async loadLookups(): Promise<void> {
    this.lookupError.set('');
    try {
      this.lookups.set(await firstValueFrom(this.api.lookups()));
      void this.refreshPending();
    } catch (error) {
      this.lookupError.set(await fuelError(error));
    }
  }

  protected changeTab(tab: FuelTab): void {
    if (tab === this.tab()) return;
    clearTimeout(this.searchTimer);
    this.tab.set(tab);
    this.search.set('');
    this.filters.set({});
    this.page.set(1);
    this.total.set(0);
    this.rows.set([]);
    this.requests.set([]);
    this.groupField.set('');
    this.menu.set(null);
    this.resetSelection();
    afterNextRender(
      {
        write: () => {
          const table = this.tableScroll()?.nativeElement;
          if (table) {
            table.scrollLeft = 0;
            table.scrollTop = 0;
          }
        },
      },
      { injector: this.injector },
    );
  }

  protected changeSearch(value: string): void {
    this.search.set(value);
    this.resetSelection();
    clearTimeout(this.searchTimer);
    this.searchTimer = setTimeout(() => this.changeFilter('search', value.trim()), 300);
  }

  protected changeFilter<K extends keyof FuelFilters>(key: K, value: FuelFilters[K]): void {
    this.updateFilters({ [key]: value });
  }

  protected updateFilters(changes: Partial<FuelFilters>): void {
    const normalized = Object.fromEntries(
      Object.entries(changes).map(([key, value]) => [
        key,
        value || value === 0 ? value : undefined,
      ]),
    );
    this.filters.update((filters) => ({ ...filters, ...normalized }));
    this.page.set(1);
    this.resetSelection();
  }

  protected clearFilters(): void {
    clearTimeout(this.searchTimer);
    this.search.set('');
    this.filters.set({});
    this.page.set(1);
    this.resetSelection();
  }

  protected setPageSize(size: number): void {
    this.pageSize.set(size);
    this.page.set(1);
  }
  protected retryList(): void {
    this.reload.update((value) => value + 1);
  }
  protected toggleMenu(menu: FuelToolbarMenu): void {
    this.menu.update((value) => (value === menu ? null : menu));
  }

  protected toggleColumn(key: string): void {
    if (key === 'name' || key === 'actions') return;
    const tab = this.tab();
    this.visibleColumns.update((columns) => ({
      ...columns,
      [tab]: columns[tab].includes(key)
        ? columns[tab].filter((column) => column !== key)
        : [...columns[tab], key],
    }));
  }

  protected async export(): Promise<void> {
    this.exportBusy.set(true);
    try {
      const tab = this.tab();
      downloadFuelFile(
        await firstValueFrom(this.api.export(tab, this.filters())),
        tab === 'official' ? 'cay-dau-noi-bo.xlsx' : 'yeu-cau-cay-dau.xlsx',
      );
    } catch (error) {
      this.notify(await fuelError(error), true);
    } finally {
      this.exportBusy.set(false);
    }
  }

  protected openDetail(id: number): void {
    this.menu.set(null);
    this.panel.set(this.tab() === 'official' ? { kind: 'official', id } : { kind: 'request', id });
  }

  protected openRequestAction(id: number, action: RequestAction): void {
    this.panel.set(
      action === 'update' || action === 'submit'
        ? { kind: 'edit', id, submit: action === 'submit' }
        : { kind: 'request', id, action },
    );
  }

  protected onPanelChange(message: string): void {
    this.panel.set(null);
    this.resetSelection();
    this.refresh();
    this.notify(message);
  }

  protected eligible(row: RequestRow): boolean {
    return (
      this.canApprove() &&
      row.status === 'pendingApproval' &&
      row.availableActions.includes('approve')
    );
  }

  protected selected(row: RequestRow): boolean {
    if (!this.eligible(row)) return false;
    return this.allMatching() ? !this.exclusions().has(row.id) : this.selection().has(row.id);
  }

  protected changeSelected(row: RequestRow, selected: boolean): void {
    if (!this.eligible(row)) return;
    const target = this.allMatching() ? this.exclusions : this.selection;
    target.update((previous) => {
      const next = new Set(previous);
      if (this.allMatching() ? !selected : selected) next.add(row.id);
      else next.delete(row.id);
      return next;
    });
  }

  protected resetSelection(): void {
    this.selectionVersion++;
    this.selectionBusy.set(false);
    this.allMatching.set(false);
    this.selection.set(new Set());
    this.exclusions.set(new Set());
  }

  protected async selectAll(checked: boolean): Promise<void> {
    this.resetSelection();
    if (!checked) return;
    const version = this.selectionVersion;
    this.selectionBusy.set(true);
    try {
      const response = await firstValueFrom(
        this.api.requests({ ...this.filters(), status: 'pendingApproval' }, 1, 1),
      );
      if (version !== this.selectionVersion) return;
      this.matchingCount.set(response.totalCount);
      this.allMatching.set(response.totalCount > 0);
    } catch (error) {
      if (version === this.selectionVersion) this.notify(await fuelError(error), true);
    } finally {
      if (version === this.selectionVersion) this.selectionBusy.set(false);
    }
  }

  protected confirm(action: BulkAction): void {
    if (!this.selectedCount()) return;
    this.actionError.set('');
    this.reason.set('');
    this.confirmation.set({ action, count: this.selectedCount() });
  }

  protected async applyAction(): Promise<void> {
    const confirm = this.confirmation();
    if (!confirm || this.actionBusy()) return;
    const reason = this.reason().trim();
    if (confirm.action === 'reject' && !reason) {
      this.actionError.set('Vui lòng nhập lý do từ chối.');
      return;
    }
    this.actionBusy.set(true);
    this.actionError.set('');
    try {
      const selection = this.allMatching()
        ? { allMatching: true, filters: this.filters(), excludedIds: [...this.exclusions()] }
        : { ids: [...this.selection()] };
      const result = await firstValueFrom(
        this.api.bulk(confirm.action, selection, reason || undefined),
      );
      if (result.skippedCount) this.result.set(result);
      else this.notify('Đã xử lý thành công ' + result.succeededCount + ' yêu cầu.');
      this.confirmation.set(null);
      this.resetSelection();
      this.refresh();
    } catch (error) {
      this.actionError.set(await fuelError(error));
    } finally {
      this.actionBusy.set(false);
    }
  }

  private refresh(): void {
    this.retryList();
    void this.refreshPending();
  }

  private async refreshPending(): Promise<void> {
    if (!this.canSeeRequests()) return;
    const version = ++this.pendingVersion;
    try {
      const response = await firstValueFrom(this.api.requests({}, 1, 1));
      if (version === this.pendingVersion) this.pending.set(response.pendingCount);
    } catch {
      /* The tab exposes its own list error and retry. */
    }
  }

  private notify(message: string, error = false): void {
    clearTimeout(this.noticeTimer);
    this.notice.set(message);
    this.noticeError.set(error);
    this.noticeTimer = setTimeout(() => this.notice.set(''), 6000);
  }
}
