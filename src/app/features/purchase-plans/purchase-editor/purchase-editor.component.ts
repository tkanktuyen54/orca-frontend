import {
  CdkDrag,
  CdkDragDrop,
  CdkDragHandle,
  CdkDropList,
  moveItemInArray,
} from '@angular/cdk/drag-drop';
import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin, Observable, of } from 'rxjs';
import { PurchaseApi } from '../purchase-api.service';
import { PurchaseConfirmDialogComponent } from '../purchase-confirm-dialog.component';
import { purchaseProblem, purchaseProblemSync } from '../purchase-errors';
import { flowSteps, PurchaseFlowComponent } from '../purchase-flow/purchase-flow.component';
import {
  formatLiters,
  formatMoney,
  formatNumber,
  formatTimeDate,
  initial,
  supplierMark,
} from '../purchase-format';
import { computeLine, LineAmounts, percentToAmount } from '../purchase-money';
import {
  EmployeeRef,
  Lookups,
  MAX_LINES,
  MAX_NOTE_LENGTH,
  RequestDetail,
  RequestInput,
  SupplierRef,
} from '../purchase-plans.model';
import { PurchaseToaster } from '../purchase-shell/purchase-shell.component';
import { PurchaseStatusTagComponent } from '../purchase-status-tag.component';
import { LeaveAware } from './purchase-leave.guard';

interface EditLine {
  key: number;
  supplierId: number | null;
  quantity: number | null;
  discountAmount: number | null;
  discountPercent: string;
}

let nextKey = 0;

/** UC12.01.02: tạo/sửa yêu cầu kế hoạch mua dầu (frame 392:9482, 552:8079). */
@Component({
  selector: 'app-purchase-editor',
  imports: [
    CdkDropList,
    CdkDrag,
    CdkDragHandle,
    PurchaseFlowComponent,
    PurchaseStatusTagComponent,
    PurchaseConfirmDialogComponent,
  ],
  providers: [PurchaseApi],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './purchase-editor.component.html',
  styleUrls: ['../purchase-ui.scss', '../purchase-page.scss', './purchase-editor.component.scss'],
})
export class PurchaseEditorComponent implements LeaveAware {
  private readonly api = inject(PurchaseApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toaster = inject(PurchaseToaster);

  protected readonly maxLines = MAX_LINES;
  protected readonly maxNote = MAX_NOTE_LENGTH;
  protected readonly requestId = Number(this.route.snapshot.paramMap.get('id')) || null;

  protected readonly lookups = signal<Lookups | null>(null);
  protected readonly suppliers = signal<SupplierRef[]>([]);
  protected readonly employees = signal<EmployeeRef[]>([]);
  protected readonly detail = signal<RequestDetail | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly lines = signal<EditLine[]>([]);
  protected readonly responsibleId = signal<number | null>(null);
  protected readonly note = signal('');
  protected readonly fieldErrors = signal<Record<string, string[]>>({});
  protected readonly saving = signal(false);
  protected readonly dirty = signal(false);
  protected readonly leaving = signal(false);
  private leaveResolver?: (leave: boolean) => void;

  protected readonly price = computed(
    () => this.detail()?.listedPricePerLiter ?? this.lookups()?.listedPricePerLiter ?? 0,
  );
  protected readonly vat = computed(() => this.lookups()?.vatPercent ?? 8);
  protected readonly amounts = computed<LineAmounts[]>(() =>
    this.lines().map((line) =>
      computeLine(this.price(), this.vat(), line.quantity, line.discountAmount),
    ),
  );
  protected readonly requiredAt = computed(() => {
    const now = this.lookups()?.now;
    const leads = this.lines()
      .map(
        (line) =>
          this.suppliers().find((supplier) => supplier.id === line.supplierId)?.leadTimeDays,
      )
      .filter((lead): lead is number => lead !== undefined);
    if (!now || !leads.length) return null;
    return new Date(Date.parse(now) + Math.min(...leads) * 86_400_000).toISOString();
  });
  protected readonly editable = computed(
    () => !this.requestId || !!this.detail()?.availableActions.includes('edit'),
  );
  protected readonly steps = computed(() =>
    flowSteps(1, { code: this.detail()?.code ?? null }, { code: null }),
  );

  protected readonly money = formatMoney;
  protected readonly number = formatNumber;
  protected readonly liters = formatLiters;
  protected readonly timeDate = formatTimeDate;
  protected readonly initial = initial;
  protected readonly mark = supplierMark;
  protected readonly responsibleName = computed(
    () =>
      this.employees().find((employee) => employee.id === this.responsibleId())?.fullName ?? null,
  );

  protected supplierName(id: number | null): string | null {
    return this.suppliers().find((supplier) => supplier.id === id)?.name ?? null;
  }

  constructor() {
    const query = this.route.snapshot.queryParamMap;
    this.api.useActor(query.get('actor'));
    const detail$: Observable<RequestDetail | null> = this.requestId
      ? this.api.request(this.requestId)
      : of(null);
    this.api.lookups().subscribe({
      next: (lookups) => {
        this.lookups.set(lookups);
        forkJoin([this.api.suppliers(), this.api.employees(), detail$]).subscribe({
          next: ([suppliers, employees, detail]) => {
            this.suppliers.set(suppliers);
            this.employees.set(employees);
            this.detail.set(detail);
            this.responsibleId.set(
              detail ? (detail.responsible?.id ?? null) : lookups.actor.employeeId,
            );
            this.note.set(detail?.note ?? '');
            this.lines.set(
              (detail?.lines ?? []).map((line) =>
                this.withPercent({
                  key: ++nextKey,
                  supplierId: line.supplier?.id ?? null,
                  quantity: line.quantityLiters,
                  discountAmount: line.discountAmount,
                  discountPercent: '',
                }),
              ),
            );
          },
          error: async (error) => this.loadError.set((await purchaseProblem(error)).message),
        });
      },
      error: async (error) => this.loadError.set((await purchaseProblem(error)).message),
    });
  }

  canLeave(): boolean | Promise<boolean> {
    if (!this.dirty()) return true;
    this.leaving.set(true);
    return new Promise((resolve) => (this.leaveResolver = resolve));
  }

  protected answerLeave(leave: boolean): void {
    this.leaving.set(false);
    this.leaveResolver?.(leave);
    this.leaveResolver = undefined;
  }

  protected close(): void {
    const target = this.requestId
      ? ['/purchase-plans/requests', this.requestId]
      : ['/purchase-plans'];
    const queryParams = this.requestId ? {} : { tab: 'plans', view: 'requests' };
    void this.router.navigate(target, { queryParams, queryParamsHandling: 'merge' });
  }

  protected addLine(): void {
    if (this.lines().length >= MAX_LINES) return;
    this.lines.update((lines) => [
      ...lines,
      {
        key: ++nextKey,
        supplierId: null,
        quantity: null,
        discountAmount: null,
        discountPercent: '',
      },
    ]);
    this.touch();
  }

  protected removeLine(index: number): void {
    this.lines.update((lines) => lines.filter((_, position) => position !== index));
    this.fieldErrors.set({});
    this.touch();
  }

  protected drop(event: CdkDragDrop<EditLine[]>): void {
    const lines = [...this.lines()];
    moveItemInArray(lines, event.previousIndex, event.currentIndex);
    this.lines.set(lines);
    this.fieldErrors.set({});
    this.touch();
  }

  protected setSupplier(index: number, value: string): void {
    this.patch(index, { supplierId: value ? Number(value) : null });
  }

  protected setQuantity(index: number, value: string): void {
    const digits = value.replace(/[^\d]/g, '');
    this.patch(index, { quantity: digits ? Number(digits) : null }, true);
  }

  protected setDiscountAmount(index: number, value: string): void {
    const digits = value.replace(/[^\d]/g, '');
    this.patch(index, { discountAmount: digits ? Number(digits) : null }, true);
  }

  protected setDiscountPercent(index: number, value: string): void {
    const line = this.lines()[index];
    const gross = computeLine(this.price(), this.vat(), line.quantity, 0).grossAmount;
    const percent = value.trim() === '' ? null : Number(value.replace(',', '.'));
    const amount =
      percent === null || Number.isNaN(percent) ? null : percentToAmount(percent, gross);
    this.lines.update((lines) =>
      lines.map((item, position) =>
        position === index
          ? { ...item, discountPercent: value, discountAmount: amount ?? item.discountAmount }
          : item,
      ),
    );
    this.touch();
  }

  protected supplierTaken(index: number, supplierId: number): boolean {
    return this.lines().some(
      (line, position) => position !== index && line.supplierId === supplierId,
    );
  }

  protected supplierOf(id: number | null): SupplierRef | undefined {
    return this.suppliers().find((supplier) => supplier.id === id);
  }

  protected errorOf(path: string): string | null {
    return this.fieldErrors()[path]?.[0] ?? null;
  }

  protected setResponsible(value: string): void {
    this.responsibleId.set(value ? Number(value) : null);
    this.touch();
  }

  protected setNote(value: string): void {
    this.note.set(value);
    this.touch();
  }

  protected save(action: 'draft' | 'submit'): void {
    const input: RequestInput = {
      action,
      responsibleId: this.responsibleId(),
      note: this.note().trim() ? this.note() : null,
      lines: this.lines().map((line) => ({
        supplierId: line.supplierId,
        quantityLiters: line.quantity,
        discountAmount: line.discountAmount ?? 0,
      })),
    };
    const detail = this.detail();
    if (detail) input.version = detail.version;
    this.saving.set(true);
    this.fieldErrors.set({});
    const request = detail
      ? this.api.updateRequest(detail.id, input)
      : this.api.createRequest(input);
    request.subscribe({
      next: (mutation) => {
        this.saving.set(false);
        this.dirty.set(false);
        this.toaster.notify(mutation.message);
        void this.router.navigate(['/purchase-plans/requests', mutation.id], {
          queryParamsHandling: 'merge',
        });
      },
      error: (error) => {
        this.saving.set(false);
        const problem = purchaseProblemSync(error);
        this.fieldErrors.set(problem.fields);
        const shown = Object.keys(problem.fields).every((path) =>
          /^(lines(\[\d+\]\.\w+)?|responsibleId|note)$/.test(path),
        );
        if (!Object.keys(problem.fields).length || !shown)
          this.toaster.notify(problem.message, 'error');
      },
    });
  }

  private patch(index: number, change: Partial<EditLine>, recalcPercent = false): void {
    this.lines.update((lines) =>
      lines.map((line, position) => {
        if (position !== index) return line;
        const next = { ...line, ...change };
        return recalcPercent ? this.withPercent(next) : next;
      }),
    );
    this.touch();
  }

  private withPercent(line: EditLine): EditLine {
    const percent = computeLine(
      this.price(),
      this.vat(),
      line.quantity,
      line.discountAmount,
    ).discountPercent;
    return {
      ...line,
      discountPercent: line.discountAmount && percent !== null ? String(percent) : '',
    };
  }

  private touch(): void {
    this.dirty.set(true);
  }
}
