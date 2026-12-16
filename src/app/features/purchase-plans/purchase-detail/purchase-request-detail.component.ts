import {
  ChangeDetectionStrategy,
  Component,
  computed,
  DestroyRef,
  inject,
  signal,
} from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { PurchaseApi } from '../purchase-api.service';
import { PurchaseConfirmDialogComponent } from '../purchase-confirm-dialog.component';
import { purchaseProblem } from '../purchase-errors';
import { flowSteps, PurchaseFlowComponent } from '../purchase-flow/purchase-flow.component';
import {
  formatDateTime,
  formatLiters,
  formatMoney,
  formatNumber,
  formatTimeDate,
  initial,
  initials,
  supplierMark,
} from '../purchase-format';
import { Lookups, PURCHASE_ICONS, RequestDetail } from '../purchase-plans.model';
import { PurchaseRejectDialogComponent } from '../purchase-reject-dialog.component';
import { PurchaseToaster } from '../purchase-shell/purchase-shell.component';
import { PurchaseStatusTagComponent } from '../purchase-status-tag.component';
import { PurchaseHistoryComponent } from './purchase-history.component';
import { PurchaseLinesViewComponent } from './purchase-lines-view.component';

type Confirm = 'delete' | 'recall' | 'approve' | null;

/** UC12.01.03 chi tiết yêu cầu và UC12.01.04 phê duyệt (`?mode=approve`) theo frame 394:10387, 396:10960, 397:11853. */
@Component({
  selector: 'app-purchase-request-detail',
  imports: [
    PurchaseFlowComponent,
    PurchaseStatusTagComponent,
    PurchaseLinesViewComponent,
    PurchaseHistoryComponent,
    PurchaseConfirmDialogComponent,
    PurchaseRejectDialogComponent,
  ],
  providers: [PurchaseApi],
  changeDetection: ChangeDetectionStrategy.OnPush,
  templateUrl: './purchase-request-detail.component.html',
  styleUrls: ['../purchase-ui.scss', '../purchase-page.scss', './purchase-detail.scss'],
})
export class PurchaseRequestDetailComponent {
  private readonly api = inject(PurchaseApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toaster = inject(PurchaseToaster);

  protected readonly icons = PURCHASE_ICONS;
  protected readonly id = Number(this.route.snapshot.paramMap.get('id'));
  protected readonly lookups = signal<Lookups | null>(null);
  protected readonly detail = signal<RequestDetail | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly approveMode = signal(false);
  protected readonly selectedLineId = signal<number | null>(null);
  protected readonly busy = signal(false);
  protected readonly confirming = signal<Confirm>(null);
  protected readonly rejecting = signal(false);
  protected readonly rejectError = signal<string | null>(null);

  protected readonly actions = computed(() => this.detail()?.availableActions ?? []);
  protected readonly approving = computed(
    () => this.approveMode() && this.actions().includes('approve'),
  );
  protected readonly linesMode = computed(() =>
    this.approving() ? 'approve' : this.detail()?.status === 'approved' ? 'decided' : 'view',
  );
  protected readonly shownSelection = computed(() =>
    this.approving() ? this.selectedLineId() : (this.detail()?.selectedLineId ?? null),
  );
  protected readonly total = computed(() => {
    const id = this.shownSelection();
    return this.detail()?.lines.find((line) => line.id === id)?.totalAmount ?? null;
  });
  /** Keep recall in the overflow menu while selecting a supplier. */
  protected readonly menu = computed(() => {
    const actions = this.actions();
    const items: { key: string; label: string; danger?: boolean }[] = [];
    if (actions.includes('edit')) items.push({ key: 'edit', label: 'Chỉnh sửa' });
    if (actions.includes('delete')) items.push({ key: 'delete', label: 'Xoá', danger: true });
    if (actions.includes('recall') && this.approving())
      items.push({ key: 'recall', label: 'Thu hồi' });
    return items;
  });
  protected readonly showRecallButton = computed(() => this.actions().includes('recall'));
  protected readonly selectedSupplier = computed(() => {
    const detail = this.detail();
    return detail?.lines.find((line) => line.id === detail.selectedLineId)?.supplier ?? null;
  });
  protected readonly steps = computed(() => {
    const detail = this.detail();
    return flowSteps(
      1,
      { code: detail?.plan?.code ?? detail?.code ?? null },
      {
        code: detail?.order?.code ?? null,
        link: detail?.order ? ['/purchase-plans/orders', detail.order.id] : null,
      },
    );
  });

  protected readonly money = formatMoney;
  protected readonly number = formatNumber;
  protected readonly liters = formatLiters;
  protected readonly dateTime = formatDateTime;
  protected readonly timeDate = formatTimeDate;
  protected readonly initial = initial;
  protected readonly initials = initials;
  protected readonly mark = supplierMark;

  constructor() {
    this.api.useActor(this.route.snapshot.queryParamMap.get('actor'));
    const subscription = this.route.queryParamMap.subscribe((query) => {
      this.approveMode.set(query.get('mode') === 'approve');
      if (!this.approveMode()) this.selectedLineId.set(null);
    });
    inject(DestroyRef).onDestroy(() => subscription.unsubscribe());
    forkJoin([this.api.lookups(), this.api.request(this.id)]).subscribe({
      next: ([lookups, detail]) => {
        this.lookups.set(lookups);
        this.detail.set(detail);
      },
      error: async (error) => this.loadError.set((await purchaseProblem(error)).message),
    });
  }

  protected close(): void {
    void this.router.navigate(['/purchase-plans'], {
      queryParams: { tab: 'plans', view: 'requests', mode: null },
      queryParamsHandling: 'merge',
    });
  }

  protected edit(): void {
    void this.router.navigate(['/purchase-plans/requests', this.id, 'edit'], {
      queryParams: { mode: null },
      queryParamsHandling: 'merge',
    });
  }

  protected setApproveMode(on: boolean): void {
    void this.router.navigate([], {
      relativeTo: this.route,
      queryParams: { mode: on ? 'approve' : null },
      queryParamsHandling: 'merge',
    });
  }

  protected menuAction(key: string): void {
    if (key === 'edit') this.edit();
    else if (key === 'delete' || key === 'recall') this.confirming.set(key);
  }

  /** UC12.01.04 nhánh A: chưa chọn NCC → toast lỗi; đã chọn → Confirm Dialog. */
  protected askApprove(): void {
    if (this.selectedLineId() === null) {
      this.toaster.notify('Vui lòng chọn 1 nhà cung cấp để xác nhận phê duyệt.', 'error');
      return;
    }
    this.confirming.set('approve');
  }

  protected confirmTitle(kind: Exclude<Confirm, null>): string {
    return {
      delete: 'Xoá yêu cầu',
      recall: 'Thu hồi kế hoạch mua dầu',
      approve: 'Phê duyệt kế hoạch mua dầu',
    }[kind];
  }

  protected confirmMessage(kind: Exclude<Confirm, null>): string {
    return {
      delete: 'Bạn có chắc muốn xoá yêu cầu kế hoạch mua dầu này?',
      recall: 'Bạn có chắc muốn thu hồi kế hoạch mua dầu này?',
      approve: 'Bạn có chắc muốn phê duyệt kế hoạch mua dầu này với nhà cung cấp đã chọn?',
    }[kind];
  }

  protected confirmLabel(kind: Exclude<Confirm, null>): string {
    return { delete: 'Xoá', recall: 'Thu hồi', approve: 'Phê duyệt' }[kind];
  }

  private approve(): void {
    const detail = this.detail();
    if (!detail) return;
    this.busy.set(true);
    this.api
      .approve(detail.id, { version: detail.version, lineId: this.selectedLineId() })
      .subscribe({
        next: (result) => {
          this.busy.set(false);
          this.confirming.set(null);
          this.toaster.notify(result.message);
          void this.router.navigate(['/purchase-plans/plans', result.planId], {
            queryParams: { mode: null },
            queryParamsHandling: 'merge',
          });
        },
        error: (error) => {
          this.confirming.set(null);
          this.fail(error);
        },
      });
  }

  protected reject(reason: string): void {
    const detail = this.detail();
    if (!detail) return;
    this.busy.set(true);
    this.rejectError.set(null);
    this.api.reject(detail.id, { version: detail.version, reason }).subscribe({
      next: (mutation) => {
        this.busy.set(false);
        this.rejecting.set(false);
        this.toaster.notify(mutation.message);
        this.reload();
      },
      error: async (error) => {
        this.busy.set(false);
        this.rejectError.set((await purchaseProblem(error)).message);
      },
    });
  }

  protected confirm(): void {
    const detail = this.detail();
    const kind = this.confirming();
    if (!detail || !kind) return;
    if (kind === 'approve') {
      this.approve();
      return;
    }
    this.busy.set(true);
    const request =
      kind === 'delete'
        ? this.api.deleteRequest(detail.id, detail.version)
        : this.api.recall(detail.id, detail.version);
    request.subscribe({
      next: (mutation) => {
        this.busy.set(false);
        this.confirming.set(null);
        this.toaster.notify(mutation.message);
        if (kind === 'delete') this.close();
        else this.reload();
      },
      error: (error) => {
        this.confirming.set(null);
        this.fail(error);
      },
    });
  }

  private reload(): void {
    this.api.request(this.id).subscribe({
      next: (detail) => {
        this.detail.set(detail);
        if (!detail.availableActions.includes('approve') && this.approveMode())
          this.setApproveMode(false);
      },
      error: async (error) => this.loadError.set((await purchaseProblem(error)).message),
    });
  }

  private async fail(error: unknown): Promise<void> {
    this.busy.set(false);
    const problem = await purchaseProblem(error);
    this.toaster.notify(problem.fields['lineId']?.[0] ?? problem.message, 'error');
    if (problem.status === 409) this.reload();
  }
}
