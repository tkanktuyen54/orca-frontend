import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { routes } from '../../../app.routes';
import {
  Line,
  Lookups,
  OrderDetail,
  PlanDetail,
  RequestDetail,
  SupplierRef,
} from '../purchase-plans.model';

const P = '/api/fuel-management/v1/purchase-plans';

function user(permissions: Partial<Lookups['permissions']>): Lookups {
  return {
    branchCode: 'DEMO',
    actor: { id: 3, username: 'approver', fullName: 'Phan Bảo Tín', employeeId: 3 },
    permissions: { view: true, create: false, approve: false, cancelOrder: false, ...permissions },
    now: '2026-12-16T03:00:00Z',
    today: '2026-12-16',
    fuelName: 'Dầu diesel DO 0.05S',
    listedPricePerLiter: 19850,
    vatPercent: 8,
    maxImportLiters: 150,
  };
}

const supplier = (id: number): SupplierRef => ({
  id,
  code: 'NCC0' + id,
  name: 'Nhà cung cấp ' + id,
  companyName: 'Công ty ' + id,
  paymentMethod: 'postpaid',
  paymentMethodLabel: 'Trả sau',
  address: 'Số ' + id + ' Hà Nội',
  phone: '0900',
  email: 'ncc@demo.vn',
  leadTimeDays: 2,
});

const lines: Line[] = [
  {
    id: 11,
    position: 1,
    supplier: supplier(1),
    quantityLiters: 10000,
    discountAmount: 1500000,
    discountPercent: 0.76,
    grossAmount: 198500000,
    netAmount: 197000000,
    unitPriceAfterDiscount: 19700,
    vatAmount: 15760000,
    totalAmount: 212760000,
  },
  {
    id: 12,
    position: 2,
    supplier: supplier(2),
    quantityLiters: 10000,
    discountAmount: 0,
    discountPercent: 0,
    grossAmount: 198500000,
    netAmount: 198500000,
    unitPriceAfterDiscount: 19850,
    vatAmount: 15880000,
    totalAmount: 214380000,
  },
];

const pending: RequestDetail = {
  id: 1,
  code: 'YC-KHM-DEMO-0001',
  status: 'pendingApproval',
  version: 1,
  fuelName: 'Dầu diesel DO 0.05S',
  listedPricePerLiter: 19850,
  vatPercent: 8,
  maxImportLiters: 150,
  requiredAt: '2026-12-18T03:00:00Z',
  responsible: { id: 2, code: 'KhanhKT2', fullName: 'Phan Thị Khánh' },
  note: 'Giao trước Tết',
  lines,
  bestLineId: 11,
  selectedLineId: null,
  rejectReason: null,
  createdBy: { id: 2, username: 'creator', fullName: 'Phan Thị Khánh' },
  createdAt: '2026-12-16T03:00:00Z',
  updatedAt: '2026-12-16T03:00:00Z',
  submittedAt: '2026-12-16T03:00:00Z',
  decidedBy: null,
  decidedAt: null,
  availableActions: ['approve', 'reject'],
  plan: null,
  order: null,
};

const orderDetail: OrderDetail = {
  id: 7,
  code: 'NCC0126120001',
  status: 'awaitingDelivery',
  version: 1,
  plan: { id: 3, code: 'KHM-DEMO-0001', status: 'approved' },
  fuelName: 'Dầu diesel DO 0.05S',
  quantityLiters: 10000,
  listedPricePerLiter: 19850,
  unitPriceAfterDiscount: 19700,
  discountAmount: 1500000,
  grossAmount: 198500000,
  netAmount: 197000000,
  vatPercent: 8,
  vatAmount: 15760000,
  totalAmount: 212760000,
  supplier: supplier(1),
  responsible: { id: 2, code: 'KhanhKT2', fullName: 'Phan Thị Khánh' },
  orderedAt: '2026-12-16T03:00:00Z',
  requiredAt: '2026-12-18T03:00:00Z',
  note: null,
  cancelledBy: null,
  cancelledAt: null,
  availableActions: ['cancel'],
};

describe('purchase detail screens', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function open(
    url: string,
    permissions: Partial<Lookups['permissions']>,
    path: string,
    data: unknown,
  ) {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    http.expectOne(P + '/lookups').flush({ isSuccess: true, data: user(permissions) });
    http.expectOne(P + path).flush({ isSuccess: true, data });
    harness.detectChanges();
    return { harness, element: harness.routeNativeElement! };
  }

  function button(element: HTMLElement, label: string): HTMLButtonElement | undefined {
    return [...element.querySelectorAll('button')].find((b) => b.textContent?.trim() === label);
  }

  const tick = () => new Promise((resolve) => setTimeout(resolve));

  it('shows only the actions the backend allows', async () => {
    const { element } = await open(
      '/purchase-plans/requests/1?actor=approver',
      { approve: true },
      '/requests/1',
      pending,
    );
    expect(element.textContent).toContain('YC-KHM-DEMO-0001');
    expect(button(element, 'Phê duyệt')).toBeDefined();
    expect(button(element, 'Từ chối')).toBeDefined();
    expect(button(element, 'Sửa')).toBeUndefined();
    expect(button(element, 'Thu hồi')).toBeUndefined();
    expect(element.textContent).toContain('212,760,000 đ');
    expect(element.textContent).toContain('Giao trước Tết');
  });

  it('approves the chosen supplier and opens the official plan', async () => {
    const { harness, element } = await open(
      '/purchase-plans/requests/1?actor=approver',
      { approve: true },
      '/requests/1',
      pending,
    );
    button(element, 'Phê duyệt')!.click();
    await tick();
    harness.detectChanges();
    expect(TestBed.inject(Router).url).toBe(
      '/purchase-plans/requests/1?actor=approver&mode=approve',
    );
    expect(element.textContent).toContain('Vui lòng chọn 1 nhà cung cấp');
    expect(element.querySelector('[data-line-id="11"]')!.textContent).toContain('ƯU ĐÃI NHẤT');
    button(element, 'Phê duyệt')!.click();
    harness.detectChanges();
    expect(element.querySelector('[role="alert"]')?.textContent).toContain(
      'Vui lòng chọn 1 nhà cung cấp để xác nhận phê duyệt.',
    );
    (element.querySelector('[data-line-id="12"] input[type="radio"]') as HTMLInputElement).click();
    harness.detectChanges();
    expect(element.querySelector('.flow-footer')!.textContent).toContain('214,380,000 đ');
    button(element, 'Phê duyệt')!.click();
    harness.detectChanges();
    await tick();
    harness.detectChanges();
    expect(element.querySelector('dialog')!.textContent).toContain(
      'Bạn có chắc muốn phê duyệt kế hoạch mua dầu này với nhà cung cấp đã chọn?',
    );
    (element.querySelector('dialog footer button:last-child') as HTMLButtonElement).click();
    const approve = http.expectOne(P + '/requests/1/approve');
    expect(approve.request.body).toEqual({ version: 1, lineId: 12 });
    approve.flush({
      isSuccess: true,
      data: {
        id: 1,
        code: pending.code,
        status: 'approved',
        version: 2,
        message: 'Đã phê duyệt thành công. PO mua dầu đã được tạo tự động.',
        planId: 3,
        planCode: 'KHM-DEMO-0001',
        orderId: 7,
        orderCode: 'NCC0226120001',
      },
    });
    for (let i = 0; i < 10 && TestBed.inject(Router).url.includes('requests'); i++) await tick();
    expect(TestBed.inject(Router).url).toBe('/purchase-plans/plans/3?actor=approver');
  });

  it('rejects with a reason', async () => {
    const { harness, element } = await open(
      '/purchase-plans/requests/1',
      { approve: true },
      '/requests/1',
      pending,
    );
    button(element, 'Từ chối')!.click();
    harness.detectChanges();
    const reason = element.querySelector('dialog textarea') as HTMLTextAreaElement;
    reason.value = 'Giá cao';
    reason.dispatchEvent(new Event('input'));
    [...element.querySelectorAll('dialog button')]
      .find((b) => b.textContent?.trim() === 'Từ chối')!
      .dispatchEvent(new Event('click'));
    const reject = http.expectOne(P + '/requests/1/reject');
    expect(reject.request.body).toEqual({ version: 1, reason: 'Giá cao' });
    reject.flush({
      isSuccess: true,
      data: {
        id: 1,
        code: pending.code,
        status: 'rejected',
        version: 2,
        message: 'Đã từ chối thành công.',
      },
    });
    http
      .expectOne(P + '/requests/1')
      .flush({ isSuccess: true, data: { ...pending, status: 'rejected', availableActions: [] } });
    harness.detectChanges();
    expect(element.querySelector('[role="status"]')?.textContent?.trim()).toBe(
      'Đã từ chối thành công.',
    );
  });

  it('shows the chosen supplier of an official plan', async () => {
    const plan = {
      id: 3,
      code: 'KHM-DEMO-0001',
      status: 'approved',
      request: { id: 1, code: pending.code, status: 'approved' },
      fuelName: pending.fuelName,
      listedPricePerLiter: 19850,
      vatPercent: 8,
      maxImportLiters: 150,
      lines,
      bestLineId: 11,
      selectedLineId: 11,
      supplier: supplier(1),
      quantityLiters: 10000,
      discountAmount: 1500000,
      grossAmount: 198500000,
      netAmount: 197000000,
      vatAmount: 15760000,
      totalAmount: 212760000,
      requiredAt: pending.requiredAt,
      responsible: pending.responsible,
      note: null,
      createdBy: pending.createdBy,
      approvedBy: { id: 3, username: 'approver', fullName: 'Phan Bảo Tín' },
      approvedAt: '2026-12-16T03:00:00Z',
      cancelledAt: null,
      order: { id: 7, code: 'NCC0126120001', status: 'awaitingDelivery' },
    } as PlanDetail;
    const { element } = await open('/purchase-plans/plans/3', {}, '/plans/3', plan);
    expect(element.querySelector('[data-line-id="11"]')!.textContent).toContain('ĐÃ CHỌN');
    expect(element.textContent).toContain('ĐÃ TẠO PO DẦU');
    expect(element.querySelector('a[href*="/purchase-plans/orders/7"]')).not.toBeNull();
    expect(element.textContent).toContain('Số 1 Hà Nội');
  });

  it('cancels an order after confirmation', async () => {
    const { harness, element } = await open(
      '/purchase-plans/orders/7',
      { cancelOrder: true },
      '/orders/7',
      orderDetail,
    );
    expect(element.textContent).toContain('212,760,000 đ');
    expect(element.textContent).toContain('KHM-DEMO-0001');
    button(element, 'Hủy đơn')!.click();
    harness.detectChanges();
    [...element.querySelectorAll('dialog button')]
      .find((b) => b.textContent?.trim() === 'Huỷ đơn')!
      .dispatchEvent(new Event('click'));
    const cancel = http.expectOne(P + '/orders/7/cancel');
    expect(cancel.request.body).toEqual({ version: 1 });
    cancel.flush({
      isSuccess: true,
      data: {
        id: 7,
        code: orderDetail.code,
        status: 'cancelled',
        version: 2,
        message: 'Đã huỷ thành công.',
      },
    });
    http.expectOne(P + '/orders/7').flush({
      isSuccess: true,
      data: { ...orderDetail, status: 'cancelled', availableActions: [] },
    });
    harness.detectChanges();
    expect(button(element, 'Hủy đơn')).toBeUndefined();
    expect(element.textContent).toContain('Đã huỷ');
  });
});
