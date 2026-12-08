import { provideHttpClient } from '@angular/common/http';
import {
  HttpTestingController,
  provideHttpClientTesting,
  TestRequest,
} from '@angular/common/http/testing';
import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { PostpaidApi } from '../postpaid-api.service';
import { Mutation, PaymentDialogRequest, PaymentSummary } from '../postpaid.model';
import { PostpaidPaymentDialogComponent } from './postpaid-payment-dialog.component';

globalThis.ResizeObserver ??= class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
} as unknown as typeof ResizeObserver;

const P = '/api/fuel-management/v1/postpaid-payments';
const NOW = '2026-04-15T03:00:30Z'; // 10:00:30 Asia/Ho_Chi_Minh

const createSummary: PaymentSummary = {
  mode: 'create',
  periodId: 7,
  version: 3,
  startDate: '2026-04-01',
  endDate: '2026-04-10',
  totalAmount: 100000000,
  paidBeforeAmount: 40000000,
  remainingAmount: 60000000,
  defaultType: 'partial',
  defaultPaidAt: NOW,
  payment: null,
};

const updateSummary: PaymentSummary = {
  ...createSummary,
  mode: 'update',
  paidBeforeAmount: 30000000,
  remainingAmount: 70000000,
  defaultPaidAt: '2026-04-12T02:15:42.123Z', // 12/04/2026 09:15
  payment: {
    id: 5,
    no: 2,
    type: 'partial',
    amount: 10000000,
    paidAt: '2026-04-12T02:15:42.123Z',
  },
};

const mutation = { message: 'Đã ghi nhận thanh toán thành công.' } as Mutation;

@Component({
  imports: [PostpaidPaymentDialogComponent],
  template: `
    <button id="opener" type="button">Ghi nhận TT</button>
    @if (request(); as current) {
      <app-postpaid-payment-dialog
        [request]="current"
        (saved)="saved.push($event)"
        (closed)="closed = closed + 1; request.set(null)"
      />
    }
  `,
})
class Host {
  readonly request = signal<PaymentDialogRequest | null>(null);
  saved: Mutation[] = [];
  closed = 0;
}

// jsdom chưa có HTMLDialogElement.showModal(); mô phỏng bước focus của trình duyệt (ưu tiên `autofocus`).
const prototype = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
const original = { showModal: prototype['showModal'], close: prototype['close'] };

describe('PostpaidPaymentDialogComponent', () => {
  let fixture: ComponentFixture<Host>;
  let host: Host;
  let page: HTMLElement;
  let http: HttpTestingController;

  beforeAll(() => {
    prototype['showModal'] = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
      this.querySelector<HTMLElement>('[autofocus]')?.focus();
    };
    prototype['close'] = function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  afterAll(() => {
    prototype['showModal'] = original.showModal;
    prototype['close'] = original.close;
  });

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PostpaidApi, provideHttpClient(), provideHttpClientTesting()],
    });
    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(Host);
    host = fixture.componentInstance;
    page = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    http.verify();
    TestBed.resetTestingModule();
  });

  async function settle(): Promise<void> {
    for (let i = 0; i < 3; i++) {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  async function open(
    request: PaymentDialogRequest = { kind: 'payment', mode: 'create', periodId: 7 },
    summary: PaymentSummary | null = request.mode === 'update' ? updateSummary : createSummary,
  ): Promise<void> {
    const opener = page.querySelector<HTMLButtonElement>('#opener')!;
    opener.focus();
    host.request.set(request);
    await settle();
    if (!summary) return;
    const summaryRequest = http.expectOne((req) => req.url === P + '/periods/7/payment-summary');
    expect(summaryRequest.request.params.get('paymentId')).toBe(
      request.mode === 'update' ? String(request.paymentId) : null,
    );
    summaryRequest.flush({ isSuccess: true, data: summary });
    http
      .expectOne(P + '/lookups?flow=purchase')
      .flush({ isSuccess: true, data: { now: NOW, today: '2026-04-15' } });
    await settle();
  }

  function fail(req: TestRequest, status: number, body: object): void {
    req.flush({ isSuccess: false, statusCode: status, ...body }, { status, statusText: 'Error' });
  }

  const dialog = () => page.querySelector<HTMLDialogElement>('dialog:not([role="alertdialog"])');
  const confirm = () => page.querySelector<HTMLDialogElement>('dialog[role="alertdialog"]');
  const button = (name: string, scope: ParentNode = page) =>
    [...scope.querySelectorAll('button')].find(
      (item) => (item.getAttribute('aria-label') ?? item.textContent?.trim()) === name,
    );
  const amount = () => page.querySelector<HTMLInputElement>('[aria-label="Số tiền thanh toán"]')!;
  const date = () => page.querySelector<HTMLInputElement>('[aria-label="Ngày thanh toán"]')!;
  const time = () => page.querySelector<HTMLInputElement>('[aria-label="Giờ thanh toán"]')!;
  const radios = () => [...page.querySelectorAll<HTMLInputElement>('input[type="radio"]')];
  const text = (element: Element | null | undefined) =>
    element?.textContent?.replace(/\s+/g, ' ').trim();

  async function type(input: HTMLInputElement, value: string, commit = true): Promise<void> {
    input.focus();
    input.value = value;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    if (commit) {
      input.dispatchEvent(new FocusEvent('blur'));
      input.blur();
    }
    await settle();
  }

  async function submit(): Promise<void> {
    button(text(page.querySelector('button[type="submit"]'))!)!.click();
    await settle();
  }

  async function dismiss(target: HTMLDialogElement): Promise<void> {
    target.dispatchEvent(new Event('cancel', { cancelable: true }));
    await settle();
  }

  it('shows the create summary, K4 names and the BE defaults split in Asia/Ho_Chi_Minh', async () => {
    await open();
    const modal = dialog()!;
    const title = document.getElementById(modal.getAttribute('aria-labelledby')!);
    expect(title?.tagName).toBe('H2');
    expect(text(title)).toBe('Ghi nhận thanh toán');
    expect(text(modal.querySelector('header p'))).toBe('Kỳ: 01/04 – 10/04');

    const rows = [...modal.querySelectorAll('dt')].map((dt) => [
      text(dt),
      text(dt.parentElement!.querySelector('dd')),
    ]);
    expect(rows).toEqual([
      ['Tổng công nợ kỳ này', '100,000,000 đ'],
      ['Đã thanh toán trước', '40,000,000 đ'],
      ['Còn phải thanh toán', '60,000,000 đ'],
    ]);

    const group = modal.querySelector('[role="radiogroup"]')!;
    expect(text(document.getElementById(group.getAttribute('aria-labelledby')!))).toBe(
      'Loại thanh toán',
    );
    expect(radios().map((radio) => radio.checked)).toEqual([true, false]);
    expect(amount().value).toBe('');
    expect(amount().placeholder).toBe('Nhập số tiền thanh toán');

    const paidAt = modal.querySelector('[role="group"]')!;
    expect(text(document.getElementById(paidAt.getAttribute('aria-labelledby')!))).toBe(
      'Thời gian thanh toán',
    );
    expect(paidAt.contains(date())).toBe(true);
    expect(paidAt.contains(time())).toBe(true);
    expect(date().type).toBe('text');
    expect(date().value).toBe('15/04/2026');
    expect(time().type).toBe('time');
    expect(time().value).toBe('10:00');
    expect(button('Đóng')).toBeDefined();
    expect(button('Hủy')).toBeDefined();
    expect(button('Ghi nhận')?.type).toBe('submit');
  });

  it('formats the amount, posts a partial payment with the BE default instant and emits saved', async () => {
    await open();
    await type(amount(), '25000000');
    expect(amount().value).toBe('25,000,000');

    await submit();
    expect(text(page.querySelector('button[type="submit"]'))).toBe('Đang ghi nhận…');
    expect(button('Hủy')!.disabled).toBe(true);
    expect(button('Đóng')!.disabled).toBe(true);
    await dismiss(dialog()!);
    expect(confirm()).toBeNull();
    expect(host.closed).toBe(0);

    const req = http.expectOne(P + '/periods/7/payments');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({
      version: 3,
      type: 'partial',
      amount: 25000000,
      paidAt: '2026-04-15T03:00:30.000Z',
    });
    req.flush({ isSuccess: true, data: mutation });
    await settle();
    expect(host.saved).toEqual([mutation]);
    expect(host.closed).toBe(0);
  });

  it('locks the amount to the remaining sum for full payment and sends no amount', async () => {
    await open();
    await type(amount(), '1000');
    radios()[1].click();
    await settle();
    expect(amount().disabled).toBe(true);
    expect(amount().value).toBe('60,000,000');
    expect(amount().getAttribute('aria-label')).toBe('Số tiền thanh toán');

    await type(time(), '09:30');
    await submit();
    const req = http.expectOne(P + '/periods/7/payments');
    expect(req.request.body).toEqual({
      version: 3,
      type: 'full',
      paidAt: '2026-04-15T02:30:00.000Z',
    });
    expect(req.request.body.paidAt).toMatch(/Z$/);
    req.flush({ isSuccess: true, data: mutation });
    await settle();
    expect(host.saved).toEqual([mutation]);
  });

  it('blocks empty, over-remaining and unsafe amounts inline without calling the API', async () => {
    await open();
    const error = () => document.getElementById(amount().getAttribute('aria-describedby') ?? '');

    await submit();
    expect(amount().getAttribute('aria-invalid')).toBe('true');
    expect(text(error())).toBe('Vui lòng nhập số tiền.');
    expect(document.activeElement).toBe(amount());

    await type(amount(), '60000001');
    expect(amount().hasAttribute('aria-invalid')).toBe(false);
    await submit();
    expect(text(error())).toBe('Số tiền không được vượt quá số tiền còn phải trả.');

    await type(amount(), '90071992547409920');
    expect(amount().value).toBe('90,071,992,547,409,920');
    await submit();
    expect(text(error())).toBe('Số tiền thanh toán không hợp lệ.');
    http.expectNone(P + '/periods/7/payments');
  });

  it('loads the update summary by paymentId and blocks editing the amount down to 0', async () => {
    await open({ kind: 'payment', mode: 'update', periodId: 7, paymentId: 5 });
    expect(text(page.querySelector('h2'))).toBe('Chỉnh sửa ghi nhận thanh toán');
    expect(amount().value).toBe('10,000,000');
    expect(date().value).toBe('12/04/2026');
    expect(time().value).toBe('09:15');
    expect(button('Cập nhật')).toBeDefined();

    await type(amount(), '0');
    await submit();
    expect(page.textContent).toContain('Số tiền thanh toán phải lớn hơn 0.');
    http.expectNone(P + '/periods/7/payments/5');

    await type(amount(), '15000000');
    await submit();
    const req = http.expectOne(P + '/periods/7/payments/5');
    expect(req.request.method).toBe('PUT');
    expect(req.request.body).toEqual({
      version: 3,
      type: 'partial',
      amount: 15000000,
      paidAt: '2026-04-12T02:15:42.123Z',
    });
    req.flush({ isSuccess: true, data: mutation });
    await settle();
    expect(host.saved).toEqual([mutation]);
  });

  it('rejects future, malformed and missing payment dates before sending', async () => {
    await open();
    await type(amount(), '1000000');
    await type(time(), '10:01');
    await submit();
    const error = () => document.getElementById(time().getAttribute('aria-describedby') ?? '');
    expect(text(error())).toBe('Thời gian thanh toán không được sau thời điểm hiện tại.');
    expect(date().getAttribute('aria-describedby')).toBe(time().getAttribute('aria-describedby'));

    await type(date(), '16/04/2026');
    await submit();
    expect(text(error())).toBe('Thời gian thanh toán không được sau thời điểm hiện tại.');

    await type(date(), '31/02/2026');
    await submit();
    expect(text(error())).toBe('Ngày thanh toán không đúng định dạng dd/mm/yyyy.');

    await type(date(), '');
    await submit();
    expect(text(error())).toBe('Vui lòng chọn thời gian thanh toán.');
    http.expectNone(P + '/periods/7/payments');
  });

  it.each([
    { mode: 'create', defaultDate: '15/04/2026', path: '/periods/7/payments', method: 'POST' },
    { mode: 'update', defaultDate: '12/04/2026', path: '/periods/7/payments/5', method: 'PUT' },
  ])('blocks a cleared date before blur and saves the replacement in $mode mode', async (test) => {
    if (test.mode === 'create') await open();
    else await open({ kind: 'payment', mode: 'update', periodId: 7, paymentId: 5 });
    await type(amount(), '1000000');
    expect(date().value).toBe(test.defaultDate);

    await type(date(), '', false);
    expect(date().value).toBe('');
    await submit();

    http.expectNone(P + test.path);
    expect(dialog()?.open).toBe(true);
    expect(date().value).toBe('');
    expect(date().getAttribute('aria-invalid')).toBe('true');
    expect(text(document.getElementById(date().getAttribute('aria-describedby') ?? ''))).toBe(
      'Vui lòng chọn thời gian thanh toán.',
    );
    expect(host.closed).toBe(0);
    expect(host.saved).toEqual([]);

    await type(date(), '13/04/2026');
    await type(time(), '08:45');
    expect(date().hasAttribute('aria-invalid')).toBe(false);
    await submit();

    const req = http.expectOne(P + test.path);
    expect(req.request.method).toBe(test.method);
    expect(req.request.body).toEqual({
      version: 3,
      type: 'partial',
      amount: 1000000,
      paidAt: '2026-04-13T01:45:00.000Z',
    });
    req.flush({ isSuccess: true, data: mutation });
    await settle();
    expect(host.saved).toEqual([mutation]);
  });

  it('shows a rejected summary (K8) as a banner with only "Đóng" and closes without confirming', async () => {
    await open({ kind: 'payment', mode: 'update', periodId: 7, paymentId: 4 }, null);
    http.expectOne(P + '/lookups?flow=purchase').flush({ isSuccess: true, data: { now: NOW } });
    const summaryRequest = http.expectOne((req) => req.url === P + '/periods/7/payment-summary');
    expect(summaryRequest.request.params.get('paymentId')).toBe('4');
    fail(summaryRequest, 409, {
      errorCode: 'Postpaid.PaymentNotEditable',
      message: 'Chỉ được chỉnh sửa lần thanh toán mới nhất.',
    });
    await settle();

    expect(text(page.querySelector('[role="alert"]'))).toBe(
      'Chỉ được chỉnh sửa lần thanh toán mới nhất.',
    );
    const footer = dialog()!.querySelector('footer')!;
    expect([...footer.querySelectorAll('button')].map(text)).toEqual(['Đóng']);
    expect(page.querySelector('[aria-label="Số tiền thanh toán"]')).toBeNull();

    button('Đóng', footer)!.click();
    await settle();
    expect(confirm()).toBeNull();
    expect(host.closed).toBe(1);
    expect(host.saved).toEqual([]);
  });

  it('maps BE field errors inline, 409 to a reload banner and 500 to the SC-01 toast', async () => {
    await open();
    await type(amount(), '50000000');
    await submit();
    fail(http.expectOne(P + '/periods/7/payments'), 400, {
      errorCode: 'Postpaid.AmountExceedsRemaining',
      fieldErrors: {
        amount: [
          { code: 'Postpaid.AmountExceedsRemaining', metadata: { remainingAmount: 45000000 } },
        ],
      },
    });
    await settle();
    expect(text(document.getElementById(amount().getAttribute('aria-describedby')!))).toBe(
      'Số tiền không được vượt quá số tiền còn phải trả.',
    );
    expect(page.textContent).toContain('45,000,000 đ');

    await type(amount(), '1000000');
    await submit();
    fail(http.expectOne(P + '/periods/7/payments'), 500, { errorCode: 'Postpaid.Unexpected' });
    await settle();
    const toast = page.querySelector('.pp-payment-toast');
    expect(toast?.getAttribute('role')).toBe('alert');
    expect(text(toast)).toBe('Đã xảy ra lỗi. Vui lòng thử lại.');
    expect(host.saved).toEqual([]);

    await submit();
    fail(http.expectOne(P + '/periods/7/payments'), 409, {
      errorCode: 'Postpaid.VersionConflict',
    });
    await settle();
    expect(text(page.querySelector('.pp-payment-banner'))).toContain(
      'Dữ liệu đã được người khác cập nhật. Vui lòng tải lại.',
    );
    button('Tải lại')!.click();
    await settle();
    http
      .expectOne((req) => req.url === P + '/periods/7/payment-summary')
      .flush({ isSuccess: true, data: { ...createSummary, version: 4 } });
    http.expectOne(P + '/lookups?flow=purchase').flush({ isSuccess: true, data: { now: NOW } });
    await settle();
    expect(amount().value).toBe('');
    expect(page.querySelector('.pp-payment-banner')).toBeNull();
  });

  it('closes an unchanged form at once with Hủy, ✕ and Esc (D23)', async () => {
    for (const how of ['Hủy', 'Đóng', 'Esc'] as const) {
      await open();
      if (how === 'Esc') await dismiss(dialog()!);
      else button(how)!.click();
      await settle();
      expect(confirm(), how).toBeNull();
      expect(dialog(), how).toBeNull();
    }
    expect(host.closed).toBe(3);
    expect(host.saved).toEqual([]);
  });

  it('asks SC-03 for an edited form, keeps data and focus on "Tiếp tục nhập", saves nothing on "Xác nhận huỷ"', async () => {
    await open();
    await type(amount(), '1000000');
    const cancel = button('Hủy')!;
    cancel.focus();
    cancel.click();
    await settle();

    expect(confirm()?.getAttribute('aria-labelledby')).toBeTruthy();
    expect(text(document.getElementById(confirm()!.getAttribute('aria-labelledby')!))).toBe(
      'Huỷ bản ghi?',
    );
    expect(document.activeElement).toBe(button('Tiếp tục nhập'));
    button('Tiếp tục nhập')!.click();
    await settle();
    expect(confirm()).toBeNull();
    expect(amount().value).toBe('1,000,000');
    expect(document.activeElement).toBe(cancel);
    expect(host.closed).toBe(0);

    await dismiss(dialog()!);
    expect(confirm()).not.toBeNull();
    await dismiss(confirm()!);
    expect(confirm()).toBeNull();
    expect(dialog()).not.toBeNull();

    button('Đóng')!.click();
    await settle();
    button('Xác nhận huỷ')!.click();
    await settle();
    expect(dialog()).toBeNull();
    expect(host.closed).toBe(1);
    expect(host.saved).toEqual([]);
    http.expectNone(P + '/periods/7/payments');
  });

  it('treats type, time and uncommitted date text as edits, and edits reverted to the start as unchanged', async () => {
    await open({ kind: 'payment', mode: 'update', periodId: 7, paymentId: 5 });
    const askAndKeep = async () => {
      button('Hủy')!.click();
      await settle();
      const asked = confirm() !== null;
      if (asked) {
        button('Tiếp tục nhập')!.click();
        await settle();
      }
      return asked;
    };

    radios()[1].click();
    await settle();
    expect(await askAndKeep()).toBe(true);
    radios()[0].click();
    await settle();

    await type(time(), '08:00');
    expect(await askAndKeep()).toBe(true);
    await type(time(), '09:15');

    await type(date(), '11/04', false);
    expect(await askAndKeep()).toBe(true);
    await type(date(), '12/04/2026');

    expect(await askAndKeep()).toBe(false);
    expect(host.closed).toBe(1);
  });
});
