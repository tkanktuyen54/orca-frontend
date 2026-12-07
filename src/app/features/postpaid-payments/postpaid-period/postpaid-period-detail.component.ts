import {
  ChangeDetectionStrategy,
  Component,
  computed,
  effect,
  inject,
  input,
  output,
  signal,
} from '@angular/core';
import { HlmButtonImports } from '../../../components/button';
import { PostpaidApi } from '../postpaid-api.service';
import { postpaidError } from '../postpaid-errors';
import {
  ACTION_LABELS,
  PeriodAction,
  PeriodActionEvent,
  PeriodDetail,
  PeriodSummary,
  POSTPAID_ICONS,
} from '../postpaid.model';
import { PostpaidDocumentListComponent } from './postpaid-documents.component';
import { PostpaidPaymentHistoryComponent } from './postpaid-payment-history.component';
import { PostpaidPurchaseOrderTableComponent } from './postpaid-po-table.component';
import { PostpaidProgressComponent } from './postpaid-progress.component';

type RightAction = 'updateClosing' | 'recordPayment' | 'close';

/** Thứ tự nút bên phải giữ như frame (1945:10341, 8284:21129). */
const RIGHT_ACTIONS: readonly RightAction[] = ['updateClosing', 'recordPayment', 'close'];

let nextId = 0;

/**
 * Thân thẻ kỳ, chỉ dựng khi thẻ mở. Kỳ Chưa chốt đọc `open-period`, kỳ đã chốt đọc `periods/{id}`.
 * `open-period = null` phát `missing` để thẻ tự bỏ (D22). Nút chỉ lấy từ `availableActions` (D5).
 */
@Component({
  selector: 'app-postpaid-period-detail',
  imports: [
    HlmButtonImports,
    PostpaidProgressComponent,
    PostpaidPurchaseOrderTableComponent,
    PostpaidDocumentListComponent,
    PostpaidPaymentHistoryComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './postpaid-period-detail.component.html',
  styleUrls: ['../postpaid-ui.scss', './postpaid-period-detail.component.scss'],
})
export class PostpaidPeriodDetailComponent {
  readonly period = input.required<PeriodSummary>();
  readonly action = output<PeriodActionEvent>();
  /** `open-period` trả `null`: kỳ Chưa chốt không còn (D22). */
  readonly missing = output<void>();

  private readonly api = inject(PostpaidApi);
  private readonly reload = signal(0);
  protected readonly detail = signal<PeriodDetail | null>(null);
  protected readonly loading = signal(true);
  protected readonly error = signal('');

  private readonly id = ++nextId;
  protected readonly poTitleId = 'postpaid-po-title-' + this.id;
  protected readonly documentTitleId = 'postpaid-document-title-' + this.id;
  protected readonly icons = POSTPAID_ICONS;
  protected readonly labels = ACTION_LABELS;

  protected readonly canViewActivity = computed(
    () => this.detail()?.availableActions.includes('viewActivity') ?? false,
  );
  protected readonly rightActions = computed(() => {
    const actions = this.detail()?.availableActions ?? [];
    return RIGHT_ACTIONS.filter((action) => actions.includes(action));
  });

  constructor() {
    effect((onCleanup) => {
      const period = this.period();
      this.reload();
      this.detail.set(null);
      this.error.set('');
      this.loading.set(true);
      let active = true;
      const source =
        period.id === null ? this.api.openPeriod(period.supplierId) : this.api.period(period.id);
      const subscription = source.subscribe({
        next: (detail) => {
          this.detail.set(detail);
          this.loading.set(false);
          if (!detail) this.missing.emit();
        },
        error: async (error: unknown) => {
          const message = await postpaidError(error);
          if (!active) return;
          this.error.set(message);
          this.loading.set(false);
        },
      });
      onCleanup(() => {
        active = false;
        subscription.unsubscribe();
      });
    });
  }

  protected retry(): void {
    this.reload.update((value) => value + 1);
  }

  protected emit(kind: PeriodAction, period: PeriodDetail, paymentId?: number): void {
    this.action.emit(paymentId === undefined ? { kind, period } : { kind, period, paymentId });
  }
}
