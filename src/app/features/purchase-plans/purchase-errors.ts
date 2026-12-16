import { HttpErrorResponse } from '@angular/common/http';

export const PURCHASE_UNEXPECTED_MESSAGE = 'Đã xảy ra lỗi. Vui lòng thử lại.';
export const PURCHASE_OFFLINE_MESSAGE = 'Không kết nối được máy chủ. Vui lòng thử lại.';

interface Envelope {
  errorCode?: string;
  message?: string;
  fieldErrors?: Record<string, { code?: string; message?: string }[]>;
}

/** Lỗi đã đọc: `fields` theo đường dẫn BE, ví dụ `lines[0].supplierId`. */
export interface PurchaseProblem {
  status: number;
  code: string | null;
  message: string;
  fields: Record<string, string[]>;
}

async function envelopeOf(error: unknown): Promise<Envelope | null> {
  if (!(error instanceof HttpErrorResponse)) return null;
  let body: unknown = error.error;
  if (body instanceof Blob) body = await body.text();
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as Envelope;
    } catch {
      return null;
    }
  }
  return body && typeof body === 'object' ? (body as Envelope) : null;
}

function problemOf(error: unknown, envelope: Envelope | null): PurchaseProblem {
  const status = error instanceof HttpErrorResponse ? error.status : -1;
  if (status === 0) return { status, code: null, message: PURCHASE_OFFLINE_MESSAGE, fields: {} };
  const fields: Record<string, string[]> = {};
  for (const [path, issues] of Object.entries(envelope?.fieldErrors ?? {})) {
    fields[path] = issues.map(
      (issue) => issue.message || envelope?.message || PURCHASE_UNEXPECTED_MESSAGE,
    );
  }
  const fieldMessages = [...new Set(Object.values(fields).flat())];
  const message =
    envelope?.errorCode === 'Validation.Failed' && fieldMessages.length
      ? fieldMessages.join('\n')
      : envelope?.message || fieldMessages[0] || PURCHASE_UNEXPECTED_MESSAGE;
  return { status, code: envelope?.errorCode ?? null, message, fields };
}

/** Đọc lỗi API (kể cả envelope trong Blob của export). */
export async function purchaseProblem(error: unknown): Promise<PurchaseProblem> {
  return problemOf(error, await envelopeOf(error));
}

/** Bản đồng bộ cho response JSON (form). */
export function purchaseProblemSync(error: unknown): PurchaseProblem {
  const body = error instanceof HttpErrorResponse ? error.error : null;
  return problemOf(
    error,
    body && typeof body === 'object' && !(body instanceof Blob) ? (body as Envelope) : null,
  );
}
