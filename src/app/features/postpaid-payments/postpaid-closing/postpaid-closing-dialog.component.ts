import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  input,
  OnInit,
  output,
  signal,
  viewChild,
} from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { forkJoin, Subscription, switchMap, timer } from 'rxjs';
import { HlmButtonImports } from '../../../components/button';
import { HlmDatePicker, HlmDatePickerImports } from '../../../components/date-picker';
import { HlmNativeDialog } from '../../../components/dialog/hlm-native-dialog';
import { HlmInput } from '../../../components/input/hlm-input';
import { PostpaidApi } from '../postpaid-api.service';
import { PostpaidConfirmDialogComponent } from '../postpaid-confirm-dialog.component';
import { postpaidMessage, readPostpaidError } from '../postpaid-errors';
import { businessDate } from '../postpaid-format';
import {
  ClosingDialogRequest,
  ClosingInput,
  ClosingPreview,
  IsoDate,
  Mutation,
  PostpaidLookups,
  POSTPAID_ICONS,
} from '../postpaid.model';
import { PostpaidPurchaseOrderTableComponent } from '../postpaid-period/postpaid-po-table.component';
import { POSTPAID_TOAST_MS } from '../postpaid-shell/postpaid-shell.component';
import { PostpaidClosingUploadComponent } from './postpaid-closing-upload.component';

const rejectedCodes = new Set([
  'Postpaid.NothingToClose',
  'Postpaid.PeriodNotEditable',
  'Postpaid.PeriodNotFound',
  'Postpaid.SupplierNotFound',
]);
const versionConflict = 'Postpaid.VersionConflict';
let nextId = 0;

@Component({
  selector: 'app-postpaid-closing-dialog',
  imports: [
    HlmNativeDialog,
    HlmButtonImports,
    HlmDatePickerImports,
    HlmInput,
    PostpaidConfirmDialogComponent,
    PostpaidPurchaseOrderTableComponent,
    PostpaidClosingUploadComponent,
  ],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './postpaid-closing-dialog.component.html',
  styleUrls: ['../postpaid-ui.scss', './postpaid-closing-dialog.component.scss'],
})
export class PostpaidClosingDialogComponent implements OnInit {
  readonly request = input.required<ClosingDialogRequest>();
  readonly saved = output<Mutation>();
  readonly closed = output<void>();

  private readonly api = inject(PostpaidApi);
  private readonly destroyRef = inject(DestroyRef);
  private readonly picker = viewChild(HlmDatePicker);
  protected readonly upload = viewChild(PostpaidClosingUploadComponent);
  private loading?: Subscription;
  private toastTimer?: ReturnType<typeof setTimeout>;

  protected readonly id = 'postpaid-closing-' + ++nextId;
  protected readonly icons = POSTPAID_ICONS;
  protected readonly businessDate = businessDate;
  protected readonly title = computed(() =>
    this.request().mode === 'create' ? 'Chốt công nợ mới' : 'Chỉnh sửa kỳ chốt công nợ',
  );
  protected readonly submitLabel = computed(() =>
    this.request().mode === 'create' ? 'Chốt' : 'Cập nhật',
  );

  protected readonly initial = signal<ClosingPreview | null>(null);
  protected readonly preview = signal<ClosingPreview | null>(null);
  protected readonly uploadRules = signal<PostpaidLookups['upload'] | null>(null);
  protected readonly endDate = signal<IsoDate | null>(null);
  protected readonly endDateError = signal<string | null>(null);
  protected readonly documentsError = signal<string | null>(null);
  protected readonly banner = signal<{ message: string; reload: boolean } | null>(null);
  protected readonly toast = signal<string | null>(null);
  protected readonly pending = signal(false);
  protected readonly saving = signal(false);
  protected readonly confirming = signal(false);
  protected readonly submitDisabled = computed(
    () =>
      this.pending() ||
      this.saving() ||
      !!this.banner()?.reload ||
      !!this.upload()?.blocksSave() ||
      this.preview()?.purchaseOrderCount === 0,
  );

  ngOnInit(): void {
    this.load();
    this.destroyRef.onDestroy(() => clearTimeout(this.toastTimer));
  }

  protected load(): void {
    this.loading?.unsubscribe();
    this.initial.set(null);
    this.preview.set(null);
    this.endDateError.set(null);
    this.documentsError.set(null);
    this.banner.set(null);
    this.pending.set(true);
    this.loading = forkJoin({
      preview: this.readPreview(),
      lookups: this.api.lookups(),
    })
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: ({ preview, lookups }) => {
          this.uploadRules.set(lookups.upload);
          this.endDate.set(preview.endDate);
          this.initial.set(preview);
          this.preview.set(preview);
          this.pending.set(false);
        },
        error: (error: unknown) => void this.handlePreviewError(error),
      });
  }

  protected updateDate(date: IsoDate | null): void {
    this.loading?.unsubscribe();
    this.endDate.set(date);
    this.endDateError.set(date ? null : this.validateDate());
    this.pending.set(false);
    if (!date || this.banner()?.reload || date === this.preview()?.endDate) return;

    this.pending.set(true);
    this.loading = timer(150)
      .pipe(
        switchMap(() => this.readPreview(date)),
        takeUntilDestroyed(this.destroyRef),
      )
      .subscribe({
        next: (preview) => {
          this.pending.set(false);
          if (preview.version !== this.initial()?.version) {
            this.banner.set({ message: postpaidMessage(versionConflict), reload: true });
            return;
          }
          this.preview.set(preview);
        },
        error: (error: unknown) => void this.handlePreviewError(error),
      });
  }

  protected requestCancel(): void {
    if (this.saving() || this.confirming()) return;
    if (this.dirty()) this.confirming.set(true);
    else this.closed.emit();
  }

  protected save(): void {
    const preview = this.preview();
    const upload = this.upload();
    if (!preview || !upload || this.submitDisabled()) return;

    const dateError = this.validateDate();
    this.endDateError.set(dateError);
    if (dateError) return;

    const endDate = this.endDate();
    if (endDate !== preview.endDate) return;
    const input: ClosingInput = {
      endDate,
      version: preview.version,
      documentIds: upload.documentIds(),
    };
    const request = this.request();
    this.banner.set(null);
    this.documentsError.set(null);
    this.saving.set(true);
    const save =
      request.mode === 'create'
        ? this.api.createClosing(request.supplierId, input)
        : this.api.updateClosing(request.periodId, input);

    save.pipe(takeUntilDestroyed(this.destroyRef)).subscribe({
      next: (mutation) => {
        upload.commit(input.documentIds);
        this.saved.emit(mutation);
      },
      error: (error: unknown) => void this.handleSaveError(error),
    });
  }

  private readPreview(endDate?: IsoDate) {
    const request = this.request();
    return request.mode === 'create'
      ? this.api.closingPreview(request.supplierId, endDate)
      : this.api.closingUpdatePreview(request.periodId, endDate);
  }

  private dirty(): boolean {
    const initial = this.initial();
    return (
      !!initial &&
      (this.picker()?.inputText() !== businessDate(initial.endDate) || !!this.upload()?.dirty())
    );
  }

  private validateDate(): string | null {
    const picker = this.picker();
    if (!picker?.inputText().trim()) return postpaidMessage('Postpaid.EndDateRequired');
    switch (picker.error()) {
      case 'min':
        return postpaidMessage('Postpaid.EndDateBeforeStartDate');
      case 'max':
        return postpaidMessage('Postpaid.EndDateAfterToday');
      case 'format':
        return 'Ngày kết thúc không đúng định dạng dd/mm/yyyy.';
      default:
        return this.endDate() ? null : 'Ngày kết thúc không đúng định dạng dd/mm/yyyy.';
    }
  }

  private async handlePreviewError(error: unknown): Promise<void> {
    const problem = await readPostpaidError(error);
    if (this.destroyRef.destroyed) return;

    this.pending.set(false);
    if (problem.code && rejectedCodes.has(problem.code) && !this.initial()) {
      this.banner.set({ message: problem.message, reload: false });
      return;
    }
    this.banner.set({ message: problem.message, reload: true });
  }

  private async handleSaveError(error: unknown): Promise<void> {
    const problem = await readPostpaidError(error);
    if (this.destroyRef.destroyed) return;

    this.saving.set(false);
    if (problem.code === versionConflict || (problem.code && rejectedCodes.has(problem.code))) {
      this.banner.set({ message: problem.message, reload: true });
    } else if (problem.fields.endDate || problem.fields.documentIds) {
      this.endDateError.set(problem.fields.endDate?.join(' ') ?? null);
      this.documentsError.set(problem.fields.documentIds?.join(' ') ?? null);
      const documentId = problem.metadata['documentIds']?.['documentId'];
      if (typeof documentId === 'number') this.upload()?.removeDocument(documentId);
    } else if (problem.status >= 500 || problem.status <= 0) {
      clearTimeout(this.toastTimer);
      this.toast.set(problem.message);
      this.toastTimer = setTimeout(() => this.toast.set(null), POSTPAID_TOAST_MS);
    } else {
      this.banner.set({ message: problem.message, reload: false });
    }
  }
}
