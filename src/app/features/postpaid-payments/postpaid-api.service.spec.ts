import { HttpResponse, provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { firstValueFrom, Observable } from 'rxjs';
import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import { fileNameFrom } from './postpaid-format';
import { POSTPAID_ACTOR_HEADER, POSTPAID_API_BASE, PostpaidApi } from './postpaid-api.service';

const P = '/api/fuel-management/v1/postpaid-payments';

describe('PostpaidApi', () => {
  let api: PostpaidApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PostpaidApi, provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(PostpaidApi);
    http = TestBed.inject(HttpTestingController);
  });

  afterEach(() => http.verify());

  async function call<T>(
    request: Observable<T>,
    expected: { method: string; path: string; params?: Record<string, string>; body?: unknown },
    data: unknown = { ok: true },
  ): Promise<T> {
    const result = firstValueFrom(request);
    const req = http.expectOne((candidate) => candidate.url === P + expected.path);
    expect(req.request.method).toBe(expected.method);
    const params = Object.fromEntries(
      req.request.params.keys().map((key) => [key, req.request.params.get(key)]),
    );
    expect(params).toEqual(expected.params ?? {});
    if ('body' in expected) expect(req.request.body).toEqual(expected.body);
    req.flush({ isSuccess: true, data });
    return result;
  }

  it('uses the relative contract base and no actor header when ?actor is empty', async () => {
    expect(POSTPAID_API_BASE).toBe(P);
    api.useActor(null);
    const result = firstValueFrom(api.lookups());
    const req = http.expectOne(P + '/lookups?flow=purchase');
    expect(req.request.headers.has(POSTPAID_ACTOR_HEADER)).toBe(false);
    req.flush({ isSuccess: true, data: { branchCode: 'DEMO' } });
    expect(await result).toEqual({ branchCode: 'DEMO' });
  });

  it('turns ?actor into X-Postpaid-Actor on every request, including unknown values', () => {
    api.useActor('viewer');
    api.suppliers().subscribe();
    expect(http.expectOne(() => true).request.headers.get('X-Postpaid-Actor')).toBe('viewer');

    api.useActor('intruder');
    api.documentContent(9).subscribe();
    expect(http.expectOne(() => true).request.headers.get('X-Postpaid-Actor')).toBe('intruder');

    api.useActor('payer');
    api.exportWorkbook(1, 2026).subscribe();
    expect(http.expectOne(() => true).request.headers.get('X-Postpaid-Actor')).toBe('payer');

    api.useActor('closer');
    api.uploadDocument(new File(['a'], 'a.pdf')).subscribe();
    expect(http.expectOne(() => true).request.headers.get('X-Postpaid-Actor')).toBe('closer');
  });

  it('sends lookup and overview reads with flow=purchase and unwraps the envelope', async () => {
    api.useActor('admin');
    await call(api.suppliers(), {
      method: 'GET',
      path: '/suppliers',
      params: { flow: 'purchase', search: '' },
    });
    await call(api.suppliers('cau giay'), {
      method: 'GET',
      path: '/suppliers',
      params: { flow: 'purchase', search: 'cau giay' },
    });
    await call(api.years(1), {
      method: 'GET',
      path: '/suppliers/1/years',
      params: { flow: 'purchase' },
    });
    await call(api.overview(1, 2025), {
      method: 'GET',
      path: '/suppliers/1/overview',
      params: { flow: 'purchase', year: '2025' },
    });
    await call(api.monthPeriods(1, '2026-04'), {
      method: 'GET',
      path: '/suppliers/1/months/2026-04/periods',
      params: { flow: 'purchase' },
    });
    expect(
      await call(
        api.openPeriod(1),
        { method: 'GET', path: '/suppliers/1/open-period', params: { flow: 'purchase' } },
        null,
      ),
    ).toBeNull();
    await call(api.period(7), { method: 'GET', path: '/periods/7' });
    await call(api.activity(7), { method: 'GET', path: '/periods/7/activity-history' });
    await call(api.notifications(), {
      method: 'GET',
      path: '/notifications',
      params: { unreadOnly: 'false' },
    });
  });

  it('sends closing previews and mutations with the contract verbs, query and payload', async () => {
    const input = { version: 3, endDate: '2026-04-10', documentIds: [5, 6] };
    await call(api.closingPreview(1), {
      method: 'GET',
      path: '/suppliers/1/closings/preview',
      params: { flow: 'purchase' },
    });
    await call(api.closingPreview(1, '2026-04-08'), {
      method: 'GET',
      path: '/suppliers/1/closings/preview',
      params: { flow: 'purchase', endDate: '2026-04-08' },
    });
    await call(api.createClosing(1, input), {
      method: 'POST',
      path: '/suppliers/1/closings',
      params: { flow: 'purchase' },
      body: input,
    });
    await call(api.closingUpdatePreview(7), { method: 'GET', path: '/periods/7/closing/preview' });
    await call(api.closingUpdatePreview(7, '2026-04-09'), {
      method: 'GET',
      path: '/periods/7/closing/preview',
      params: { endDate: '2026-04-09' },
    });
    const mutation = await call(
      api.updateClosing(7, input),
      { method: 'PUT', path: '/periods/7/closing', body: input },
      { message: 'Đã cập nhật kỳ chốt công nợ thành công.' },
    );
    expect(mutation.message).toBe('Đã cập nhật kỳ chốt công nợ thành công.');
  });

  it('uploads one multipart file per request and deletes temporary documents', async () => {
    const file = new File(['%PDF'], 'bang-ke.pdf', { type: 'application/pdf' });
    const result = firstValueFrom(api.uploadDocument(file));
    const req = http.expectOne(P + '/documents');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toBeInstanceOf(FormData);
    expect((req.request.body as FormData).get('file')).toBe(file);
    req.flush({ isSuccess: true, data: { id: 11, fileName: 'bang-ke.pdf' } });
    expect((await result).id).toBe(11);

    expect(
      await call(api.deleteDocument(11), { method: 'DELETE', path: '/documents/11' }, { id: 11 }),
    ).toEqual({ id: 11 });
  });

  it('sends payment summary and payment mutations', async () => {
    const input = {
      version: 2,
      type: 'partial' as const,
      amount: 25000000,
      paidAt: '2026-04-11T02:15:00.000Z',
    };
    await call(api.paymentSummary(7), { method: 'GET', path: '/periods/7/payment-summary' });
    await call(api.paymentSummary(7, 3), {
      method: 'GET',
      path: '/periods/7/payment-summary',
      params: { paymentId: '3' },
    });
    await call(api.recordPayment(7, input), {
      method: 'POST',
      path: '/periods/7/payments',
      body: input,
    });
    await call(api.updatePayment(7, 3, input), {
      method: 'PUT',
      path: '/periods/7/payments/3',
      body: input,
    });
  });

  it('downloads the export workbook as a blob and exposes Content-Disposition', async () => {
    api.useActor('viewer');
    const result = firstValueFrom(api.exportWorkbook(1, 2026));
    const req = http.expectOne(P + '/suppliers/1/exports');
    expect(req.request.method).toBe('POST');
    expect(req.request.body).toEqual({ flow: 'purchase', year: 2026 });
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['xlsx']), {
      headers: {
        'Content-Disposition':
          'attachment; filename="cong-no-tra-sau-NCC-TS-01-2026.xlsx"; filename*=UTF-8\'\'cong-no-tra-sau-NCC-TS-01-2026.xlsx',
      },
    });
    const response = await result;
    expect(response).toBeInstanceOf(HttpResponse);
    expect(response.body).toBeInstanceOf(Blob);
    expect(fileNameFrom(response, 'fallback.xlsx')).toBe('cong-no-tra-sau-NCC-TS-01-2026.xlsx');
  });

  it('downloads document content through HttpClient and reads the UTF-8 file name', async () => {
    const result = firstValueFrom(api.documentContent(5));
    const req = http.expectOne(P + '/documents/5/content');
    expect(req.request.method).toBe('GET');
    expect(req.request.responseType).toBe('blob');
    req.flush(new Blob(['%PDF']), {
      headers: {
        'Content-Disposition':
          'attachment; filename="Bang_ke_thang_4.pdf"; filename*=UTF-8\'\'B%E1%BA%A3ng%20k%C3%AA%20th%C3%A1ng%204.pdf',
      },
    });
    expect(fileNameFrom(await result, 'bang-ke.pdf')).toBe('Bảng kê tháng 4.pdf');
  });
});
