import {
  afterNextRender,
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  ElementRef,
  inject,
  Injector,
  input,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, Subscription } from 'rxjs';
import { HlmButtonImports } from '../../../components/button';
import { HlmDatePicker, HlmDatePickerImports } from '../../../components/date-picker';
import { HlmNativeDialog } from '../../../components/dialog/hlm-native-dialog';
import { HlmInput } from '../../../components/input/hlm-input';
import { HlmRadioGroupImports } from '../../../components/radio-group';
import { PostpaidApi } from '../postpaid-api.service';
import { PostpaidConfirmDialogComponent } from '../postpaid-confirm-dialog.component';
import {
  postpaidMessage,
  PostpaidFieldErrors,
  PostpaidProblem,
  readPostpaidError,
} from '../postpaid-errors';
import {
  businessDate,
  money,
  paidAtFromLocal,
  periodRangeDash,
  zonedParts,
} from '../postpaid-format';
import {
  IsoDate,
  IsoInstant,
  Mutation,
  PaymentDialogRequest,
  PaymentInput,
  PaymentSummary,
  PaymentType,
  POSTPAID_ICONS,
} from '../postpaid.model';
import { POSTPAID_TOAST_MS } from '../postpaid-shell/postpaid-shell.component';

/** Summary hoặc lưu bị từ chối vì action đang hiện đã cũ (K8): banner, chỉ còn "Đóng". */
const REJECTED_CODES = new Set([
  'Postpaid.PeriodNotPayable',
  'Postpaid.PaymentNotEditable',
  'Postpaid.PaymentNotFound',
  'Postpaid.PeriodNotFound',
]);
const VERSION_CONFLICT = 'Postpaid.VersionConflict';
const TIME = /^([01]\d|2[0-3]):[0-5]\d$/;
const grouping = new Intl.NumberFormat('en-US');

type Phase = 'loading' | 'ready' | 'rejected' | 'failed';
type PaymentField = 'type' | 'amount' | 'paidAt';
type PaymentErrors = Partial<Record<PaymentField, string[]>>;

interface Snapshot {
  type: PaymentType;
  amount: string;
  date: IsoDate | null;
  dateText: string;
  time: string;
}

/** '25000000' → '25,000,000'; BigInt giữ đúng chữ số khi vượt miền số nguyên an toàn. */
function groupDigits(digits: string): string {
  return digits ? grouping.format(BigInt(digits)) : '';
}

let nextId = 0;

/**
 * Modal Ghi nhận thanh toán (M11, UC12.05.04) theo Container 1714:20731.
 * `closed` chỉ phát sau khi luồng huỷ D23 đã quyết định đóng; `saved` phát sau khi lưu thành công.
 */
@Component({
  selector: 'app-postpaid-payment-dialog',
  imports: [
    HlmNativeDialog,
    HlmButtonImports,
    HlmInput,
    HlmRadioGroupImports,
    HlmDatePickerImports,
    PostpaidConfirmDialogComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './postpaid-payment-dialog.component.html',
  styleUrls: ['../postpaid-ui.scss', './postpaid-payment-dialog.component.scss'],
})
export class PostpaidPaymentDialogComponent implements OnInit {
  readonly request = input.required<PaymentDialogRequest>();
  readonly saved = output<Mutation>();
  readonly closed = output<void>();

  private readonly api = inject(PostpaidApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly injector = inject(Injector);
  private readonly host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  private readonly picker = viewChild(HlmDatePicker);
  private loading?: Subscription;
  private toastTimer?: ReturnType<typeof setTimeout>;

  protected readonly icons = POSTPAID_ICONS;
  protected readonly ids = {
    title: 'postpaid-payment-title-' + ++nextId,
    form: 'postpaid-payment-form-' + nextId,
    type: 'postpaid-payment-type-' + nextId,
    typeError: 'postpaid-payment-type-error-' + nextId,
    amountError: 'postpaid-payment-amount-error-' + nextId,
    paidAt: 'postpaid-payment-paid-at-' + nextId,
    paidAtError: 'postpaid-payment-paid-at-error-' + nextId,
  };
  protected readonly money = money;

  protected readonly phase = signal<Phase>('loading');
  protected readonly summary = signal<PaymentSummary | null>(null);
  protected readonly loadError = signal('');
  protected readonly banner = signal<{ message: string; conflict: boolean } | null>(null);
  protected readonly errors = signal<PaymentErrors>({});
  protected readonly saving = signal(false);
  protected readonly confirming = signal(false);
  /** Toast lỗi SC-01 (3 giây, góc trên phải) dựng trong dialog để nằm trên lớp nền của modal. */
  protected readonly toast = signal<string | null>(null);

  protected readonly type = signal<PaymentType>('partial');
  protected readonly amountText = signal('');
  protected readonly paidDate = signal<IsoDate | null>(null);
  protected readonly paidTime = signal('');
  private readonly now = signal<IsoInstant | null>(null);
  private readonly initial = signal<Snapshot | null>(null);

  protected readonly title = computed(() =>
    this.request().mode === 'update' ? 'Chỉnh sửa ghi nhận thanh toán' : 'Ghi nhận thanh toán',
  );
  protected readonly submitLabel = computed(() => {
    const update = this.request().mode === 'update';
    if (this.saving()) return update ? 'Đang cập nhật…' : 'Đang ghi nhận…';
    return update ? 'Cập nhật' : 'Ghi nhận';
  });
  protected readonly range = computed(() => {
    const summary = this.summary();
    return summary ? 'Kỳ: ' + periodRangeDash(summary) : '';
  });
  /** Ngày lớn nhất chọn được: ngày của `lookups.now` theo giờ Asia/Ho_Chi_Minh. */
  protected readonly maxDate = computed(() => {
    const now = this.now();
    return now ? zonedParts(now).date : null;
  });
  protected readonly amountValue = computed(() =>
    this.type() === 'full'
      ? groupDigits(String(this.summary()?.remainingAmount ?? ''))
      : this.amountText(),
  );
  private readonly dateText = computed(() => {
    const picker = this.picker();
    if (picker) return picker.inputText();
    const date = this.paidDate();
    return date ? businessDate(date) : '';
  });
  /** D23: loại, số tiền, ngày (kể cả chuỗi đang gõ chưa commit) hoặc giờ khác bản chụp ban đầu. */
  protected readonly dirty = computed(() => {
    const initial = this.initial();
    if (!initial || this.phase() !== 'ready') return false;
    return (
      this.type() !== initial.type ||
      digitsOf(this.amountText()) !== initial.amount ||
      this.paidDate() !== initial.date ||
      this.dateText() !== initial.dateText ||
      this.paidTime() !== initial.time
    );
  });

  constructor() {
    this.destroyRef.onDestroy(() => clearTimeout(this.toastTimer));
  }

  ngOnInit(): void {
    this.load();
  }

  protected load(): void {
    const request = this.request();
    this.loading?.unsubscribe();
    this.phase.set('loading');
    this.banner.set(null);
    this.errors.set({});
    this.loading = forkJoin({
      summary: this.api.paymentSummary(
        request.periodId,
        request.mode === 'update' ? request.paymentId : undefined,
      ),
      lookups: this.api.lookups(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ summary, lookups }) => this.fill(summary, lookups.now),
        error: async (error: unknown) => {
          const problem = await readPostpaidError(error);
          this.loadError.set(problem.message);
          this.phase.set(problem.code && REJECTED_CODES.has(problem.code) ? 'rejected' : 'failed');
        },
      });
  }

  /** Hủy, ✕, Esc và bấm nền (D23). Đang gửi lưu thì bỏ qua. */
  protected requestCancel(): void {
    if (this.saving()) return;
    if (this.dirty()) this.confirming.set(true);
    else this.close();
  }

  protected continueEditing(): void {
    this.confirming.set(false);
  }

  protected confirmCancel(): void {
    this.confirming.set(false);
    this.close();
  }

  protected setType(type: PaymentType | null | undefined): void {
    if (!type) return;
    this.type.set(type);
    this.clearError('type');
    this.clearError('amount');
  }

  protected onAmountInput(event: Event): void {
    const element = event.target as HTMLInputElement;
    const caret = element.selectionStart ?? element.value.length;
    const digits = element.value.replace(/\D/g, '');
    const normalized = digits.replace(/^0+(?=\d)/, '');
    const text = groupDigits(normalized);
    let before = Math.max(
      0,
      element.value.slice(0, caret).replace(/\D/g, '').length - (digits.length - normalized.length),
    );
    let position = 0;
    while (position < text.length && before > 0) {
      if (/\d/.test(text[position])) before--;
      position++;
    }
    element.value = text;
    element.setSelectionRange(position, position);
    this.amountText.set(text);
    this.clearError('amount');
  }

  protected onDateChange(date: IsoDate | null): void {
    this.paidDate.set(date);
    this.clearError('paidAt');
  }

  protected onTimeInput(event: Event): void {
    this.paidTime.set((event.target as HTMLInputElement).value);
    this.clearError('paidAt');
  }

  protected save(): void {
    const summary = this.summary();
    const request = this.request();
    if (!summary || this.saving() || this.phase() !== 'ready') return;

    const errors = this.validate(summary);
    this.errors.set(errors);
    this.banner.set(null);
    if (Object.keys(errors).length) {
      this.focusInvalid();
      return;
    }

    const input: PaymentInput = {
      version: summary.version,
      type: this.type(),
      paidAt: this.paidAt()!,
    };
    if (input.type === 'partial') input.amount = Number(digitsOf(this.amountText()));

    this.saving.set(true);
    const call =
      request.mode === 'create'
        ? this.api.recordPayment(request.periodId, input)
        : this.api.updatePayment(request.periodId, request.paymentId, input);
    call.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (mutation) => {
        this.saving.set(false);
        this.saved.emit(mutation);
      },
      error: async (error: unknown) => {
        this.saving.set(false);
        this.handleSaveError(await readPostpaidError(error));
      },
    });
  }

  protected fieldError(field: PaymentField): string | null {
    return this.errors()[field]?.join(' ') || null;
  }

  private close(): void {
    this.loading?.unsubscribe();
    this.closed.emit();
  }

  private fill(summary: PaymentSummary, now: IsoInstant): void {
    const { date, time } = zonedParts(summary.defaultPaidAt);
    const amount = summary.payment ? String(summary.payment.amount) : '';
    this.summary.set(summary);
    this.now.set(now);
    this.type.set(summary.payment?.type ?? summary.defaultType);
    this.amountText.set(groupDigits(amount));
    this.paidDate.set(date);
    this.paidTime.set(time);
    this.initial.set({
      type: this.type(),
      amount,
      date,
      dateText: businessDate(date),
      time,
    });
    this.phase.set('ready');
  }

  /** Kiểm tra phía client theo bảng lỗi của HĐ để không gửi payload sai. */
  private validate(summary: PaymentSummary): PaymentErrors {
    const errors: PaymentErrors = {};
    if (this.type() === 'partial') {
      const digits = digitsOf(this.amountText());
      const amount = Number(digits);
      const code = !digits
        ? 'Postpaid.AmountRequired'
        : !Number.isSafeInteger(amount)
          ? 'Postpaid.AmountInvalid'
          : amount <= 0
            ? 'Postpaid.AmountNotPositive'
            : amount > summary.remainingAmount
              ? 'Postpaid.AmountExceedsRemaining'
              : null;
      if (code) errors.amount = [postpaidMessage(code)];
    }

    // The picker can still hold the previous date until the input commits on blur.
    if (!this.dateText().trim()) {
      errors.paidAt = [postpaidMessage('Postpaid.PaidAtRequired')];
      return errors;
    }

    const dateError = this.picker()?.error();
    const paidAt = this.paidAt();
    const now = this.now();
    const code =
      dateError === 'max'
        ? 'Postpaid.PaidAtInFuture'
        : dateError === 'format'
          ? 'Validation.Failed'
          : !paidAt
            ? 'Postpaid.PaidAtRequired'
            : now && Date.parse(paidAt) > Date.parse(now)
              ? 'Postpaid.PaidAtInFuture'
              : null;
    if (code === 'Validation.Failed')
      errors.paidAt = ['Ngày thanh toán không đúng định dạng dd/mm/yyyy.'];
    else if (code) errors.paidAt = [postpaidMessage(code)];
    return errors;
  }

  /** `paidAt` ISO 8601 UTC 'Z'. Ngày và giờ chưa đổi thì gửi lại đúng thời điểm BE trả (giữ giây). */
  private paidAt(): IsoInstant | null {
    const date = this.paidDate();
    const time = this.paidTime();
    if (!date || !TIME.test(time)) return null;
    const initial = this.initial();
    const summary = this.summary();
    if (summary && initial && date === initial.date && time === initial.time) {
      return new Date(summary.defaultPaidAt).toISOString();
    }
    return paidAtFromLocal(date, time);
  }

  private handleSaveError(problem: PostpaidProblem): void {
    if (problem.code && REJECTED_CODES.has(problem.code)) {
      this.loadError.set(problem.message);
      this.phase.set('rejected');
      return;
    }
    if (problem.code === VERSION_CONFLICT) {
      this.banner.set({ message: problem.message, conflict: true });
      return;
    }
    const fields = pick(problem.fields);
    if ((problem.status === 400 || problem.status === 422) && Object.keys(fields).length) {
      const remaining = problem.metadata['amount']?.['remainingAmount'];
      if (typeof remaining === 'number') {
        this.summary.update((summary) => summary && { ...summary, remainingAmount: remaining });
      }
      this.errors.set(fields);
      this.focusInvalid();
      return;
    }
    if (problem.status === 400 || problem.status === 422) {
      this.banner.set({ message: problem.message, conflict: false });
      return;
    }
    clearTimeout(this.toastTimer);
    this.toast.set(problem.message);
    this.toastTimer = setTimeout(() => this.toast.set(null), POSTPAID_TOAST_MS);
  }

  private clearError(field: PaymentField): void {
    if (!this.errors()[field]) return;
    this.errors.update(({ [field]: _, ...rest }) => rest);
  }

  private focusInvalid(): void {
    afterNextRender(
      () => this.host.querySelector<HTMLElement>('input[aria-invalid="true"]')?.focus(),
      { injector: this.injector },
    );
  }
}

function digitsOf(text: string): string {
  return text.replace(/\D/g, '');
}

function pick(fields: PostpaidFieldErrors): PaymentErrors {
  const { type, amount, paidAt } = fields;
  return Object.fromEntries(
    Object.entries({ type, amount, paidAt }).filter(([, messages]) => messages?.length),
  );
}
