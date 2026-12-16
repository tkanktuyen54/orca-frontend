import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { PurchaseApi } from '../purchase-api.service';
import { PurchaseConfirmDialogComponent } from '../purchase-confirm-dialog.component';
import { purchaseProblem } from '../purchase-errors';
import {
  FlowStep,
  flowSteps,
  PurchaseFlowComponent,
} from '../purchase-flow/purchase-flow.component';
import {
  formatDateTime,
  formatLiters,
  formatMoney,
  formatTimeDate,
  initials,
  supplierMark,
} from '../purchase-format';
import { OrderDetail, PURCHASE_ICONS } from '../purchase-plans.model';
import { PurchaseToaster } from '../purchase-shell/purchase-shell.component';
import { PurchaseStatusTagComponent } from '../purchase-status-tag.component';
import { PurchaseHistoryComponent } from './purchase-history.component';

/** UC12.01.08 chi tiết đơn mua dầu và huỷ đơn (frame 580:9021). */
@Component({
  selector: 'app-purchase-order-detail',
  imports: [
    PurchaseFlowComponent,
    PurchaseStatusTagComponent,
    PurchaseHistoryComponent,
    PurchaseConfirmDialogComponent,
  ],
  providers: [PurchaseApi],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-purchase-flow [steps]="steps()" (closed)="close()">
      <ng-container flowTools>
        @if (order()) {
          <app-purchase-history
            kind="orders"
            [subjectId]="id"
            [menu]="menu()"
            (selected)="cancelling.set(true)"
          />
        }
      </ng-container>
      <div flowTitle class="pu-title">
        <div class="pu-title-row">
          <h1>Chi tiết mua dầu</h1>
          @if (order(); as current) {
            <app-purchase-status-tag [status]="current.status" />
          }
        </div>
        @if (order(); as current) {
          <p>{{ current.code }}</p>
        }
      </div>
      <ng-container flowActions>
        @if (order()?.availableActions?.includes('cancel')) {
          <button
            type="button"
            class="pu-btn pu-btn-danger-outline cancel"
            (click)="cancelling.set(true)"
          >
            <img src="purchase-plans/trash-red.svg" alt="" />Hủy đơn
          </button>
        }
      </ng-container>

      @if (loadError()) {
        <p class="pu-message" role="alert">{{ loadError() }}</p>
      } @else if (order(); as current) {
        <div class="pu-layout">
          <section class="pu-card goods min-w-0" aria-labelledby="goods-title">
            <h2
              class="flex min-h-[47px] items-center px-[15px] text-base font-semibold text-pu-800"
              id="goods-title"
            >
              Chi tiết hàng hóa
            </h2>
            <div class="goods-box">
              <p
                class="flex min-h-[50px] items-center gap-2 border-y border-pu-200 bg-pu-100 px-3 text-sm font-semibold text-pu-900 uppercase"
              >
                <img src="purchase-plans/oil.svg" alt="" width="24" height="24" />{{
                  current.fuelName
                }}
              </p>
              <dl>
                <div>
                  <dt>Số lượng</dt>
                  <dd>{{ liters(current.quantityLiters) }}</dd>
                </div>
                <div>
                  <dt>Đơn giá ban đầu</dt>
                  <dd>{{ money(current.listedPricePerLiter) }}</dd>
                </div>
                <div>
                  <dt>Đơn giá cuối</dt>
                  <dd>{{ money(current.unitPriceAfterDiscount) }}</dd>
                </div>
                <div>
                  <dt>Thành tiền</dt>
                  <dd class="total">{{ money(current.netAmount) }}</dd>
                </div>
              </dl>
            </div>
          </section>
          <aside class="pu-side">
            <section class="pu-card">
              <header class="pu-side-head">
                Nhà cung cấp
                <span
                  class="pu-side-link ml-auto inline-flex items-center gap-1 text-sm font-bold text-pu-primary"
                  >Xem chi tiết<img src="purchase-plans/caret-right-green.svg" alt=""
                /></span>
              </header>
              <div class="pu-side-body">
                <div class="supplier-account">
                  <span class="thumb">{{ mark(current.supplier.name) }}</span>
                  <span
                    ><strong>{{ current.supplier.companyName }}</strong
                    ><small>{{ current.supplier.code }} - {{ current.supplier.name }}</small></span
                  >
                </div>
                <ul class="contact">
                  <li>
                    <img src="purchase-plans/credit-card.svg" alt="" />Thanh toán
                    {{ current.supplier.paymentMethodLabel.toLowerCase() }}
                  </li>
                  <li>
                    <img src="purchase-plans/clock.svg" alt="" />{{ current.supplier.address }}
                  </li>
                  <li><img src="purchase-plans/phone.svg" alt="" />{{ current.supplier.phone }}</li>
                  <li><img src="purchase-plans/mail.svg" alt="" />{{ current.supplier.email }}</li>
                </ul>
              </div>
            </section>
            <section class="pu-card">
              <header class="pu-side-head">Thông tin khác</header>
              <div class="pu-side-body">
                <span class="pu-info-label">Người phụ trách</span>
                @if (current.responsible; as person) {
                  <div class="pu-person plain">
                    <span class="pu-avatar">{{ initials(person.fullName) }}</span>
                    <span class="pu-person-text"
                      ><strong>{{ person.code }} - {{ person.fullName }}</strong></span
                    >
                  </div>
                }
                <span class="pu-info-label">Thời gian đặt hàng</span>
                <p class="info-value">{{ dateTime(current.orderedAt) }}</p>
                @if (current.cancelledAt) {
                  <span class="pu-info-label">Huỷ bởi</span>
                  <p class="info-value">
                    {{ current.cancelledBy?.fullName }} · {{ dateTime(current.cancelledAt) }}
                  </p>
                }
                @if (current.note) {
                  <span class="pu-info-label">Ghi chú</span>
                  <p class="info-value">{{ current.note }}</p>
                }
              </div>
            </section>
          </aside>
        </div>
      } @else {
        <div role="status" class="pu-layout motion-safe:animate-pulse">
          <span class="sr-only">Đang tải…</span>
          <div class="h-[168px] rounded-[12px] bg-pu-200"></div>
          <div class="grid gap-4">
            <div class="h-[252px] rounded-[12px] bg-pu-200"></div>
            <div class="h-[256px] rounded-[12px] bg-pu-200"></div>
          </div>
        </div>
      }

      <div flowFooter class="pu-footer">
        @if (order(); as current) {
          <dl class="pu-footer-items">
            <div class="pu-footer-item">
              <dt>Chiết khấu</dt>
              <dd class="discount">- {{ money(current.discountAmount) }}</dd>
            </div>
            <div class="pu-footer-item">
              <dt>GTTT trước thuế</dt>
              <dd>{{ money(current.grossAmount) }}</dd>
            </div>
            <div class="pu-footer-item">
              <dt>Tiền thuế</dt>
              <dd>{{ money(current.vatAmount) }}</dd>
            </div>
            <div class="pu-footer-item">
              <dt>Thời gian cần nhập hàng</dt>
              <dd>{{ timeDate(current.requiredAt) }}</dd>
            </div>
          </dl>
          <div class="pu-footer-end grand">
            <span>Tổng thanh toán</span>
            <strong>{{ money(current.totalAmount) }}</strong>
          </div>
        }
      </div>

      @if (cancelling() && order(); as current) {
        <app-purchase-confirm-dialog
          title="Huỷ đơn mua dầu"
          message="Bạn có chắc muốn huỷ đơn mua dầu này? Kế hoạch mua dầu liên kết cũng sẽ chuyển sang trạng thái Đã huỷ. Hành động không thể hoàn tác."
          confirmLabel="Huỷ đơn"
          [busy]="busy()"
          (confirmed)="cancel()"
          (cancelled)="cancelling.set(false)"
        />
      }
    </app-purchase-flow>
  `,
  styleUrls: ['../purchase-ui.scss', '../purchase-page.scss', './purchase-detail.scss'],
})
export class PurchaseOrderDetailComponent {
  private readonly api = inject(PurchaseApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);
  private readonly toaster = inject(PurchaseToaster);

  protected readonly icons = PURCHASE_ICONS;
  protected readonly id = Number(this.route.snapshot.paramMap.get('id'));
  protected readonly order = signal<OrderDetail | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly cancelling = signal(false);
  protected readonly busy = signal(false);
  protected readonly menu = computed(() =>
    this.order()?.availableActions.includes('cancel')
      ? [{ key: 'cancel', label: 'Hủy đơn', danger: true }]
      : [],
  );
  protected readonly steps = computed<FlowStep[]>(() => {
    const order = this.order();
    return flowSteps(
      2,
      {
        code: order?.plan.code ?? null,
        link: order ? ['/purchase-plans/plans', order.plan.id] : null,
      },
      { code: order?.code ?? null },
    );
  });

  protected readonly money = formatMoney;
  protected readonly liters = formatLiters;
  protected readonly dateTime = formatDateTime;
  protected readonly timeDate = formatTimeDate;
  protected readonly initials = initials;
  protected readonly mark = supplierMark;

  constructor() {
    this.api.useActor(this.route.snapshot.queryParamMap.get('actor'));
    forkJoin([this.api.lookups(), this.api.order(this.id)]).subscribe({
      next: ([, order]) => this.order.set(order),
      error: async (error) => this.loadError.set((await purchaseProblem(error)).message),
    });
  }

  protected close(): void {
    void this.router.navigate(['/purchase-plans'], {
      queryParams: { tab: 'orders', view: null },
      queryParamsHandling: 'merge',
    });
  }

  protected cancel(): void {
    const order = this.order();
    if (!order) return;
    this.busy.set(true);
    this.api.cancelOrder(order.id, order.version).subscribe({
      next: (mutation) => {
        this.busy.set(false);
        this.cancelling.set(false);
        this.toaster.notify(mutation.message);
        this.reload();
      },
      error: async (error) => {
        this.busy.set(false);
        this.cancelling.set(false);
        this.toaster.notify((await purchaseProblem(error)).message, 'error');
        this.reload();
      },
    });
  }

  private reload(): void {
    this.api.order(this.id).subscribe({
      next: (order) => this.order.set(order),
      error: async (error) => this.loadError.set((await purchaseProblem(error)).message),
    });
  }
}
