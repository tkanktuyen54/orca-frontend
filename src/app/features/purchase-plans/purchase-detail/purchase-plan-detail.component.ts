import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { forkJoin } from 'rxjs';
import { PurchaseApi } from '../purchase-api.service';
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
  formatNumber,
  formatTimeDate,
  initials,
  supplierMark,
} from '../purchase-format';
import { PlanDetail, PURCHASE_ICONS } from '../purchase-plans.model';
import { PurchaseStatusTagComponent } from '../purchase-status-tag.component';
import { PurchaseHistoryComponent } from './purchase-history.component';
import { PurchaseLinesViewComponent } from './purchase-lines-view.component';

/** UC12.01.03 kế hoạch chính thức đã phê duyệt (frame 399:5296). */
@Component({
  selector: 'app-purchase-plan-detail',
  imports: [
    PurchaseFlowComponent,
    PurchaseStatusTagComponent,
    PurchaseLinesViewComponent,
    PurchaseHistoryComponent,
  ],
  providers: [PurchaseApi],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <app-purchase-flow [steps]="steps()" (closed)="close()">
      <ng-container flowTools>
        @if (plan()) {
          <app-purchase-history kind="plans" [subjectId]="id" />
        }
      </ng-container>
      <div flowTitle class="pu-title">
        <div class="pu-title-row">
          <h1>Kế hoạch mua dầu</h1>
          @if (plan(); as current) {
            <app-purchase-status-tag [status]="current.status" />
          }
        </div>
        @if (plan(); as current) {
          <p>{{ current.code }}</p>
        }
      </div>
      <ng-container flowActions>
        @if (plan()?.order) {
          <span class="po-tag"
            ><img src="purchase-plans/check-circle-gray.svg" alt="" width="16" height="16" />ĐÃ TẠO
            PO DẦU</span
          >
        }
      </ng-container>

      @if (loadError()) {
        <p class="pu-message" role="alert">{{ loadError() }}</p>
      } @else if (plan(); as current) {
        <div class="pu-layout">
          <section class="pu-card pu-card-main with-banner" aria-labelledby="lines-title">
            <header class="pu-card-head">
              <img src="purchase-plans/factory.svg" alt="" /><span id="lines-title"
                >Đề xuất nhà cung cấp</span
              >
            </header>
            <app-purchase-lines-view
              [lines]="current.lines"
              [bestLineId]="current.bestLineId"
              [selectedLineId]="current.selectedLineId"
              mode="decided"
            />
          </section>
          <aside class="pu-side">
            <section class="pu-card">
              <header class="pu-side-head">
                <img src="purchase-plans/factory.svg" alt="" />Nhà cung cấp đã chọn
              </header>
              <div class="pu-side-body">
                <span class="pu-info-label">Nhà cung cấp</span>
                <div class="pu-person supplier-person">
                  <span class="pu-supplier-mark">{{ mark(current.supplier.name) }}</span>
                  <span class="pu-person-text"
                    ><strong>{{ current.supplier.name }}</strong
                    ><small>{{ current.supplier.companyName }}</small></span
                  >
                  <span class="pu-person-go" aria-hidden="true"
                    ><img src="purchase-plans/chevron-right.svg" alt=""
                  /></span>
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
              <header class="pu-side-head">
                <img src="purchase-plans/factory.svg" alt="" />Thông tin khác
              </header>
              <div class="pu-side-body">
                <span class="pu-info-label">Người phụ trách</span>
                @if (current.responsible; as person) {
                  <div class="pu-person">
                    <span class="pu-avatar">{{ initials(person.fullName) }}</span>
                    <span class="pu-person-text"
                      ><strong>{{ person.fullName }}</strong
                      ><small>{{ person.code }}</small></span
                    >
                    <span class="pu-person-go" aria-hidden="true"
                      ><img src="purchase-plans/chevron-right.svg" alt=""
                    /></span>
                  </div>
                }
                <span class="pu-info-label">Thời gian đặt hàng</span>
                <p class="info-value">{{ dateTime(current.approvedAt) }}</p>
                @if (current.cancelledAt) {
                  <span class="pu-info-label">Thời gian huỷ</span>
                  <p class="info-value">{{ dateTime(current.cancelledAt) }}</p>
                }
                @if (current.note) {
                  <span class="pu-info-label">Ghi chú</span>
                  <p class="pu-note">{{ current.note }}</p>
                }
              </div>
            </section>
          </aside>
        </div>
      } @else {
        <p class="pu-message" role="status">Đang tải…</p>
      }

      <div flowFooter class="pu-footer">
        @if (plan(); as current) {
          <dl class="pu-footer-items">
            <div class="pu-footer-item">
              <dt>Giá niêm yết</dt>
              <dd>{{ number(current.listedPricePerLiter) }} đ/L</dd>
            </div>
            <div class="pu-footer-item">
              <dt>Thuế VAT</dt>
              <dd>{{ current.vatPercent }}%</dd>
            </div>
            <div class="pu-footer-item">
              <dt>Lượng dầu nhập tối đa</dt>
              <dd>{{ liters(current.maxImportLiters) }}</dd>
            </div>
            <div class="pu-footer-item">
              <dt>Số lựa chọn</dt>
              <dd>{{ current.lines.length }}</dd>
            </div>
            <div class="pu-footer-item">
              <dt>Thành tiền</dt>
              <dd class="total">{{ money(current.totalAmount) }}</dd>
            </div>
          </dl>
          <div class="pu-footer-end">
            <span>Thời gian cần nhập hàng</span>
            <strong>{{ timeDate(current.requiredAt) }}</strong>
          </div>
        }
      </div>
    </app-purchase-flow>
  `,
  styleUrls: ['../purchase-ui.scss', '../purchase-page.scss', './purchase-detail.scss'],
})
export class PurchasePlanDetailComponent {
  private readonly api = inject(PurchaseApi);
  private readonly route = inject(ActivatedRoute);
  private readonly router = inject(Router);

  protected readonly icons = PURCHASE_ICONS;
  protected readonly id = Number(this.route.snapshot.paramMap.get('id'));
  protected readonly plan = signal<PlanDetail | null>(null);
  protected readonly loadError = signal<string | null>(null);
  protected readonly steps = computed<FlowStep[]>(() => {
    const plan = this.plan();
    const order = plan?.order;
    return flowSteps(
      2,
      { code: plan?.code ?? null },
      {
        code: order?.code ?? null,
        link: order ? ['/purchase-plans/orders', order.id] : null,
        selected: true,
      },
    );
  });

  protected readonly money = formatMoney;
  protected readonly number = formatNumber;
  protected readonly liters = formatLiters;
  protected readonly dateTime = formatDateTime;
  protected readonly timeDate = formatTimeDate;
  protected readonly initials = initials;
  protected readonly mark = supplierMark;

  constructor() {
    this.api.useActor(this.route.snapshot.queryParamMap.get('actor'));
    forkJoin([this.api.lookups(), this.api.plan(this.id)]).subscribe({
      next: ([, plan]) => this.plan.set(plan),
      error: async (error) => this.loadError.set((await purchaseProblem(error)).message),
    });
  }

  protected close(): void {
    void this.router.navigate(['/purchase-plans'], {
      queryParams: { tab: 'plans', view: null },
      queryParamsHandling: 'merge',
    });
  }
}
