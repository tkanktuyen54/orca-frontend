import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../../../app.routes';
import { Lookups, OrderRow, RequestRow } from '../purchase-plans.model';

const P = '/api/fuel-management/v1/purchase-plans';

function lookups(username: string, permissions: Partial<Lookups['permissions']>): Lookups {
  return {
    branchCode: 'DEMO',
    actor: { id: 1, username, fullName: 'Người dùng', employeeId: 1 },
    permissions: { view: true, create: false, approve: false, cancelOrder: false, ...permissions },
    now: '2026-12-16T03:00:00Z',
    today: '2026-12-16',
    fuelName: 'Dầu diesel DO 0.05S',
    listedPricePerLiter: 19850,
    vatPercent: 8,
    maxImportLiters: 0,
  };
}

function requestRow(id: number, status: RequestRow['status']): RequestRow {
  return {
    id,
    code: status === 'draft' ? null : 'YC-KHM-DEMO-000' + id,
    status,
    version: 1,
    suppliers: [{ id: 1, code: 'NCC01', name: 'Petrolimex Hà Nội', companyName: 'Công ty' }],
    quantityLiters: 10000,
    listedPricePerLiter: 19850,
    responsible: { id: 2, code: 'KhanhKT2', fullName: 'Phan Thị Khánh' },
    createdBy: { id: 2, username: 'creator', fullName: 'Phan Thị Khánh' },
    createdAt: '2026-12-16T03:00:00Z',
    updatedAt: '2026-12-16T03:00:00Z',
    availableActions: [],
  };
}

const order: OrderRow = {
  id: 7,
  code: 'NCC0126120001',
  status: 'awaitingDelivery',
  version: 1,
  supplier: { id: 1, code: 'NCC01', name: 'Petrolimex Hà Nội', companyName: 'Công ty' },
  quantityLiters: 10000,
  totalAmount: 212760000,
  requiredAt: '2026-12-18T03:00:00Z',
  orderedAt: '2026-12-16T03:00:00Z',
  responsible: null,
  planId: 3,
  planCode: 'KHM-DEMO-0001',
  availableActions: ['cancel'],
};

describe('PurchaseListComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => vi.useRealTimers());

  async function open(url: string, user: Lookups) {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    const lookupRequest = http.expectOne(P + '/lookups');
    lookupRequest.flush({ isSuccess: true, data: user });
    http.expectOne((req) => req.url === P + '/suppliers').flush({ isSuccess: true, data: [] });
    http.expectOne((req) => req.url === P + '/employees').flush({ isSuccess: true, data: [] });
    harness.detectChanges();
    return { harness, lookupRequest };
  }

  function page<T>(request: TestRequest, items: T[], pendingCount?: number) {
    request.flush({
      isSuccess: true,
      data: { items, page: 1, pageSize: 50, totalCount: items.length, pendingCount },
    });
  }

  it('loads the request tab with the actor header and offers Tạo mới to creators', async () => {
    const { harness, lookupRequest } = await open(
      '/purchase-plans?tab=plans&view=requests&actor=creator',
      lookups('creator', { create: true }),
    );
    expect(lookupRequest.request.headers.get('X-Purchase-Actor')).toBe('creator');
    const list = http.expectOne((req) => req.url === P + '/requests');
    expect(list.request.params.get('page')).toBe('1');
    expect(list.request.headers.get('X-Purchase-Actor')).toBe('creator');
    page(list, [requestRow(1, 'pendingApproval')], 4);
    harness.detectChanges();
    const element = harness.routeNativeElement!;
    expect(element.textContent).toContain('YC-KHM-DEMO-0001');
    expect(element.querySelector('.tab-count')?.textContent?.trim()).toBe('4');
    expect(
      [...element.querySelectorAll('button')].some((b) => b.textContent?.includes('Tạo mới')),
    ).toBe(true);
    expect(element.querySelectorAll('hlm-checkbox')).toHaveLength(0);
  });

  it('hides Chờ duyệt from viewers and shows official plans', async () => {
    const { harness } = await open('/purchase-plans?actor=viewer', lookups('viewer', {}));
    page(
      http.expectOne((req) => req.url === P + '/plans'),
      [],
    );
    harness.detectChanges();
    const text = harness.routeNativeElement!.textContent!;
    expect(text).toContain('Chính thức');
    expect(text).not.toContain('Chờ duyệt');
    expect(text).toContain('Chưa có kế hoạch mua dầu nào');
    http.expectNone((req) => req.url === P + '/requests');
  });

  it('enables row checkboxes only for pending requests when the actor approves', async () => {
    const { harness } = await open(
      '/purchase-plans?view=requests&actor=approver',
      lookups('approver', { approve: true }),
    );
    page(
      http.expectOne((req) => req.url === P + '/requests'),
      [requestRow(1, 'pendingApproval'), requestRow(2, 'rejected')],
      1,
    );
    harness.detectChanges();
    const boxes = [
      ...harness.routeNativeElement!.querySelectorAll('tbody hlm-checkbox brn-checkbox'),
    ];
    expect(boxes).toHaveLength(2);
    expect(boxes[0].getAttribute('data-disabled')).not.toBe('true');
    expect(boxes[1].getAttribute('data-disabled')).toBe('true');
  });

  it('searches after 300 ms from page 1', async () => {
    const { harness } = await open(
      '/purchase-plans',
      lookups('admin', { create: true, approve: true }),
    );
    page(
      http.expectOne((req) => req.url === P + '/plans'),
      [],
    );
    http.match((req) => req.url === P + '/requests').forEach((req) => page(req, [], 0));
    vi.useFakeTimers();
    const search = harness.routeNativeElement!.querySelector(
      'input[type="search"]',
    ) as HTMLInputElement;
    search.value = 'mipec';
    search.dispatchEvent(new Event('input'));
    http.expectNone((req) => req.url === P + '/plans');
    vi.advanceTimersByTime(300);
    const list = http.expectOne((req) => req.url === P + '/plans');
    expect(list.request.params.get('search')).toBe('mipec');
    expect(list.request.params.get('page')).toBe('1');
    page(list, []);
    harness.detectChanges();
    expect(harness.routeNativeElement!.textContent).toContain('Xoá bộ lọc');
  });

  it('cancels an order after confirmation and reloads', async () => {
    const { harness } = await open(
      '/purchase-plans?tab=orders&actor=approver',
      lookups('approver', { approve: true, cancelOrder: true }),
    );
    page(
      http.expectOne((req) => req.url === P + '/orders'),
      [order],
    );
    http.match((req) => req.url === P + '/requests').forEach((req) => page(req, [], 0));
    harness.detectChanges();
    const element = harness.routeNativeElement!;
    (
      element.querySelector('button[aria-label="Huỷ đơn NCC0126120001"]') as HTMLButtonElement
    ).click();
    harness.detectChanges();
    const confirm = [...element.querySelectorAll('dialog button')].find(
      (b) => b.textContent?.trim() === 'Huỷ đơn',
    ) as HTMLButtonElement;
    confirm.click();
    const cancel = http.expectOne(P + '/orders/7/cancel');
    expect(cancel.request.body).toEqual({ version: 1 });
    cancel.flush({
      isSuccess: true,
      data: {
        id: 7,
        code: order.code,
        status: 'cancelled',
        version: 2,
        message: 'Đã huỷ thành công.',
      },
    });
    page(
      http.expectOne((req) => req.url === P + '/orders'),
      [{ ...order, status: 'cancelled', availableActions: [] }],
    );
    harness.detectChanges();
    expect(element.querySelector('[role="status"]')?.textContent?.trim()).toBe(
      'Đã huỷ thành công.',
    );
    expect(element.textContent).toContain('Đã huỷ');
  });
});
