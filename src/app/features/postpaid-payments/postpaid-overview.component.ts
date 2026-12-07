import { HttpErrorResponse } from '@angular/common/http';
import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
  viewChild,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { Subscription, switchMap, tap } from 'rxjs';
import { PostpaidActivityPanelComponent } from './postpaid-activity/postpaid-activity-panel.component';
import { PostpaidApi } from './postpaid-api.service';
import { PostpaidClosingDialogComponent } from './postpaid-closing/postpaid-closing-dialog.component';
import { postpaidError, readPostpaidError } from './postpaid-errors';
import { downloadBlob, fileNameFrom } from './postpaid-format';
import {
  periodKey,
  PostpaidMonthListComponent,
} from './postpaid-months/postpaid-month-list.component';
import { PostpaidDepositCardComponent } from './postpaid-overview/postpaid-deposit-card.component';
import { PostpaidEmptyStateComponent } from './postpaid-overview/postpaid-empty-state.component';
import { PostpaidSummaryCardsComponent } from './postpaid-overview/postpaid-summary-cards.component';
import { PostpaidSummaryHeaderComponent } from './postpaid-overview/postpaid-summary-header.component';
import { PostpaidPaymentDialogComponent } from './postpaid-payment/postpaid-payment-dialog.component';
import { PostpaidShellComponent } from './postpaid-shell/postpaid-shell.component';
import {
  IsoMonth,
  Mutation,
  Overview,
  PeriodActionEvent,
  PostpaidDialog,
  PostpaidLookups,
  SupplierRef,
  SupplierYears,
} from './postpaid.model';

type PageState = 'loading' | 'ready' | 'error' | 'forbidden';
type OverviewState = 'idle' | 'loading' | 'ready' | 'error';

/** Màn Tổng quan công nợ (M1–M4) và khối gắn modal Chốt, modal Thanh toán, panel Lịch sử. */
@Component({
  selector: 'app-postpaid-overview',
  imports: [
    PostpaidShellComponent,
    PostpaidSummaryHeaderComponent,
    PostpaidSummaryCardsComponent,
    PostpaidDepositCardComponent,
    PostpaidEmptyStateComponent,
    PostpaidMonthListComponent,
    PostpaidClosingDialogComponent,
    PostpaidPaymentDialogComponent,
    PostpaidActivityPanelComponent,
  ],
  providers: [PostpaidApi],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './postpaid-overview.component.html',
  styleUrls: ['./postpaid-ui.scss', './postpaid-overview.component.scss'],
})
export class PostpaidOverviewComponent {
  private readonly api = inject(PostpaidApi);
  private readonly router = inject(Router);
  private readonly shell = viewChild.required(PostpaidShellComponent);
  private readonly monthList = viewChild(PostpaidMonthListComponent);

  protected readonly pageState = signal<PageState>('loading');
  protected readonly pageError = signal('');
  protected readonly lookups = signal<PostpaidLookups | null>(null);

  protected readonly supplierId = signal<number | null>(null);
  protected readonly supplier = signal<SupplierRef | null>(null);
  protected readonly years = signal<SupplierYears | null>(null);
  protected readonly year = signal<number | null>(null);
  protected readonly overview = signal<Overview | null>(null);
  protected readonly overviewState = signal<OverviewState>('idle');
  protected readonly overviewError = signal('');
  protected readonly exporting = signal(false);

  readonly dialog = signal<PostpaidDialog | null>(null);
  protected readonly closingRequest = computed(() => {
    const dialog = this.dialog();
    return dialog?.kind === 'closing' ? dialog : null;
  });
  protected readonly paymentRequest = computed(() => {
    const dialog = this.dialog();
    return dialog?.kind === 'payment' ? dialog : null;
  });
  protected readonly activityPeriod = computed(() => {
    const dialog = this.dialog();
    return dialog?.kind === 'activity' ? dialog.period : null;
  });

  protected readonly todayYear = computed(() => {
    const today = this.lookups()?.today;
    return today ? Number(today.slice(0, 4)) : new Date().getFullYear();
  });
  protected readonly yearOptions = computed(() => this.years()?.years ?? [this.todayYear()]);
  protected readonly selectedYear = computed(() => this.year() ?? this.todayYear());
  protected readonly canExport = computed(
    () => !!this.supplier() && this.overviewState() === 'ready' && !this.exporting(),
  );
  /** Phạm vi của bảng tháng: đổi NCC hoặc năm thì danh sách tháng xoá trạng thái mở và cache. */
  protected readonly scope = computed(() => {
    const overview = this.overview();
    return overview ? overview.supplier.id + ':' + overview.year : '';
  });

  private readonly queryYear: number | null;
  private load?: Subscription;
  private loadToken = 0;
  /** Tháng và thẻ kỳ đã mở dialog, để tải lại tháng và mở lại thẻ khi dialog đóng. */
  private origin: { month: IsoMonth; key: string } | null = null;

  constructor() {
    const query = inject(ActivatedRoute).snapshot.queryParamMap;
    this.api.useActor(query.get('actor'));
    this.queryYear = positiveInt(query.get('year'));
    const supplierId = positiveInt(query.get('supplierId'));
    inject(DestroyRef).onDestroy(() => this.load?.unsubscribe());
    this.loadLookups(supplierId);
  }

  protected loadLookups(supplierId = this.supplierId()): void {
    this.pageState.set('loading');
    this.api.lookups().subscribe({
      next: (lookups) => {
        this.lookups.set(lookups);
        this.pageState.set(lookups.permissions.view ? 'ready' : 'forbidden');
        if (lookups.permissions.view && supplierId) this.openSupplier(supplierId, null);
      },
      error: async (error: unknown) => {
        const problem = await readPostpaidError(error);
        const forbidden = error instanceof HttpErrorResponse && error.status === 403;
        this.pageError.set(problem.message);
        this.pageState.set(forbidden ? 'forbidden' : 'error');
      },
    });
  }

  protected chooseSupplier(supplier: SupplierRef | null): void {
    if (!supplier) return;
    if (supplier.id === this.supplierId() && this.overviewState() !== 'error') return;
    this.openSupplier(supplier.id, supplier, this.year() ?? this.queryYear);
  }

  protected chooseYear(year: number): void {
    const supplierId = this.supplierId();
    if (!supplierId || year === this.year()) return;
    this.year.set(year);
    this.writeQuery();
    this.loadOverview();
  }

  /** Chọn NCC: tải `years`, rồi `overview` cho năm trên query nếu hợp lệ, ngược lại `defaultYear` của BE. */
  private openSupplier(
    supplierId: number,
    supplier: SupplierRef | null,
    preferredYear = this.queryYear,
  ): void {
    const token = this.begin();
    this.supplierId.set(supplierId);
    this.supplier.set(supplier);
    this.years.set(null);
    this.overview.set(null);
    this.load = this.api
      .years(supplierId)
      .pipe(
        tap((years) => {
          const year =
            preferredYear && years.years.includes(preferredYear) ? preferredYear : years.defaultYear;
          this.years.set(years);
          this.year.set(year);
          this.writeQuery();
        }),
        switchMap(() => this.api.overview(supplierId, this.year()!)),
      )
      .subscribe({
        next: (overview) => this.loaded(token, overview),
        error: (error: unknown) => this.failed(token, error),
      });
  }

  /** Tải lại tổng quan của NCC và năm đang chọn; giữ dữ liệu cũ (làm mờ) tới khi có dữ liệu mới. */
  private loadOverview(): void {
    const supplierId = this.supplierId();
    const year = this.year();
    if (!supplierId || !year) return;
    const token = this.begin();
    this.load = this.api.overview(supplierId, year).subscribe({
      next: (overview) => this.loaded(token, overview),
      error: (error: unknown) => this.failed(token, error),
    });
  }

  protected retry(): void {
    const supplierId = this.supplierId();
    if (!supplierId) return;
    if (this.years()) this.loadOverview();
    else this.openSupplier(supplierId, this.supplier(), this.year() ?? this.queryYear);
  }

  private begin(): number {
    this.load?.unsubscribe();
    this.overviewState.set('loading');
    this.overviewError.set('');
    return ++this.loadToken;
  }

  private loaded(token: number, overview: Overview): void {
    if (token !== this.loadToken) return;
    this.supplier.set(overview.supplier);
    this.overview.set(overview);
    this.overviewState.set('ready');
  }

  private async failed(token: number, error: unknown): Promise<void> {
    const message = await postpaidError(error);
    if (token !== this.loadToken) return;
    this.overviewError.set(message);
    this.overviewState.set('error');
  }

  private writeQuery(): void {
    void this.router.navigate([], {
      queryParams: { supplierId: this.supplierId(), year: this.year() },
      queryParamsHandling: 'merge',
      replaceUrl: true,
    });
  }

  protected exportWorkbook(): void {
    const supplier = this.supplier();
    const year = this.year();
    if (!supplier || !year || !this.canExport()) return;
    this.exporting.set(true);
    this.api.exportWorkbook(supplier.id, year).subscribe({
      next: (response) => {
        this.exporting.set(false);
        if (!response.body) return;
        const fallback = 'cong-no-tra-sau-' + supplier.code + '-' + year + '.xlsx';
        downloadBlob(response.body, fileNameFrom(response, fallback));
      },
      error: async (error: unknown) => {
        this.exporting.set(false);
        this.shell().notify(await postpaidError(error), 'error');
      },
    });
  }

  /** Đổi sự kiện của thẻ kỳ thành `PostpaidDialog`; chỉ action BE trả mới tới được đây (D5). */
  protected onPeriodAction(event: PeriodActionEvent): void {
    const { period } = event;
    const dialog = periodDialog(event);
    if (!dialog) return;
    this.origin = { month: period.month, key: periodKey(period) };
    this.dialog.set(dialog);
  }

  /** Lưu xong: toast, tải lại tổng quan và các tháng bị ảnh hưởng đang mở, mở lại thẻ kỳ vừa thao tác. */
  protected onSaved(mutation: Mutation): void {
    const origin = this.origin;
    this.dialog.set(null);
    this.origin = null;
    this.shell().notify(mutation.message);
    const months = new Set(mutation.affectedMonths.map((month) => month.month));
    if (origin) months.add(origin.month);
    this.monthList()?.refresh([...months], {
      month: mutation.period.month,
      key: periodKey(mutation.period),
    });
    this.loadOverview();
  }

  /** Đóng không lưu: action đang hiện có thể đã cũ (K8) nên tải lại tháng và giữ thẻ kỳ mở. */
  protected onDialogClosed(): void {
    const origin = this.origin;
    const reload = this.dialog()?.kind !== 'activity';
    this.dialog.set(null);
    this.origin = null;
    if (origin && reload) this.monthList()?.refresh([origin.month], origin);
  }
}

function periodDialog({ kind, period, paymentId }: PeriodActionEvent): PostpaidDialog | null {
  if (kind === 'viewActivity') return { kind: 'activity', period };
  if (kind === 'close') return { kind: 'closing', mode: 'create', supplierId: period.supplierId };
  if (period.id === null) return null;
  if (kind === 'updateClosing') return { kind: 'closing', mode: 'update', periodId: period.id };
  if (kind === 'recordPayment') return { kind: 'payment', mode: 'create', periodId: period.id };
  return paymentId === undefined
    ? null
    : { kind: 'payment', mode: 'update', periodId: period.id, paymentId };
}

function positiveInt(value: string | null): number | null {
  const number = Number(value);
  return value && Number.isInteger(number) && number > 0 ? number : null;
}
