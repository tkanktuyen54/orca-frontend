import { HttpClient, HttpParams } from '@angular/common/http';
import { inject, Injectable } from '@angular/core';
import { map, Observable } from 'rxjs';
import {
  BaremCurve,
  BulkAction,
  BulkResult,
  FuelActor,
  FuelFilters,
  FuelLookups,
  FuelPage,
  FuelTab,
  HistoryEvent,
  ProfileInput,
  RequestDetail,
  RequestMutation,
  RequestPage,
  SensorOption,
  SensorReading,
  StationDetail,
  StationRow,
} from './fuel-station.model';

const base = '/api/fuel-management/v1';
const stations = base + '/internal-fuel-stations';
const requests = base + '/internal-fuel-station-requests';
const creation = base + '/internal-fuel-station-creation-requests';

interface Envelope<T> {
  isSuccess: true;
  data: T;
}

interface BulkSelection {
  ids?: number[];
  allMatching?: boolean;
  filters?: FuelFilters;
  excludedIds?: number[];
}

@Injectable()
export class FuelStationApi {
  private readonly http = inject(HttpClient);
  private actor: FuelActor = 'admin';

  useActor(value: string | null): void {
    if (value === 'creator' || value === 'approver' || value === 'viewer') this.actor = value;
  }

  lookups() {
    return this.get<FuelLookups>(stations + '/lookups');
  }
  sensors() {
    return this.get<SensorOption[]>(stations + '/sensors/igas/options');
  }

  official(filters: FuelFilters, page: number, pageSize: number) {
    return this.get<FuelPage<StationRow>>(stations, { ...filters, page, pageSize });
  }

  requests(filters: FuelFilters, page: number, pageSize: number) {
    return this.get<RequestPage>(requests, { ...filters, page, pageSize });
  }

  officialDetail(id: number) {
    return this.get<StationDetail>(stations + '/' + id);
  }
  requestDetail(id: number) {
    return this.get<RequestDetail>(requests + '/' + id);
  }
  draft(id: number) {
    return this.get<RequestDetail>(requests + '/' + id + '/draft');
  }
  history(id: number) {
    return this.get<HistoryEvent[]>(requests + '/' + id + '/activity-history');
  }

  saveDraft(changes: ProfileInput, draft?: RequestDetail) {
    if (!draft) return this.post<RequestMutation>(creation, { changes });
    return this.http
      .put<Envelope<RequestMutation>>(
        creation + '/' + draft.id + '/draft',
        { version: draft.version, draftRevisionId: draft.draftRevisionId, changes },
        this.options,
      )
      .pipe(map((result) => result.data));
  }

  submit(changes: ProfileInput, draft?: RequestDetail) {
    return draft
      ? this.post<RequestMutation>(creation + '/' + draft.id + '/submit', {
          version: draft.version,
          draftRevisionId: draft.draftRevisionId,
          changes,
        })
      : this.post<RequestMutation>(creation + '/submissions', changes);
  }

  transition(
    id: number,
    version: number,
    action: 'approve' | 'reject' | 'revoke' | 'delete',
    reason?: string,
  ) {
    if (action === 'delete') {
      return this.http
        .delete<Envelope<{ id: number }>>(creation + '/' + id, this.options)
        .pipe(map((result) => result.data));
    }
    const path = (action === 'revoke' ? creation : requests) + '/' + id + '/' + action;
    return this.post<RequestMutation>(path, { version, reason });
  }

  bulk(action: BulkAction, selection: BulkSelection, reason?: string) {
    return this.post<BulkResult>(requests + '/bulk-actions', { action, ...selection, reason });
  }

  checkSensor(sensorExternalId: string) {
    return this.post<SensorReading>(stations + '/sensors/igas/check', {
      vendor: 'igas',
      sensorExternalId,
    });
  }

  uploadBarem(file: File, sensorKey = '') {
    const body = new FormData();
    body.set('file', file);
    if (sensorKey) {
      body.set('sensorVendor', 'igas');
      body.set('externalSensorKey', sensorKey);
    }
    return this.post<BaremCurve & { fileDocumentId: number; size: number }>(
      stations + '/barem/upload',
      body,
    );
  }

  previewBarem(fileAttachmentId: number, sensorKey = '') {
    const sensor = sensorKey ? { vendor: 'igas', externalSensorKey: sensorKey } : undefined;
    return this.post<BaremCurve>(stations + '/barem/preview', { fileAttachmentId, sensor });
  }

  uploadImage(file: File) {
    const body = new FormData();
    body.set('file', file);
    return this.post<{ fileDocumentId: number; imageUrl: string }>(stations + '/images', body);
  }

  document(id: number) {
    return this.http.get(stations + '/documents/' + id, { ...this.options, responseType: 'blob' });
  }

  template() {
    return this.http.get(stations + '/barem/template', { ...this.options, responseType: 'blob' });
  }

  export(tab: FuelTab, filters: FuelFilters) {
    return this.http.post((tab === 'official' ? stations : requests) + '/exports', filters, {
      ...this.options,
      responseType: 'blob',
    });
  }

  private get<T>(
    path: string,
    query: Record<string, string | number | undefined> = {},
  ): Observable<T> {
    let params = new HttpParams();
    for (const [key, value] of Object.entries(query)) {
      if (value !== undefined && value !== '') params = params.set(key, value);
    }
    return this.http
      .get<Envelope<T>>(path, { ...this.options, params })
      .pipe(map((result) => result.data));
  }

  private post<T>(path: string, body: unknown): Observable<T> {
    return this.http.post<Envelope<T>>(path, body, this.options).pipe(map((result) => result.data));
  }

  private get options() {
    return { headers: { 'X-Fuel-Actor': this.actor } };
  }
}

export function downloadFuelFile(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 0);
}
