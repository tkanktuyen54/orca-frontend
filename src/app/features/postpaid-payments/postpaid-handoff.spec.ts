import { Component, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { describe, expect, it } from 'vitest';
import { PostpaidActivityPanelComponent } from './postpaid-activity/postpaid-activity-panel.component';
import { PostpaidClosingDialogComponent } from './postpaid-closing/postpaid-closing-dialog.component';
import { PostpaidPaymentDialogComponent } from './postpaid-payment/postpaid-payment-dialog.component';
import { PostpaidPeriodCardComponent } from './postpaid-period/postpaid-period-card.component';
import { PostpaidStatusTagComponent } from './postpaid-status-tag.component';
import {
  ClosingDialogRequest,
  MonthStatus,
  Mutation,
  PaymentDialogRequest,
  PeriodActionEvent,
  PeriodStatus,
  PeriodSummary,
  PostpaidDialog,
} from './postpaid.model';

const period: PeriodSummary = {
  id: 7,
  supplierId: 1,
  flow: 'purchase',
  month: '2026-04',
  status: 'unpaid',
  isTentative: false,
  startDate: '2026-04-01',
  endDate: '2026-04-10',
  closedAt: '2026-04-11T02:15:00Z',
  closedBy: { id: 2, username: 'closer', fullName: 'Người chốt công nợ' },
  totalAmount: 25000000,
  paidAmount: 0,
  remainingAmount: 25000000,
  dueDate: '2026-04-25',
  dueState: 'normal',
  daysUntilDue: 12,
  purchaseOrderCount: 3,
  documentCount: 2,
  paymentCount: 0,
  version: 1,
  availableActions: ['updateClosing', 'recordPayment', 'viewActivity'],
};

/** Khối gắn dialog mẫu theo Plan FE mục 8 để giữ interface bàn giao cho FE-2…FE-5 biên dịch được. */
@Component({
  imports: [
    PostpaidPeriodCardComponent,
    PostpaidClosingDialogComponent,
    PostpaidPaymentDialogComponent,
    PostpaidActivityPanelComponent,
    PostpaidStatusTagComponent,
  ],
  template: `
    <app-postpaid-period-card
      [period]="period"
      [(expanded)]="expanded"
      (action)="onAction($event)"
    />
    @if (dialog(); as current) {
      @switch (current.kind) {
        @case ('closing') {
          <app-postpaid-closing-dialog
            [request]="closing(current)"
            (saved)="onSaved($event)"
            (closed)="dialog.set(null)"
          />
        }
        @case ('payment') {
          <app-postpaid-payment-dialog
            [request]="payment(current)"
            (saved)="onSaved($event)"
            (closed)="dialog.set(null)"
          />
        }
        @case ('activity') {
          <app-postpaid-activity-panel [period]="period" (closed)="dialog.set(null)" />
        }
      }
    }
    @for (status of periodStatuses; track status) {
      <app-postpaid-status-tag [status]="status" />
    }
    @for (status of monthStatuses; track status) {
      <app-postpaid-status-tag kind="month" [status]="status" />
    }
  `,
})
class HandoffHost {
  readonly period = period;
  readonly expanded = signal(false);
  readonly dialog = signal<PostpaidDialog | null>(null);
  readonly periodStatuses: PeriodStatus[] = [
    'settled',
    'overdue',
    'unpaid',
    'partiallyPaid',
    'open',
  ];
  readonly monthStatuses: MonthStatus[] = ['overdue', 'inProgress', 'completed', 'noTransaction'];
  saved: Mutation | null = null;

  onAction(event: PeriodActionEvent): void {
    if (event.kind === 'viewActivity') this.dialog.set({ kind: 'activity', period: event.period });
    if (event.kind === 'recordPayment' && event.period.id)
      this.dialog.set({ kind: 'payment', mode: 'create', periodId: event.period.id });
    if (event.kind === 'updateClosing' && event.period.id)
      this.dialog.set({ kind: 'closing', mode: 'update', periodId: event.period.id });
  }
  onSaved(mutation: Mutation): void {
    this.saved = mutation;
    this.dialog.set(null);
  }
  closing(dialog: PostpaidDialog): ClosingDialogRequest {
    return dialog as ClosingDialogRequest;
  }
  payment(dialog: PostpaidDialog): PaymentDialogRequest {
    return dialog as PaymentDialogRequest;
  }
}

describe('postpaid handoff stubs', () => {
  it('exposes the agreed selectors, inputs and outputs', () => {
    const fixture = TestBed.createComponent(HandoffHost);
    fixture.detectChanges();
    const host = fixture.componentInstance;
    const card = fixture.debugElement.children[0].componentInstance as PostpaidPeriodCardComponent;

    card.action.emit({ kind: 'recordPayment', period });
    fixture.detectChanges();
    const payment = fixture.nativeElement.querySelector('app-postpaid-payment-dialog');
    expect(payment).not.toBeNull();

    card.expanded.set(true);
    expect(host.expanded()).toBe(true);

    for (const kind of ['updateClosing', 'viewActivity'] as const) {
      card.action.emit({ kind, period });
      fixture.detectChanges();
    }
    expect(fixture.nativeElement.querySelector('app-postpaid-activity-panel')).not.toBeNull();
  });

  it('renders status tags with the labels and data-status of the legend', () => {
    const fixture = TestBed.createComponent(HandoffHost);
    fixture.detectChanges();
    const tags = [
      ...fixture.nativeElement.querySelectorAll('[data-slot="badge"]'),
    ] as HTMLElement[];
    expect(
      tags.map((tag) => [tag.dataset['kind'], tag.dataset['status'], tag.textContent?.trim()]),
    ).toEqual([
      ['period', 'settled', 'Đã tất toán'],
      ['period', 'overdue', 'Quá hạn'],
      ['period', 'unpaid', 'Chưa thanh toán'],
      ['period', 'partiallyPaid', 'Thanh toán một phần'],
      ['period', 'open', 'Chưa chốt'],
      ['month', 'overdue', 'Quá hạn'],
      ['month', 'inProgress', 'Đang diễn ra'],
      ['month', 'completed', 'Hoàn tất'],
      ['month', 'noTransaction', 'Không giao dịch'],
    ]);
  });
});
