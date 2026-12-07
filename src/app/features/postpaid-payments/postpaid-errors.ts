import { HttpErrorResponse } from '@angular/common/http';

export type PostpaidField = 'endDate' | 'documentIds' | 'type' | 'amount' | 'paidAt' | 'file';
export type PostpaidFieldErrors = Partial<Record<PostpaidField, string[]>>;
export type PostpaidErrorMetadata = Record<string, string | number | string[] | null>;

export interface PostpaidIssue {
  code?: string;
  message?: string;
  metadata?: PostpaidErrorMetadata;
}

export interface PostpaidErrorEnvelope {
  isSuccess?: false;
  statusCode?: number;
  errorCode?: string;
  errorType?: 'Validation' | 'Forbidden' | 'NotFound' | 'Conflict' | 'Unexpected';
  message?: string;
  fieldErrors?: Record<string, PostpaidIssue[]>;
}

/** Lỗi đã đọc theo thứ tự của HĐ: `fieldErrors[*].code` + `metadata`, rồi `errorCode`, cuối cùng `message`. */
export interface PostpaidProblem {
  status: number;
  code: string | null;
  message: string;
  fields: PostpaidFieldErrors;
  /** `metadata` của issue đầu tiên theo field BE, ví dụ `amount.remainingAmount`. */
  metadata: Partial<Record<string, PostpaidErrorMetadata>>;
}

export const POSTPAID_OFFLINE_MESSAGE = 'Không thể kết nối máy chủ. Vui lòng thử lại.';
export const POSTPAID_UNEXPECTED_MESSAGE = 'Đã xảy ra lỗi. Vui lòng thử lại.';

const messages: Record<string, string> = {
  'Postpaid.FlowNotSupported': 'Luồng Cấp dầu mua ngoài chưa được hỗ trợ.',
  'Postpaid.FlowInvalid': 'Luồng thanh toán không hợp lệ.',
  'Postpaid.YearInvalid': 'Năm không hợp lệ.',
  'Postpaid.MonthInvalid': 'Tháng không hợp lệ.',
  'Postpaid.EndDateRequired': 'Vui lòng chọn ngày kết thúc.',
  'Postpaid.EndDateBeforeStartDate': 'Ngày kết thúc không được trước ngày bắt đầu.',
  'Postpaid.EndDateAfterToday': 'Ngày kết thúc không được sau ngày hiện tại.',
  'Postpaid.NoPurchaseOrders': 'Không có đơn mua hàng nào trong kỳ chốt.',
  'Postpaid.TooManyDocuments': 'Mỗi kỳ chốt tối đa 20 bảng kê.',
  'Postpaid.PaymentTypeRequired': 'Vui lòng chọn loại thanh toán.',
  'Postpaid.AmountRequired': 'Vui lòng nhập số tiền.',
  'Postpaid.AmountNotPositive': 'Số tiền thanh toán phải lớn hơn 0.',
  'Postpaid.AmountInvalid': 'Số tiền thanh toán không hợp lệ.',
  'Postpaid.AmountExceedsRemaining': 'Số tiền không được vượt quá số tiền còn phải trả.',
  'Postpaid.PaidAtRequired': 'Vui lòng chọn thời gian thanh toán.',
  'Postpaid.PaidAtInFuture': 'Thời gian thanh toán không được sau thời điểm hiện tại.',
  'Postpaid.FileRequired': 'Vui lòng chọn file tải lên.',
  'Postpaid.FileTypeNotAllowed': 'File upload lên không đúng định dạng.',
  'Postpaid.FileTooLarge': 'Dung lượng các file tải lên không quá 10MB.',
  'Postpaid.DocumentExpired': 'File tải lên đã hết hạn. Vui lòng tải lại.',
  'AuthZ.PermissionMissing': 'Bạn không có quyền thực hiện thao tác này.',
  'Postpaid.ModuleDisabled': 'Chức năng thanh toán trả sau đang tắt.',
  'Postpaid.SupplierNotFound': 'Không tìm thấy nhà cung cấp.',
  'Postpaid.PeriodNotFound': 'Không tìm thấy kỳ chốt công nợ.',
  'Postpaid.PaymentNotFound': 'Không tìm thấy lần thanh toán.',
  'Postpaid.DocumentNotFound': 'Không tìm thấy file.',
  'Postpaid.VersionConflict': 'Dữ liệu đã được người khác cập nhật. Vui lòng tải lại.',
  'Postpaid.NothingToClose': 'Không có đơn mua hàng nào chưa chốt công nợ.',
  'Postpaid.PeriodNotEditable':
    'Chỉ được chỉnh sửa kỳ chốt liền trước kỳ chưa chốt và chưa có lần thanh toán nào.',
  'Postpaid.PeriodNotPayable': 'Kỳ chốt công nợ đã tất toán, không thể ghi nhận thêm thanh toán.',
  'Postpaid.PaymentNotEditable': 'Chỉ được chỉnh sửa lần thanh toán mới nhất.',
  'Postpaid.DocumentAlreadyAttached': 'File đã được gắn với kỳ chốt khác.',
  'Validation.Failed': 'Dữ liệu không hợp lệ.',
  'Postpaid.Unexpected': POSTPAID_UNEXPECTED_MESSAGE,
};

const fields: readonly PostpaidField[] = [
  'endDate',
  'documentIds',
  'type',
  'amount',
  'paidAt',
  'file',
];

export function postpaidMessage(
  code?: string | null,
  fallback?: string | null,
  metadata?: PostpaidErrorMetadata,
): string {
  const message = (code && messages[code]) || fallback || POSTPAID_UNEXPECTED_MESSAGE;
  return message.replace(/\{(\w+)\}/g, (_, key: string) => String(metadata?.[key] ?? '—'));
}

function fieldOf(path: string): PostpaidField | undefined {
  const leaf = path.match(/[A-Za-z]+/g)?.find((part) => fields.includes(part as PostpaidField));
  return leaf as PostpaidField | undefined;
}

function envelopeOf(error: unknown): PostpaidErrorEnvelope | null {
  if (!(error instanceof HttpErrorResponse)) return null;
  const body: unknown = error.error;
  if (typeof body === 'string') {
    try {
      return JSON.parse(body) as PostpaidErrorEnvelope;
    } catch {
      return null;
    }
  }
  return body && typeof body === 'object' && !(body instanceof Blob)
    ? (body as PostpaidErrorEnvelope)
    : null;
}

function problemOf(error: unknown, envelope: PostpaidErrorEnvelope | null): PostpaidProblem {
  const status = error instanceof HttpErrorResponse ? error.status : -1;
  const problem: PostpaidProblem = {
    status,
    code: envelope?.errorCode ?? null,
    message: '',
    fields: {},
    metadata: {},
  };
  if (status === 0) return { ...problem, message: POSTPAID_OFFLINE_MESSAGE };

  const unmapped: string[] = [];
  for (const [path, issues] of Object.entries(envelope?.fieldErrors ?? {})) {
    const field = fieldOf(path);
    for (const issue of issues) {
      problem.metadata[path] ??= issue.metadata;
      const message = postpaidMessage(
        issue.code ?? envelope?.errorCode,
        issue.message || envelope?.message,
        issue.metadata,
      );
      const list = field ? (problem.fields[field] ??= []) : unmapped;
      if (!list.includes(message)) list.push(message);
    }
  }
  const fieldMessages = [...new Set([...Object.values(problem.fields).flat(), ...unmapped])];
  problem.message = fieldMessages.length
    ? fieldMessages.join('\n')
    : postpaidMessage(envelope?.errorCode, envelope?.message);
  return problem;
}

/** Đọc lỗi kể cả envelope nằm trong Blob (tải tệp, xuất báo cáo). */
export async function readPostpaidError(error: unknown): Promise<PostpaidProblem> {
  let envelope = envelopeOf(error);
  if (error instanceof HttpErrorResponse && error.error instanceof Blob) {
    try {
      envelope = JSON.parse(await error.error.text()) as PostpaidErrorEnvelope;
    } catch {
      envelope = null;
    }
  }
  return problemOf(error, envelope);
}

/** Message hiển thị (toast, banner, thông báo section). */
export async function postpaidError(error: unknown): Promise<string> {
  return (await readPostpaidError(error)).message;
}

/** Lỗi inline theo field cho modal Chốt và Thanh toán (response JSON). */
export function postpaidFieldErrors(error: unknown): PostpaidFieldErrors {
  return problemOf(error, envelopeOf(error)).fields;
}
