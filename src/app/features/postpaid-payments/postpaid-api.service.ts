import { HttpClient, HttpParams, HttpResponse } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  Activity,
  ClosingInput,
  ClosingPreview,
  IsoDate,
  IsoMonth,
  MonthPeriods,
  Mutation,
  NotificationList,
  Overview,
  PaymentInput,
  PaymentSummary,
  PeriodDetail,
  PostpaidDocument,
  PostpaidFlow,
  PostpaidLookups,
  SupplierRef,
  SupplierYears,
} from './postpaid.model';

/** Base tương đối cùng origin qua proxy (K1); không đọc base tuyệt đối từ environment. */
export const POSTPAID_API_BASE = '/api/fuel-management/v1/postpaid-payments';
export const POSTPAID_ACTOR_HEADER = 'X-Postpaid-Actor';

const flow: PostpaidFlow = 'purchase';
type Query = Record<string, string | number | boolean | null | undefined>;

interface Envelope<T> {
  isSuccess: true;
  data: T;
}

@Injectable()
export class PostpaidApi {
  private readonly http = inject(HttpClient);
  private actor = '';

  /** Nhận chuỗi `?actor=`; rỗng thì không gửi header (BE coi là admin), giá trị lạ vẫn gửi để BE trả 403. */
  useActor(value: string | null | undefined): void {
    this.actor = value?.trim() ?? '';
  }

  lookups() {
    return this.get<PostpaidLookups>('/lookups', { flow });
  }

  suppliers(search = '') {
    return this.get<SupplierRef[]>('/suppliers', { flow, search });
  }

  years(supplierId: number) {
    return this.get<SupplierYears>(supplier(supplierId) + '/years', { flow });
  }

  overview(supplierId: number, year: number) {
    return this.get<Overview>(supplier(supplierId) + '/overview', { flow, year });
  }

  monthPeriods(supplierId: number, month: IsoMonth) {
    return this.get<MonthPeriods>(
      supplier(supplierId) + '/months/' + encodeURIComponent(month) + '/periods',
      { flow },
    );
  }

  exportWorkbook(supplierId: number, year: number): Observable<HttpResponse<Blob>> {
    return this.http.post(
      POSTPAID_API_BASE + supplier(supplierId) + '/exports',
      { flow, year },
      { headers: this.headers, responseType: 'blob', observe: 'response' },
    );
  }

  openPeriod(supplierId: number) {
    return this.get<PeriodDetail | null>(supplier(supplierId) + '/open-period', { flow });
  }

  period(periodId: number) {
    return this.get<PeriodDetail>(period(periodId));
  }

  activity(periodId: number) {
    return this.get<Activity[]>(period(periodId) + '/activity-history');
  }

  closingPreview(supplierId: number, endDate?: IsoDate) {
    return this.get<ClosingPreview>(supplier(supplierId) + '/closings/preview', {
      flow,
      endDate,
    });
  }

  createClosing(supplierId: number, input: ClosingInput) {
    return this.send<Mutation>('POST', supplier(supplierId) + '/closings', input, { flow });
  }

  closingUpdatePreview(periodId: number, endDate?: IsoDate) {
    return this.get<ClosingPreview>(period(periodId) + '/closing/preview', { endDate });
  }

  updateClosing(periodId: number, input: ClosingInput) {
    return this.send<Mutation>('PUT', period(periodId) + '/closing', input);
  }

  uploadDocument(file: File) {
    const body = new FormData();
    body.set('file', file);
    return this.send<PostpaidDocument>('POST', '/documents', body);
  }

  deleteDocument(documentId: number) {
    return this.send<{ id: number }>('DELETE', document(documentId));
  }

  /** Tải nội dung chứng từ qua HttpClient để có header actor (không dùng `downloadUrl` làm href, K12). */
  documentContent(documentId: number): Observable<HttpResponse<Blob>> {
    return this.http.get(POSTPAID_API_BASE + document(documentId) + '/content', {
      headers: this.headers,
      responseType: 'blob',
      observe: 'response',
    });
  }

  paymentSummary(periodId: number, paymentId?: number) {
    return this.get<PaymentSummary>(period(periodId) + '/payment-summary', { paymentId });
  }

  recordPayment(periodId: number, input: PaymentInput) {
    return this.send<Mutation>('POST', period(periodId) + '/payments', input);
  }

  updatePayment(periodId: number, paymentId: number, input: PaymentInput) {
    return this.send<Mutation>('PUT', period(periodId) + '/payments/' + paymentId, input);
  }

  /** UI chưa dùng (D15); để sẵn cho tích hợp chuông. `POST demo/reset` chỉ autotest gọi nên không có ở đây. */
  notifications(unreadOnly = false) {
    return this.get<NotificationList>('/notifications', { unreadOnly });
  }

  private get<T>(path: string, query: Query = {}): Observable<T> {
    return this.http
      .get<Envelope<T>>(POSTPAID_API_BASE + path, { headers: this.headers, params: params(query) })
      .pipe(map((result) => result.data));
  }

  private send<T>(
    method: 'POST' | 'PUT' | 'DELETE',
    path: string,
    body?: unknown,
    query: Query = {},
  ): Observable<T> {
    return this.http
      .request<Envelope<T>>(method, POSTPAID_API_BASE + path, {
        body,
        headers: this.headers,
        params: params(query),
      })
      .pipe(map((result) => result.data));
  }

  private get headers(): Record<string, string> {
    return this.actor ? { [POSTPAID_ACTOR_HEADER]: this.actor } : {};
  }
}

function supplier(id: number): string {
  return '/suppliers/' + id;
}

function period(id: number): string {
  return '/periods/' + id;
}

function document(id: number): string {
  return '/documents/' + id;
}

function params(query: Query): HttpParams {
  let result = new HttpParams();
  for (const [key, value] of Object.entries(query)) {
    if (value === undefined || value === null) continue;
    if (value === '' && key !== 'search') continue;
    result = result.set(key, value);
  }
  return result;
}
