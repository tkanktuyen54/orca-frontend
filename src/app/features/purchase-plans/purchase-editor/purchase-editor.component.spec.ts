import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { routes } from '../../../app.routes';
import { Lookups, RequestDetail, SupplierRef } from '../purchase-plans.model';

const P = '/api/fuel-management/v1/purchase-plans';

const user: Lookups = {
  branchCode: 'DEMO',
  actor: { id: 2, username: 'creator', fullName: 'Phan Thị Khánh', employeeId: 2 },
  permissions: { view: true, create: true, approve: false, cancelOrder: false },
  now: '2026-12-16T03:00:00Z',
  today: '2026-12-16',
  fuelName: 'Dầu diesel DO 0.05S',
  listedPricePerLiter: 19850,
  vatPercent: 8,
  maxImportLiters: 150,
};

function supplier(id: number, lead: number): SupplierRef {
  return {
    id,
    code: 'NCC0' + id,
    name: 'Nhà cung cấp ' + id,
    companyName: 'Công ty ' + id,
    paymentMethod: 'postpaid',
    paymentMethodLabel: 'Trả sau',
    address: 'Hà Nội',
    phone: '0123',
    email: 'a@b.vn',
    leadTimeDays: lead,
  };
}

const suppliers = [supplier(1, 2), supplier(2, 3)];
const employees = [
  { id: 1, code: 'AnhNT2', fullName: 'Nguyễn Thị Ngọc Ánh' },
  { id: 2, code: 'KhanhKT2', fullName: 'Phan Thị Khánh' },
];

describe('PurchaseEditorComponent', () => {
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
  });

  async function open(url: string, detail?: RequestDetail) {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl(url);
    http.expectOne(P + '/lookups').flush({ isSuccess: true, data: user });
    http
      .expectOne((req) => req.url === P + '/suppliers')
      .flush({ isSuccess: true, data: suppliers });
    http
      .expectOne((req) => req.url === P + '/employees')
      .flush({ isSuccess: true, data: employees });
    if (detail)
      http.expectOne(P + '/requests/' + detail.id).flush({ isSuccess: true, data: detail });
    harness.detectChanges();
    return { harness, element: harness.routeNativeElement! };
  }

  function button(element: HTMLElement, label: string): HTMLButtonElement {
    return [...element.querySelectorAll('button')].find((b) =>
      b.textContent?.trim().includes(label),
    ) as HTMLButtonElement;
  }

  function type(input: Element, value: string) {
    (input as HTMLInputElement | HTMLSelectElement).value = value;
    input.dispatchEvent(new Event(input.tagName === 'SELECT' ? 'change' : 'input'));
  }

  it('computes amounts of a supplier line in real time', async () => {
    const { harness, element } = await open('/purchase-plans/requests/new');
    expect(element.textContent).toContain('Vui lòng thêm nhà cung cấp');
    button(element, 'Thêm mới').click();
    harness.detectChanges();
    type(element.querySelector('[data-line="0"] select[name="supplier"]')!, '1');
    type(element.querySelector('[data-line="0"] input[name="quantity"]')!, '10000');
    type(element.querySelector('[data-line="0"] input[name="discountAmount"]')!, '1500000');
    harness.detectChanges();
    const amounts = element.querySelector('[data-line="0"] .line-amounts')!.textContent!;
    expect(amounts).toContain('19,700 đ');
    expect(amounts).toContain('15,760,000 đ');
    expect(amounts).toContain('212,760,000 đ');
    expect(
      (element.querySelector('[data-line="0"] input[name="discountPercent"]') as HTMLInputElement)
        .value,
    ).toBe('0.76');
    expect(element.querySelector('.flow-footer')!.textContent).toContain('10:00 18/12/2026');
  });

  it('converts a percent discount and saves a draft', async () => {
    const { harness, element } = await open('/purchase-plans/requests/new');
    button(element, 'Thêm mới').click();
    harness.detectChanges();
    type(element.querySelector('[data-line="0"] select[name="supplier"]')!, '1');
    type(element.querySelector('[data-line="0"] input[name="quantity"]')!, '10000');
    type(element.querySelector('[data-line="0"] input[name="discountPercent"]')!, '1');
    harness.detectChanges();
    expect(
      (element.querySelector('[data-line="0"] input[name="discountAmount"]') as HTMLInputElement)
        .value,
    ).toBe('1,985,000');
    button(element, 'Lưu nháp').click();
    const save = http.expectOne(P + '/requests');
    expect(save.request.method).toBe('POST');
    expect(save.request.body).toEqual({
      action: 'draft',
      responsibleId: 2,
      note: null,
      lines: [{ supplierId: 1, quantityLiters: 10000, discountAmount: 1985000 }],
    });
    save.flush({
      isSuccess: true,
      data: {
        id: 5,
        code: null,
        status: 'draft',
        version: 1,
        message: 'Đã lưu bản nháp thành công.',
      },
    });
    await harness.fixture.whenStable();
    expect(TestBed.inject(Router).url).toBe('/purchase-plans/requests/5');
  });

  it('disables a supplier already chosen on another line', async () => {
    const { harness, element } = await open('/purchase-plans/requests/new');
    button(element, 'Thêm mới').click();
    harness.detectChanges();
    type(element.querySelector('[data-line="0"] select[name="supplier"]')!, '1');
    button(element, 'Thêm nhà cung cấp').click();
    harness.detectChanges();
    const option = element.querySelector(
      '[data-line="1"] select[name="supplier"] option[value="1"]',
    ) as HTMLOptionElement;
    expect(option.disabled).toBe(true);
    expect(element.querySelector('.flow-footer')!.textContent).toContain('1');
  });

  it('shows backend field errors under the line field', async () => {
    const { harness, element } = await open('/purchase-plans/requests/new');
    button(element, 'Thêm mới').click();
    harness.detectChanges();
    button(element, 'Tạo mới').click();
    const save = http.expectOne(P + '/requests');
    expect(save.request.body.action).toBe('submit');
    save.flush(
      {
        isSuccess: false,
        statusCode: 400,
        errorCode: 'PurchasePlan.SupplierRequired',
        message: 'Vui lòng chọn nhà cung cấp.',
        fieldErrors: {
          'lines[0].supplierId': [
            { code: 'PurchasePlan.SupplierRequired', message: 'Vui lòng chọn nhà cung cấp.' },
          ],
        },
      },
      { status: 400, statusText: 'Bad Request' },
    );
    harness.detectChanges();
    expect(element.querySelector('[data-line="0"] .pu-field-error')?.textContent?.trim()).toBe(
      'Vui lòng chọn nhà cung cấp.',
    );
  });

  it('loads a request for editing and sends its version', async () => {
    const detail = {
      id: 9,
      code: 'YC-KHM-DEMO-0001',
      status: 'rejected',
      version: 3,
      responsible: employees[0],
      note: 'Giao sớm',
      lines: [
        { id: 1, position: 1, supplier: suppliers[1], quantityLiters: 500, discountAmount: 0 },
      ],
      availableActions: ['edit', 'delete'],
    } as unknown as RequestDetail;
    const { harness, element } = await open('/purchase-plans/requests/9/edit', detail);
    expect(element.textContent).toContain('YC-KHM-DEMO-0001');
    button(element, 'Cập nhật').click();
    const save = http.expectOne(P + '/requests/9');
    expect(save.request.method).toBe('PUT');
    expect(save.request.body).toEqual({
      action: 'submit',
      responsibleId: 1,
      note: 'Giao sớm',
      lines: [{ supplierId: 2, quantityLiters: 500, discountAmount: 0 }],
      version: 3,
    });
    harness.detectChanges();
  });

  it('asks before leaving with unsaved changes', async () => {
    const { harness, element } = await open('/purchase-plans/requests/new');
    button(element, 'Thêm mới').click();
    harness.detectChanges();
    button(element, 'Hủy').click();
    await new Promise((resolve) => setTimeout(resolve));
    harness.detectChanges();
    expect(element.querySelector('dialog')?.textContent).toContain('Dữ liệu chưa được lưu');
    button(element, 'Tiếp tục nhập').click();
    await new Promise((resolve) => setTimeout(resolve));
    expect(TestBed.inject(Router).url).toBe('/purchase-plans/requests/new');
  });
});
