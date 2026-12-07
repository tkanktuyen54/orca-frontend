import { ChangeDetectionStrategy, Component, inject, input, output, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { FormsModule } from '@angular/forms';
import { catchError, debounce, map, of, Subject, switchMap, tap, timer } from 'rxjs';
import { HlmButtonImports } from '../../../components/button';
import { HlmComboboxImports, hlmComboboxKeepAll } from '../../../components/combobox';
import { HlmSelectImports } from '../../../components/select';
import { PostpaidApi } from '../postpaid-api.service';
import { postpaidError } from '../postpaid-errors';
import { POSTPAID_ICONS, SupplierRef } from '../postpaid.model';

/** Gõ phím thì tìm NCC phía server sau 300 ms (D17). */
export const SUPPLIER_SEARCH_DEBOUNCE_MS = 300;

type SupplierResult = { suppliers: SupplierRef[]; error: string | null };

/** Header khối Tổng quan công nợ: tiêu đề, năm (2046:10048), Xuất báo cáo (2046:10053), NCC (2046:10059). */
@Component({
  selector: 'app-postpaid-summary-header',
  imports: [FormsModule, HlmButtonImports, HlmComboboxImports, HlmSelectImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './postpaid-summary-header.component.html',
  styleUrls: ['../postpaid-ui.scss', './postpaid-summary-header.component.scss'],
})
export class PostpaidSummaryHeaderComponent {
  private readonly api = inject(PostpaidApi);

  readonly titleId = input('pp-overview-title');
  readonly supplier = input<SupplierRef | null>(null);
  readonly years = input<number[]>([]);
  readonly year = input.required<number>();
  readonly yearDisabled = input(false);
  readonly exportDisabled = input(true);
  readonly exporting = input(false);
  readonly supplierChange = output<SupplierRef | null>();
  readonly yearChange = output<number>();
  readonly exportClick = output<void>();

  protected readonly icons = POSTPAID_ICONS;
  protected readonly suppliers = signal<SupplierRef[]>([]);
  protected readonly searching = signal(false);
  protected readonly searchError = signal<string | null>(null);
  protected readonly keepAll = hlmComboboxKeepAll;
  protected readonly supplierName = (supplier: SupplierRef) => supplier.name;
  protected readonly sameSupplier = (a: SupplierRef, b: SupplierRef | null | undefined) =>
    a?.id === b?.id;
  protected readonly yearLabel = (year: number) => String(year);

  private open = false;
  private term = '';
  private readonly search$ = new Subject<{ term: string; immediate: boolean }>();

  constructor() {
    this.search$
      .pipe(
        debounce(({ immediate }) => (immediate ? of(0) : timer(SUPPLIER_SEARCH_DEBOUNCE_MS))),
        tap(() => {
          this.searching.set(true);
          this.searchError.set(null);
        }),
        switchMap(({ term }) =>
          this.api.suppliers(term).pipe(
            map((suppliers): SupplierResult => ({ suppliers, error: null })),
            catchError((error: unknown) =>
              postpaidError(error).then((message): SupplierResult => ({
                suppliers: [],
                error: message,
              })),
            ),
          ),
        ),
        takeUntilDestroyed(),
      )
      .subscribe(({ suppliers, error }) => {
        this.suppliers.set(suppliers);
        this.searchError.set(error);
        this.searching.set(false);
      });
  }

  /** Mở popover thì tải ngay danh sách với `search=` rỗng. */
  protected onPopoverState(state: string): void {
    this.open = state === 'open';
    if (!this.open) return;
    this.term = '';
    this.search$.next({ term: '', immediate: true });
  }

  protected onSearch(term: string): void {
    if (!this.open || term === this.term) return;
    this.term = term;
    this.search$.next({ term, immediate: false });
  }

  protected retrySearch(): void {
    this.search$.next({ term: this.term, immediate: true });
  }
}
