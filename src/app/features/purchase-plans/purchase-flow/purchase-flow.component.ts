import { ChangeDetectionStrategy, Component, inject, input, output } from '@angular/core';
import { NgTemplateOutlet } from '@angular/common';
import { RouterLink } from '@angular/router';
import { PurchaseToaster } from '../purchase-shell/purchase-shell.component';

export type FlowIcon = 'plan' | 'cart' | 'barrel' | 'card';

export interface FlowStep {
  label: string;
  caption: string;
  icon: FlowIcon;
  /** `current` nền xanh, `selected` viền xanh (bước PO trên màn kế hoạch đã duyệt), `done` dấu tích xanh lá, `todo` xám. */
  state: 'done' | 'current' | 'selected' | 'todo';
  link?: unknown[] | null;
}

const ICONS: Record<FlowIcon, Record<'active' | 'selected' | 'todo', string>> = {
  plan: {
    active: 'step-clipboard.svg',
    selected: 'step-clipboard.svg',
    todo: 'step-clipboard.svg',
  },
  cart: { active: 'step-cart-white.svg', selected: 'step-cart-current.svg', todo: 'step-cart.svg' },
  barrel: { active: 'step-barrel.svg', selected: 'step-barrel.svg', todo: 'step-barrel.svg' },
  card: { active: 'step-card.svg', selected: 'step-card.svg', todo: 'step-card.svg' },
};

/** Thanh tiến trình 4 bước (Stepper Horizontal 2146:13110): Kế hoạch mua → Mua dầu → Nhập dầu → Thanh toán. */
export function flowSteps(
  current: 1 | 2,
  plan: { code: string | null; link?: unknown[] | null },
  order: { code: string | null; link?: unknown[] | null; selected?: boolean },
): FlowStep[] {
  return [
    {
      label: 'Kế hoạch mua',
      caption: plan.code ?? 'N/A',
      icon: 'plan',
      state: current === 1 ? 'current' : 'done',
      link: current === 1 ? null : plan.link,
    },
    {
      label: 'Mua dầu',
      caption: order.code ?? 'N/A',
      icon: 'cart',
      state: current === 2 ? (order.selected ? 'selected' : 'current') : 'todo',
      link: order.link ?? null,
    },
    { label: 'Nhập dầu', caption: 'N/A', icon: 'barrel', state: 'todo' },
    { label: 'Thanh toán', caption: 'N/A', icon: 'card', state: 'todo' },
  ];
}

/**
 * Khung màn toàn trang (frame 392:9482, 394:10387, 399:5296, 580:9021): thanh bước 850 px giữa trang + công cụ phải, dòng tiêu đề,
 * thân 2 cột, footer tổng hợp có bóng. Chiếu nội dung bằng `[flowTools]`, `[flowTitle]`, `[flowActions]`, mặc định, `[flowFooter]`.
 */
@Component({
  selector: 'app-purchase-flow',
  imports: [RouterLink, NgTemplateOutlet],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      class="flow grid h-dvh grid-cols-1 grid-rows-[auto_minmax(0,1fr)_auto] bg-pu-page font-purchase text-pu-800"
    >
      <header class="flow-head border-b border-pu-200 bg-white pb-[11px]">
        <div class="flex items-start justify-between px-3 pt-4 sm:px-6">
          <ol
            class="flow-steps mx-auto flex w-[850px] min-w-0 items-start gap-2 pb-4 max-lg:gap-1"
            aria-label="Tiến trình mua dầu"
          >
            @for (step of steps(); track step.label; let index = $index) {
              @if (index > 0) {
                <li
                  class="flow-trail relative h-8 min-w-0 basis-[150px]"
                  [class.active]="steps()[index - 1].state === 'done'"
                  aria-hidden="true"
                ></li>
              }
              <li
                class="flow-step shrink-0"
                [attr.data-state]="step.state"
                [attr.aria-current]="step.state === 'current' ? 'step' : null"
              >
                @if (step.link) {
                  <a
                    class="flex items-center gap-2.5 hover:underline"
                    [routerLink]="step.link"
                    queryParamsHandling="merge"
                  >
                    <ng-container *ngTemplateOutlet="symbol; context: { $implicit: step }" />
                  </a>
                } @else {
                  <span
                    class="flex items-center gap-2.5"
                    [attr.aria-disabled]="step.state === 'todo' ? true : null"
                  >
                    <ng-container *ngTemplateOutlet="symbol; context: { $implicit: step }" />
                  </span>
                }
              </li>
            }
          </ol>
          <div
            class="flow-tools flex shrink-0 items-center justify-end gap-2.5 max-lg:ml-3 lg:has-[app-purchase-history]:min-w-[104px]"
          >
            <ng-content select="[flowTools]" />
            <button
              type="button"
              class="grid size-8 cursor-pointer place-items-center rounded-[8px] border border-pu-200 bg-white hover:bg-pu-50"
              aria-label="Đóng"
              (click)="closed.emit()"
            >
              <img src="purchase-plans/close.svg" alt="" width="16" height="16" />
            </button>
          </div>
        </div>
        <div
          class="flow-title flex flex-wrap items-center justify-between gap-3 border-t border-pu-200 px-3 pt-[11px] sm:px-6"
        >
          <div class="min-w-0"><ng-content select="[flowTitle]" /></div>
          <div class="flow-actions flex flex-wrap justify-end gap-2 sm:gap-3">
            <ng-content select="[flowActions]" />
          </div>
        </div>
      </header>

      <main class="flow-body overflow-auto px-3 py-4 sm:px-6">
        <ng-content />
      </main>

      <footer class="flow-footer bg-white shadow-pu-card empty:hidden">
        <ng-content select="[flowFooter]" />
      </footer>

      @if (toaster.toast(); as current) {
        <p
          class="flow-toast"
          [class.danger]="current.tone === 'error'"
          [attr.role]="current.tone === 'error' ? 'alert' : 'status'"
        >
          {{ current.message }}
        </p>
      }
    </div>

    <ng-template #symbol let-step>
      <span class="flow-symbol relative block size-8 shrink-0" aria-hidden="true">
        @switch (step.state) {
          @case ('done') {
            <img
              [src]="
                steps()[1].state === 'selected'
                  ? 'purchase-plans/step-done-selected.svg'
                  : 'purchase-plans/step-done.svg'
              "
              alt=""
              width="32"
              height="32"
            />
          }
          @case ('current') {
            <img
              class="step-ring"
              src="purchase-plans/step-current-ring.svg"
              alt=""
              width="36"
              height="36"
            />
            <img src="purchase-plans/step-current.svg" alt="" width="32" height="32" />
            <img
              class="icon"
              [class.flip]="step.icon === 'barrel'"
              [src]="icon(step, 'active')"
              alt=""
              width="18"
              height="18"
            />
          }
          @case ('selected') {
            <img
              class="step-ring"
              src="purchase-plans/step-current-ring.svg"
              alt=""
              width="36"
              height="36"
            />
            <img src="purchase-plans/step-current-green.svg" alt="" width="32" height="32" />
            <img class="icon" [src]="icon(step, 'selected')" alt="" width="18" height="18" />
          }
          @default {
            <img src="purchase-plans/step-todo.svg" alt="" width="32" height="32" />
            <img
              class="icon"
              [class.flip]="step.icon === 'barrel'"
              [src]="icon(step, 'todo')"
              alt=""
              width="18"
              height="18"
            />
          }
        }
      </span>
      <span
        class="flow-text grid whitespace-nowrap max-lg:sr-only"
        [class.sr-only]="
          (step.state === 'current' && !showCurrentLabel()) ||
          (step.state === 'done' && steps()[1].state === 'selected')
        "
      >
        <strong class="text-xs leading-[1.4] font-normal tracking-[-0.01em] text-pu-600">{{
          step.label
        }}</strong>
        <small class="text-[10px] leading-[1.4] font-medium tracking-[-0.02em] text-pu-400">{{
          step.caption
        }}</small>
      </span>
    </ng-template>
  `,
  styleUrl: './purchase-flow.component.scss',
})
export class PurchaseFlowComponent {
  readonly steps = input.required<FlowStep[]>();
  readonly showCurrentLabel = input(false);
  readonly closed = output<void>();

  protected readonly toaster = inject(PurchaseToaster);

  protected icon(step: FlowStep, variant: 'active' | 'selected' | 'todo'): string {
    return 'purchase-plans/' + ICONS[step.icon][variant];
  }
}
