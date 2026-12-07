import { HttpHeaders, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { PostpaidApi } from '../postpaid-api.service';
import {
  Payment,
  PeriodActionEvent,
  PeriodDetail,
  PeriodStatus,
  PeriodSummary,
  PostpaidDocument,
  PurchaseOrder,
} from '../postpaid.model';
import { PostpaidDocumentListComponent } from './postpaid-documents.component';
import { PostpaidPeriodCardComponent } from './postpaid-period-card.component';
import { PostpaidPurchaseOrderTableComponent } from './postpaid-po-table.component';

globalThis.ResizeObserver ??= class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
} as unknown as typeof ResizeObserver;

const P = '/api/fuel-management/v1/postpaid-payments';
const actor = { id: 2, username: 'closer', fullName: 'Người chốt công nợ' };

function summary(status: PeriodStatus, patch: Partial<PeriodSummary> = {}): PeriodSummary {
  const open = status === 'open';
  return {
    id: open ? null : 7,
    supplierId: 1,
    flow: 'purchase',
    month: '2026-04',
    status,
    isTentative: open,
    startDate: '2026-04-01',
    endDate: '2026-04-10',
    closedAt: open ? null : '2026-04-10T17:30:00Z',
    closedBy: open ? null : actor,
    totalAmount: 25000000,
    paidAmount: 0,
    remainingAmount: 25000000,
    dueDate: open ? null : '2026-04-26',
    dueState: open ? 'none' : 'normal',
    daysUntilDue: open ? null : 12,
    purchaseOrderCount: 2,
    documentCount: 1,
    paymentCount: 0,
    version: 3,
    availableActions: open ? ['close'] : ['viewActivity'],
    ...patch,
  };
}

const orders: PurchaseOrder[] = [
  {
    id: 12,
    code: 'PO-RFD-912',
    orderedAt: '2026-04-02T18:00:00Z',
    responsible: { employeeId: 4, code: 'NV04', fullName: 'Nguyễn Thị Ánh', avatarUrl: null },
    amount: 100500,
  },
  {
    id: 3,
    code: 'PO-RFD-103',
    orderedAt: '2026-04-01T02:00:00Z',
    responsible: { employeeId: 5, code: 'NV05', fullName: 'Trần An', avatarUrl: '/a.png' },
    amount: 2000000,
  },
];

const documents: PostpaidDocument[] = [
  {
    id: 41,
    fileName: 'Bang_ke_thang_4.pdf',
    contentType: 'application/pdf',
    size: 2048,
    uploadedAt: '2026-04-10T17:00:00Z',
    uploadedBy: actor,
    downloadUrl: P + '/documents/41/content',
  },
];

function payment(no: number, editable: boolean): Payment {
  return {
    id: 100 + no,
    no,
    type: 'partial',
    amount: 5000000 * no,
    paidAt: '2026-04-1' + no + 'T03:05:00Z',
    recordedBy: { id: 3, username: 'payer', fullName: 'Người thanh toán' },
    recordedAt: '2026-04-1' + no + 'T03:06:00Z',
    updatedBy: null,
    updatedAt: null,
    availableActions: editable ? ['updatePayment'] : [],
  };
}

function detail(period: PeriodSummary, patch: Partial<PeriodDetail> = {}): PeriodDetail {
  return {
    ...period,
    paymentTermBasis: 'closingDate',
    paymentTermDays: 15,
    invoiceDate: null,
    updatedAt: null,
    updatedBy: null,
    progress: null,
    purchaseOrders: orders,
    documents: period.status === 'open' ? [] : documents,
    payments: [],
    ...patch,
  };
}

@Component({
  imports: [PostpaidPeriodCardComponent],
  template: `<app-postpaid-period-card
    [period]="period()"
    [(expanded)]="expanded"
    (action)="events.push($event)"
  />`,
})
class CardHost {
  readonly period = signal(summary('unpaid'));
  readonly expanded = signal(false);
  readonly events: PeriodActionEvent[] = [];
}

describe('PostpaidPeriodCardComponent', () => {
  let fixture: ComponentFixture<CardHost>;
  let host: CardHost;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PostpaidApi, provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(PostpaidApi).useActor('closer');
    fixture = TestBed.createComponent(CardHost);
    host = fixture.componentInstance;
    page = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => http.verify());

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const article = () => page.querySelector<HTMLElement>('article');
  const header = () => page.querySelector<HTMLButtonElement>('article > button')!;
  const text = (element: Element | null | undefined) =>
    element?.textContent?.replace(/\s+/g, ' ').trim() ?? '';
  const nameOf = (element: Element) =>
    text(page.querySelector('#' + element.getAttribute('aria-labelledby')));
  const buttons = () =>
    [...page.querySelectorAll<HTMLButtonElement>('.action-bar button')].map((item) => text(item));
  const button = (name: string) =>
    [...page.querySelectorAll<HTMLButtonElement>('button')].find(
      (item) => text(item) === name || item.getAttribute('aria-label') === name,
    );

  async function expand(response: PeriodDetail | null, path = '/periods/7'): Promise<void> {
    await render();
    if (header().getAttribute('aria-expanded') === 'false') header().click();
    await render();
    const request = http.expectOne(
      P + path + (path.includes('open-period') ? '?flow=purchase' : ''),
    );
    expect(request.request.headers.get('X-Postpaid-Actor')).toBe('closer');
    request.flush({ isSuccess: true, data: response });
    await render();
  }

  it.each([
    ['settled', 'normal', '01/04 - 10/04 · Chốt 11/04/2026', 'Đã tất toán', 'Hạn: 26/04/2026'],
    [
      'overdue',
      'overdue',
      '01/04 - 10/04 · Chốt 11/04/2026',
      'Quá hạn',
      'Hạn: 26/04/2026 - quá hạn',
    ],
    [
      'unpaid',
      'dueSoon',
      '01/04 - 10/04 · Chốt 11/04/2026',
      'Chưa thanh toán',
      'Hạn: 26/04/2026 - Sắp đến hạn',
    ],
    [
      'partiallyPaid',
      'normal',
      '01/04 - 10/04 · Chốt 11/04/2026',
      'Thanh toán một phần',
      'Hạn: 26/04/2026',
    ],
    ['open', 'none', '01/04 - 10/04 · Đang mở', 'Chưa chốt', 'Chưa có hạn thanh toán'],
  ] as const)(
    'renders the %s header as a collapsed article named by one header string',
    async (status, dueState, title, tag, due) => {
      host.period.set(summary(status, { dueState }));
      await render();

      const card = article()!;
      expect(card.dataset['status']).toBe(status);
      expect(nameOf(card)).toBe(title);
      expect(header().getAttribute('aria-expanded')).toBe('false');
      expect(header().getAttribute('aria-controls')).toBe(
        page.querySelector('[data-slot="collapsible-content"]')!.id,
      );
      expect(text(page.querySelector('[data-slot="badge"]'))).toBe(tag);
      expect(text(page.querySelector('.due'))).toBe(due);
      expect(page.querySelector('.due')!.getAttribute('data-due')).toBe(dueState);
      expect(text(page.querySelector('.amount'))).toBe(
        status === 'open' ? '25,000,000 đ (tạm tính)' : '25,000,000 đ',
      );
      expect(page.querySelector('app-postpaid-period-detail')).toBeNull();
    },
  );

  it('loads periods/{id} when opened and renders the unpaid body from the BE response', async () => {
    host.period.set(
      summary('unpaid', { availableActions: ['viewActivity', 'updateClosing', 'recordPayment'] }),
    );
    await expand(
      detail(host.period(), {
        availableActions: ['recordPayment', 'viewActivity', 'updateClosing'],
      }),
    );

    expect(header().getAttribute('aria-expanded')).toBe('true');
    expect(host.expanded()).toBe(true);
    const table = page.querySelector('table')!;
    expect(nameOf(table)).toBe('Đơn mua hàng trong kỳ');
    expect(
      [...table.querySelectorAll('tbody tr')].map((row) =>
        [...row.querySelectorAll('td')].map((cell) =>
          text(cell.querySelector('.owner-name') ?? cell),
        ),
      ),
    ).toEqual([
      ['03/04/2026', 'PO-RFD-912', 'Nguyễn Thị Ánh', '100,500 đ'],
      ['01/04/2026', 'PO-RFD-103', 'Trần An', '2,000,000 đ'],
    ]);
    expect(text(table.querySelector('[data-slot="avatar-fallback"]'))).toBe('TÁ');
    expect(table.querySelector('img[data-slot="avatar-image"]')?.getAttribute('src')).toBe(
      '/a.png',
    );
    expect(table.querySelector('a, [tabindex]')).toBeNull();
    expect(text(page.querySelector('.count'))).toBe('2 đơn');
    expect(nameOf(page.querySelector('app-postpaid-documents ul')!)).toBe('Chứng từ');
    expect(button('Tải xuống Bang_ke_thang_4.pdf')).toBeDefined();
    expect(page.querySelector('app-postpaid-progress')).toBeNull();
    expect(page.querySelector('app-postpaid-payment-history')).toBeNull();
    expect(buttons()).toEqual(['Lịch sử hoạt động', 'Cập nhật CN', 'Ghi nhận TT']);

    button('Ghi nhận TT')!.click();
    button('Lịch sử hoạt động')!.click();
    expect(host.events.map((event) => [event.kind, event.period.id])).toEqual([
      ['recordPayment', 7],
      ['viewActivity', 7],
    ]);
  });

  it('shows Cập nhật CN on the latest overdue period only when BE returns updateClosing', async () => {
    const overdue = summary('overdue', { dueState: 'overdue' });
    host.period.set(overdue);
    await expand(
      detail(overdue, { availableActions: ['viewActivity', 'updateClosing', 'recordPayment'] }),
    );
    expect(buttons()).toEqual(['Lịch sử hoạt động', 'Cập nhật CN', 'Ghi nhận TT']);

    button('Cập nhật CN')!.click();
    expect(host.events.at(-1)?.kind).toBe('updateClosing');

    host.period.set({ ...overdue, version: 4 });
    await render();
    http
      .expectOne(P + '/periods/7')
      .flush({ isSuccess: true, data: detail(overdue, { availableActions: ['viewActivity'] }) });
    await render();
    expect(buttons()).toEqual(['Lịch sử hoạt động']);
  });

  it('renders overdue progress as a named group and payments as a named list with ✏️ by permission', async () => {
    const overdue = summary('overdue', {
      dueState: 'overdue',
      paidAmount: 20000000,
      paymentCount: 2,
    });
    host.period.set(overdue);
    await expand(
      detail(overdue, {
        progress: {
          paidAmount: 20000000,
          remainingAmount: 5000000,
          paidPercent: 80,
          remainingPercent: 20,
          isOverdue: true,
        },
        payments: [payment(2, true), payment(1, false)],
        availableActions: ['viewActivity', 'recordPayment'],
      }),
    );

    const group = page.querySelector('[role="group"]')!;
    expect(nameOf(group)).toBe('Tiến độ thanh toán');
    const cells = (selector: string) =>
      [...group.querySelectorAll(selector + ' > span')].map((item) => text(item));
    expect(cells('.labels')).toEqual(['Đã thanh toán', 'Quá hạn']);
    expect(cells('.amounts')).toEqual(['20,000,000 đ', '5,000,000 đ']);
    expect(cells('.captions')).toEqual(['80% tổng công nợ', '20% quá hạn']);
    const bar = group.querySelector('[role="progressbar"]')!;
    expect(bar.getAttribute('aria-valuenow')).toBe('80');
    expect(bar.getAttribute('aria-valuetext')).toBe('Đã thanh toán 80%, quá hạn 20%');
    expect(group.querySelector('.bar-overdue')).not.toBeNull();

    const list = page.querySelector('app-postpaid-payment-history ol')!;
    expect(nameOf(list)).toBe('Lịch sử thanh toán');
    const items = [...list.querySelectorAll('li')];
    expect(
      items.map((item) => [...item.querySelectorAll('.chip')].map((chip) => text(chip))),
    ).toEqual([
      ['Lần 2', '12/04/2026 10:05'],
      ['Lần 1', '11/04/2026 10:05'],
    ]);
    expect([...items[0].querySelectorAll('dt, dd')].map((cell) => text(cell))).toEqual([
      'Tổng giá trị thanh toán:',
      '10,000,000 đ',
      'Người ghi nhận:',
      'payer - Người thanh toán',
    ]);
    const edits = [...list.querySelectorAll('button')].map((item) =>
      item.getAttribute('aria-label'),
    );
    expect(edits).toEqual(['Chỉnh sửa lần thanh toán 2']);
    expect(edits[0]).toMatch(/^Chỉnh sửa lần thanh toán \d+$/);

    button('Chỉnh sửa lần thanh toán 2')!.click();
    expect(host.events.at(-1)).toEqual({
      kind: 'updatePayment',
      period: expect.objectContaining({ id: 7 }),
      paymentId: 102,
    });
  });

  it('shows only Lịch sử hoạt động for a settled period without progress', async () => {
    const settled = summary('settled', {
      paidAmount: 25000000,
      remainingAmount: 0,
      paymentCount: 1,
    });
    host.period.set(settled);
    await expand(detail(settled, { payments: [payment(1, false)] }));
    expect(page.querySelector('app-postpaid-progress')).toBeNull();
    expect(page.querySelectorAll('app-postpaid-payment-history li')).toHaveLength(1);
    expect(buttons()).toEqual(['Lịch sử hoạt động']);
  });

  it('reads open-period for the open period and keeps only the close action', async () => {
    host.period.set(summary('open'));
    await expand(detail(summary('open')), '/suppliers/1/open-period');
    expect(page.querySelector('app-postpaid-documents')).toBeNull();
    expect(buttons()).toEqual(['Chốt công nợ']);
    button('Chốt công nợ')!.click();
    expect(host.events[0]).toEqual({
      kind: 'close',
      period: expect.objectContaining({ id: null }),
    });
  });

  it('renders an open period with 0 PO as "-", an empty table and no action bar (D22)', async () => {
    const empty = summary('open', { totalAmount: 0, purchaseOrderCount: 0, availableActions: [] });
    host.period.set(empty);
    await expand(detail(empty, { purchaseOrders: [] }), '/suppliers/1/open-period');

    expect(text(page.querySelector('.amount'))).toBe('-');
    expect(text(page.querySelector('.due'))).toBe('Chưa có hạn thanh toán');
    expect(text(page.querySelector('tbody'))).toBe('Không có đơn mua hàng trong kỳ.');
    expect(page.querySelector('.action-bar')).toBeNull();
  });

  it('drops the card when open-period returns null (D22)', async () => {
    host.period.set(summary('open'));
    await expand(null, '/suppliers/1/open-period');
    expect(page.querySelector<HTMLElement>('app-postpaid-period-card')!.hidden).toBe(true);

    host.period.set(summary('open', { version: 4 }));
    host.expanded.set(false);
    await render();
    expect(page.querySelector<HTMLElement>('app-postpaid-period-card')!.hidden).toBe(false);
  });

  it('cancels the old request when the period changes while loading and never mixes data', async () => {
    host.period.set(summary('unpaid'));
    await render();
    header().click();
    await render();
    const first = http.expectOne(P + '/periods/7');

    const other = summary('settled', { id: 8, startDate: '2026-04-11', endDate: '2026-04-20' });
    host.period.set(other);
    await render();
    expect(first.cancelled).toBe(true);
    expect(page.querySelector('[role="status"]')).not.toBeNull();

    http.expectOne(P + '/periods/8').flush({
      isSuccess: true,
      data: detail(other, { purchaseOrders: [orders[1]] }),
    });
    await render();
    expect(nameOf(article()!)).toBe('11/04 - 20/04 · Chốt 11/04/2026');
    expect(page.querySelectorAll('tbody tr')).toHaveLength(1);
    expect(text(page.querySelector('tbody'))).toContain('PO-RFD-103');
  });

  it('shows a retryable error inside the card', async () => {
    await render();
    header().click();
    await render();
    http
      .expectOne(P + '/periods/7')
      .flush(
        { isSuccess: false, errorCode: 'Postpaid.PeriodNotFound', message: 'x' },
        { status: 404, statusText: 'Not Found' },
      );
    await render();
    await new Promise((resolve) => setTimeout(resolve));
    await render();
    expect(text(page.querySelector('[role="alert"] p'))).toBe('Không tìm thấy kỳ chốt công nợ.');

    button('Thử lại')!.click();
    await render();
    http.expectOne(P + '/periods/7').flush({ isSuccess: true, data: detail(summary('unpaid')) });
    await render();
    expect(page.querySelector('[role="alert"]')).toBeNull();
    expect(page.querySelectorAll('tbody tr')).toHaveLength(2);
  });

  it('collapses from the header and from the caller', async () => {
    await expand(detail(summary('unpaid')));
    header().click();
    await render();
    expect(header().getAttribute('aria-expanded')).toBe('false');
    expect(host.expanded()).toBe(false);
    expect(page.querySelector('app-postpaid-period-detail')).toBeNull();

    host.expanded.set(true);
    await render();
    expect(header().getAttribute('aria-expanded')).toBe('true');
    http.expectOne(P + '/periods/7').flush({ isSuccess: true, data: detail(summary('unpaid')) });
  });
});

@Component({
  imports: [PostpaidPurchaseOrderTableComponent, PostpaidDocumentListComponent],
  template: `
    <app-postpaid-po-table
      mode="dialog"
      [orders]="orders()"
      [totalAmount]="2100500"
      [loading]="loading()"
    />
    <app-postpaid-documents
      [documents]="documents"
      [removable]="true"
      (remove)="removed.push($event)"
    />
  `,
})
class HandoffHost {
  readonly orders = signal(orders);
  readonly loading = signal(false);
  readonly documents = documents;
  readonly removed: PostpaidDocument[] = [];
}

describe('FE-4 handoff: app-postpaid-po-table and app-postpaid-documents', () => {
  let fixture: ComponentFixture<HandoffHost>;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeEach(async () => {
    TestBed.configureTestingModule({
      providers: [PostpaidApi, provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    TestBed.inject(PostpaidApi).useActor('closer');
    fixture = TestBed.createComponent(HandoffHost);
    page = fixture.nativeElement as HTMLElement;
    fixture.detectChanges();
    await fixture.whenStable();
  });

  afterEach(() => {
    http.verify();
    vi.restoreAllMocks();
  });

  it('renders the dialog table without the owner column and with a TỔNG CÔNG NỢ footer row', () => {
    const table = page.querySelector('table')!;
    expect(table.getAttribute('aria-label')).toBe('Đơn mua hàng');
    expect([...table.querySelectorAll('thead th')].map((cell) => cell.textContent?.trim())).toEqual(
      ['Thời gian', 'Mã PO', 'Giá trị'],
    );
    const rows = [...table.querySelectorAll('tr')];
    expect(rows.filter((row) => /PO-/.test(row.textContent ?? ''))).toHaveLength(2);
    const footer = [...table.querySelectorAll('tfoot tr > *')].map((cell) =>
      cell.textContent?.trim(),
    );
    expect(footer).toEqual(['Tổng công nợ', '2,100,500 đ']);

    fixture.componentInstance.loading.set(true);
    fixture.detectChanges();
    expect(page.querySelector('[aria-busy="true"]')).not.toBeNull();
  });

  it('emits remove without deleting and downloads through PostpaidApi with the actor header', async () => {
    const remove = page.querySelector<HTMLButtonElement>(
      '[aria-label="Bỏ file Bang_ke_thang_4.pdf"]',
    )!;
    remove.click();
    expect(fixture.componentInstance.removed).toEqual(documents);

    const createObjectURL = vi.fn(() => 'blob:doc');
    Object.assign(URL, { createObjectURL, revokeObjectURL: vi.fn() });
    const click = vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(() => {});
    page.querySelector<HTMLButtonElement>('[aria-label="Tải xuống Bang_ke_thang_4.pdf"]')!.click();
    const request = http.expectOne(P + '/documents/41/content');
    expect(request.request.headers.get('X-Postpaid-Actor')).toBe('closer');
    expect(request.request.responseType).toBe('blob');
    request.flush(new Blob(['%PDF']), {
      headers: new HttpHeaders({
        'Content-Disposition':
          'attachment; filename="Bang_ke.pdf"; filename*=UTF-8\'\'B%E1%BA%A3ng_k%C3%AA.pdf',
      }),
    });
    expect(createObjectURL).toHaveBeenCalled();
    expect(click).toHaveBeenCalled();
    expect((click.mock.contexts[0] as HTMLAnchorElement).download).toBe('Bảng_kê.pdf');
  });
});
