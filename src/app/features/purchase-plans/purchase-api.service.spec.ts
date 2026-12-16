import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { TestBed } from '@angular/core/testing';
import { beforeEach, describe, expect, it } from 'vitest';
import { PURCHASE_ACTOR_HEADER, PurchaseApi } from './purchase-api.service';

const P = '/api/fuel-management/v1/purchase-plans';

describe('PurchaseApi', () => {
  let api: PurchaseApi;
  let http: HttpTestingController;

  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [PurchaseApi, provideHttpClient(), provideHttpClientTesting()],
    });
    api = TestBed.inject(PurchaseApi);
    http = TestBed.inject(HttpTestingController);
  });

  it('sends the actor header only when an actor is chosen', () => {
    let lookups: unknown;
    api.lookups().subscribe((data) => (lookups = data));
    const anonymous = http.expectOne(P + '/lookups');
    expect(anonymous.request.headers.has(PURCHASE_ACTOR_HEADER)).toBe(false);
    anonymous.flush({ isSuccess: true, data: { branchCode: 'DEMO' } });
    expect(lookups).toEqual({ branchCode: 'DEMO' });

    api.useActor('viewer');
    api.lookups().subscribe();
    expect(http.expectOne(P + '/lookups').request.headers.get(PURCHASE_ACTOR_HEADER)).toBe(
      'viewer',
    );
  });

  it('sends list filters as query and skips empty values', () => {
    api
      .requests({ search: 'mipec', status: '', page: 2, pageSize: 25, supplierId: null })
      .subscribe();
    const request = http.expectOne((req) => req.url === P + '/requests');
    expect(request.request.params.toString()).toBe('search=mipec&page=2&pageSize=25');
  });

  it('posts decisions with their bodies', () => {
    api.approve(1, { version: 2, lineId: 5 }).subscribe();
    const approve = http.expectOne(P + '/requests/1/approve');
    expect(approve.request.method).toBe('POST');
    expect(approve.request.body).toEqual({ version: 2, lineId: 5 });

    api.deleteRequest(3, 4).subscribe();
    const remove = http.expectOne(P + '/requests/3?version=4');
    expect(remove.request.method).toBe('DELETE');

    api.cancelOrder(9, 1).subscribe();
    expect(http.expectOne(P + '/orders/9/cancel').request.body).toEqual({ version: 1 });
  });

  it('downloads exports as blobs', () => {
    api.exportList('orders', { status: 'cancelled' }, ['code', 'status']).subscribe();
    const request = http.expectOne(P + '/orders/exports');
    expect(request.request.responseType).toBe('blob');
    expect(request.request.body).toEqual({ status: 'cancelled', columns: ['code', 'status'] });
  });
});
