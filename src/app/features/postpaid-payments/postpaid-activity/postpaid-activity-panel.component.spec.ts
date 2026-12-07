import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PostpaidApi } from '../postpaid-api.service';
import { Activity, PeriodSummary } from '../postpaid.model';
import { PostpaidActivityPanelComponent } from './postpaid-activity-panel.component';

const P = '/api/fuel-management/v1/postpaid-payments';

const period: PeriodSummary = {
  id: 7,
  supplierId: 1,
  flow: 'purchase',
  month: '2026-04',
  status: 'partiallyPaid',
  isTentative: false,
  startDate: '2026-04-01',
  endDate: '2026-04-10',
  closedAt: '2026-04-10T17:30:00Z',
  closedBy: { id: 2, username: 'closer', fullName: 'Người chốt công nợ' },
  totalAmount: 25000000,
  paidAmount: 10000000,
  remainingAmount: 15000000,
  dueDate: '2026-04-26',
  dueState: 'normal',
  daysUntilDue: 12,
  purchaseOrderCount: 2,
  documentCount: 1,
  paymentCount: 1,
  version: 3,
  availableActions: ['viewActivity'],
};

const activities: Activity[] = [
  {
    id: 9,
    action: 'recordPayment',
    content: 'Đã ghi nhận thanh toán 10,000,000 đ — Lần 1',
    actor: { id: 3, username: 'payer', fullName: 'Người thanh toán' },
    occurredAt: '2026-04-12T17:10:00Z',
    metadata: { startDate: '2026-04-01', endDate: '2026-04-10', paymentNo: 1, amount: 10000000 },
  },
  {
    id: 5,
    action: 'close',
    content: 'Đã chốt công nợ kỳ 01/04 – 10/04',
    actor: { id: 2, username: 'closer', fullName: 'Người chốt công nợ' },
    occurredAt: '2026-04-10T17:30:00Z',
    metadata: { startDate: '2026-04-01', endDate: '2026-04-10' },
  },
];

@Component({
  imports: [PostpaidActivityPanelComponent],
  template: `
    <button id="opener" type="button" (click)="open.set(true)">Lịch sử hoạt động</button>
    @if (open()) {
      <app-postpaid-activity-panel [period]="period()" (closed)="closed()" />
    }
  `,
})
class PanelHost {
  readonly open = signal(false);
  readonly period = signal(period);
  closes = 0;

  closed(): void {
    this.closes++;
    this.open.set(false);
  }
}

// jsdom chưa có HTMLDialogElement.showModal().
const prototype = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
const original = { showModal: prototype['showModal'], close: prototype['close'] };

describe('PostpaidActivityPanelComponent', () => {
  let fixture: ComponentFixture<PanelHost>;
  let host: PanelHost;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeAll(() => {
    prototype['showModal'] = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
      this.querySelector<HTMLElement>('button')?.focus();
    };
    prototype['close'] = function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  afterAll(() => {
    prototype['showModal'] = original.showModal;
    prototype['close'] = original.close;
  });

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [PostpaidApi, provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(PostpaidApi).useActor('viewer');
    fixture = TestBed.createComponent(PanelHost);
    host = fixture.componentInstance;
    page = fixture.nativeElement as HTMLElement;
    await render();
  });

  afterEach(() => http.verify());

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function open(): Promise<void> {
    const opener = page.querySelector<HTMLButtonElement>('#opener')!;
    opener.focus();
    opener.click();
    await render();
  }

  const dialog = () => page.querySelector<HTMLDialogElement>('dialog');
  const text = (element: Element | null | undefined) =>
    element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';

  it('opens a labelled sheet, shows loading, then the BE sentences newest first in an ordered list', async () => {
    await open();
    const sheet = dialog()!;
    expect(sheet.open).toBe(true);
    expect(sheet.dataset['slot']).toBe('sheet-content');
    expect(text(page.querySelector('#' + sheet.getAttribute('aria-labelledby')))).toBe(
      'Lịch sử hoạt động',
    );
    expect(text(page.querySelector('#' + sheet.getAttribute('aria-describedby')))).toBe(
      'Kỳ 01/04 - 10/04',
    );
    expect(text(sheet.querySelector('[role="status"]'))).toBe('Đang tải lịch sử hoạt động…');

    const request = http.expectOne(P + '/periods/7/activity-history');
    expect(request.request.headers.get('X-Postpaid-Actor')).toBe('viewer');
    request.flush({ isSuccess: true, data: activities });
    await render();

    const list = sheet.querySelector('ol')!;
    expect(list.getAttribute('aria-label')).toBe('Lịch sử hoạt động');
    const items = [...list.querySelectorAll('li')];
    expect(items.map((item) => text(item.querySelector('.activity-content')))).toEqual([
      'Đã ghi nhận thanh toán 10,000,000 đ — Lần 1',
      'Đã chốt công nợ kỳ 01/04 – 10/04',
    ]);
    expect(items.map((item) => text(item.querySelector('.activity-meta')))).toEqual([
      'Người thanh toán · 13/04/2026',
      'Người chốt công nợ · 11/04/2026',
    ]);
    expect(text(list)).not.toContain('[');
  });

  it('shows the empty state', async () => {
    await open();
    http.expectOne(P + '/periods/7/activity-history').flush({ isSuccess: true, data: [] });
    await render();
    expect(text(dialog()!.querySelector('.activity-state'))).toBe('Chưa có lịch sử hoạt động.');
    expect(dialog()!.querySelector('ol')).toBeNull();
  });

  it('shows an error with Thử lại that reloads the history', async () => {
    await open();
    http
      .expectOne(P + '/periods/7/activity-history')
      .flush(
        { isSuccess: false, errorCode: 'Postpaid.PeriodNotFound', message: 'x' },
        { status: 404, statusText: 'Not Found' },
      );
    await render();
    await new Promise((resolve) => setTimeout(resolve));
    await render();
    const alert = dialog()!.querySelector('[role="alert"]')!;
    expect(text(alert.querySelector('p'))).toBe('Không tìm thấy kỳ chốt công nợ.');

    alert.querySelector<HTMLButtonElement>('button')!.click();
    await render();
    http.expectOne(P + '/periods/7/activity-history').flush({ isSuccess: true, data: activities });
    await render();
    expect(dialog()!.querySelectorAll('li')).toHaveLength(2);
  });

  it('closes from ✕ and Esc and returns focus to the opener', async () => {
    await open();
    http.expectOne(P + '/periods/7/activity-history').flush({ isSuccess: true, data: [] });
    await render();

    dialog()!.querySelector<HTMLButtonElement>('[aria-label="Đóng"]')!.click();
    await render();
    await Promise.resolve();
    expect(host.closes).toBe(1);
    expect(dialog()).toBeNull();
    expect(document.activeElement?.id).toBe('opener');

    await open();
    http.expectOne(P + '/periods/7/activity-history').flush({ isSuccess: true, data: [] });
    dialog()!.dispatchEvent(new Event('cancel', { cancelable: true }));
    await render();
    expect(host.closes).toBe(2);
  });

  it('drops a pending request when the period changes', async () => {
    await open();
    const first = http.expectOne(P + '/periods/7/activity-history');
    host.period.set({ ...period, id: 8, startDate: '2026-04-11', endDate: '2026-04-20' });
    await render();
    expect(first.cancelled).toBe(true);
    http.expectOne(P + '/periods/8/activity-history').flush({ isSuccess: true, data: [] });
    await render();
    expect(text(page.querySelector('#' + dialog()!.getAttribute('aria-describedby')))).toBe(
      'Kỳ 11/04 - 20/04',
    );
  });
});
