import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  Activity,
  ApproveResult,
  BulkRejectResult,
  EmployeeRef,
  ListFilter,
  ListKind,
  Lookups,
  Mutation,
  OrderDetail,
  OrderRow,
  Page,
  PlanDetail,
  PlanRow,
  RequestDetail,
  RequestInput,
  RequestRow,
  SupplierRef,
} from './purchase-plans.model';

/** Base tương đối cùng origin qua proxy (`/api` bị bỏ khi chuyển tới BE). */
export const PURCHASE_API_BASE = '/api/fuel-management/v1/purchase-plans';
export const PURCHASE_ACTOR_HEADER = 'X-Purchase-Actor';

type Query = Record<string, string | number | boolean | null | undefined>;

interface Envelope<T> {
  isSuccess: true;
  data: T;
}

@Injectable()
export class PurchaseApi {
  private readonly http = inject(HttpClient);
  private actor = '';

  /** Nhận `?actor=`; rỗng thì không gửi header (BE coi là admin), giá trị lạ vẫn gửi để BE trả 403. */
  useActor(value: string | null | undefined): void {
    this.actor = value?.trim() ?? '';
  }

  lookups() {
    return this.get<Lookups>('/lookups');
  }

  suppliers(search = '') {
    return this.get<SupplierRef[]>('/suppliers', { search });
  }

  employees(search = '') {
    return this.get<EmployeeRef[]>('/employees', { search });
  }

  requests(filter: ListFilter) {
    return this.get<Page<RequestRow>>('/requests', filter as Query);
  }

  plans(filter: ListFilter) {
    return this.get<Page<PlanRow>>('/plans', filter as Query);
  }

  orders(filter: ListFilter) {
    return this.get<Page<OrderRow>>('/orders', filter as Query);
  }

  exportList(
    kind: ListKind,
    filter: ListFilter,
    columns: string[],
  ): Observable<HttpResponse<Blob>> {
    const body = Object.fromEntries(
      Object.entries(filter).filter(
        ([key, value]) =>
          value !== null &&
          value !== undefined &&
          value !== '' &&
          key !== 'page' &&
          key !== 'pageSize',
      ),
    );
    return this.http.post(
      PURCHASE_API_BASE + '/' + kind + '/exports',
      { ...body, columns },
      { headers: this.headers, responseType: 'blob', observe: 'response' },
    );
  }

  request(id: number) {
    return this.get<RequestDetail>('/requests/' + id);
  }

  requestActivities(id: number) {
    return this.get<Activity[]>('/requests/' + id + '/activities');
  }

  createRequest(input: RequestInput) {
    return this.send<Mutation>('POST', '/requests', input);
  }

  updateRequest(id: number, input: RequestInput) {
    return this.send<Mutation>('PUT', '/requests/' + id, input);
  }

  deleteRequest(id: number, version: number) {
    return this.send<Mutation>('DELETE', '/requests/' + id, undefined, { version });
  }

  recall(id: number, version: number) {
    return this.send<Mutation>('POST', '/requests/' + id + '/recall', { version });
  }

  reject(id: number, body: { version: number; reason: string }) {
    return this.send<Mutation>('POST', '/requests/' + id + '/reject', body);
  }

  approve(id: number, body: { version: number; lineId: number | null }) {
    return this.send<ApproveResult>('POST', '/requests/' + id + '/approve', body);
  }

  bulkReject(ids: number[], reason: string) {
    return this.send<BulkRejectResult>('POST', '/requests/bulk-reject', { ids, reason });
  }

  plan(id: number) {
    return this.get<PlanDetail>('/plans/' + id);
  }

  planActivities(id: number) {
    return this.get<Activity[]>('/plans/' + id + '/activities');
  }

  order(id: number) {
    return this.get<OrderDetail>('/orders/' + id);
  }

  orderActivities(id: number) {
    return this.get<Activity[]>('/orders/' + id + '/activities');
  }

  cancelOrder(id: number, version: number) {
    return this.send<Mutation>('POST', '/orders/' + id + '/cancel', { version });
  }

  private get<T>(path: string, query: Query = {}): Observable<T> {
    return this.http
      .get<Envelope<T>>(PURCHASE_API_BASE + path, { headers: this.headers, params: params(query) })
      .pipe(map((result) => result.data));
  }

  private send<T>(
    method: 'POST' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown,
    query: Query = {},
  ): Observable<T> {
    return this.http
      .request<Envelope<T>>(method, PURCHASE_API_BASE + path, {
        body,
        headers: this.headers,
        params: params(query),
      })
      .pipe(map((result) => result.data));
  }

  private get headers(): Record<string, string> {
    return this.actor ? { [PURCHASE_ACTOR_HEADER]: this.actor } : {};
  }
}

function params(query: Query): HttpParams {
  let result = new HttpParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null || value === '') continue;
    result = result.set(key, value);
  }
  return result;
}
