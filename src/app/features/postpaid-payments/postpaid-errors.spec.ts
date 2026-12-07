import { HttpErrorResponse } from '@angular/common/http';
import { describe, expect, it } from 'vitest';
import {
  postpaidError,
  postpaidFieldErrors,
  postpaidMessage,
  readPostpaidError,
} from './postpaid-errors';

function httpError(status: number, error: unknown): HttpErrorResponse {
  return new HttpErrorResponse({ status, error });
}

describe('postpaid errors', () => {
  it('maps field errors by field code and keeps metadata', async () => {
    const error = httpError(400, {
      isSuccess: false,
      statusCode: 400,
      errorCode: 'Postpaid.AmountExceedsRemaining',
      errorType: 'Validation',
      message: 'Server text',
      fieldErrors: {
        amount: [
          {
            code: 'Postpaid.AmountExceedsRemaining',
            message: 'Server text',
            metadata: { remainingAmount: 25000000 },
          },
        ],
      },
    });

    expect(postpaidFieldErrors(error)).toEqual({
      amount: ['Số tiền không được vượt quá số tiền còn phải trả.'],
    });
    const problem = await readPostpaidError(error);
    expect(problem.status).toBe(400);
    expect(problem.code).toBe('Postpaid.AmountExceedsRemaining');
    expect(problem.metadata['amount']).toEqual({ remainingAmount: 25000000 });
    expect(problem.message).toBe('Số tiền không được vượt quá số tiền còn phải trả.');
  });

  it('groups several field errors of Validation.Failed and maps nested paths', () => {
    const error = httpError(400, {
      errorCode: 'Validation.Failed',
      message: 'Dữ liệu không hợp lệ.',
      fieldErrors: {
        endDate: [{ code: 'Postpaid.EndDateAfterToday', message: 'x' }],
        'documentIds[1]': [{ code: 'Postpaid.DocumentNotFound', metadata: { documentId: 9 } }],
        paidAt: [{ code: 'Validation.Failed', message: 'paidAt phải có offset' }],
      },
    });
    expect(postpaidFieldErrors(error)).toEqual({
      endDate: ['Ngày kết thúc không được sau ngày hiện tại.'],
      documentIds: ['Không tìm thấy file.'],
      paidAt: ['Dữ liệu không hợp lệ.'],
    });
  });

  it('handles Validation.Failed with empty fieldErrors and unmapped binding fields (D28)', async () => {
    const broken = httpError(400, {
      errorCode: 'Validation.Failed',
      message: 'Dữ liệu không hợp lệ.',
      fieldErrors: {},
    });
    expect(postpaidFieldErrors(broken)).toEqual({});
    expect(await postpaidError(broken)).toBe('Dữ liệu không hợp lệ.');

    const version = httpError(400, {
      errorCode: 'Validation.Failed',
      message: 'Dữ liệu không hợp lệ.',
      fieldErrors: { version: [{ code: 'Validation.Failed', message: 'Dữ liệu không hợp lệ.' }] },
    });
    expect(postpaidFieldErrors(version)).toEqual({});
    expect(await postpaidError(version)).toBe('Dữ liệu không hợp lệ.');
  });

  it('uses errorCode before message and the exact contract messages', async () => {
    const cases: [string, number, string][] = [
      ['Postpaid.VersionConflict', 409, 'Dữ liệu đã được người khác cập nhật. Vui lòng tải lại.'],
      ['Postpaid.NothingToClose', 409, 'Không có đơn mua hàng nào chưa chốt công nợ.'],
      [
        'Postpaid.PeriodNotEditable',
        409,
        'Chỉ được chỉnh sửa kỳ chốt liền trước kỳ chưa chốt và chưa có lần thanh toán nào.',
      ],
      [
        'Postpaid.PeriodNotPayable',
        409,
        'Kỳ chốt công nợ đã tất toán, không thể ghi nhận thêm thanh toán.',
      ],
      ['Postpaid.PaymentNotEditable', 409, 'Chỉ được chỉnh sửa lần thanh toán mới nhất.'],
      ['Postpaid.PaymentNotFound', 404, 'Không tìm thấy lần thanh toán.'],
      ['Postpaid.ModuleDisabled', 404, 'Chức năng thanh toán trả sau đang tắt.'],
      ['AuthZ.PermissionMissing', 403, 'Bạn không có quyền thực hiện thao tác này.'],
      ['Postpaid.FileTooLarge', 413, 'Dung lượng các file tải lên không quá 10MB.'],
      ['Postpaid.DocumentExpired', 422, 'File tải lên đã hết hạn. Vui lòng tải lại.'],
      ['Postpaid.Unexpected', 500, 'Đã xảy ra lỗi. Vui lòng thử lại.'],
    ];
    for (const [code, status, message] of cases) {
      const problem = await readPostpaidError(
        httpError(status, { errorCode: code, message: 'other text' }),
      );
      expect(problem.message).toBe(message);
      expect(problem.code).toBe(code);
      expect(problem.status).toBe(status);
    }
  });

  it('falls back to the server message, then to the SC-01 toast text', async () => {
    expect(await postpaidError(httpError(400, { errorCode: 'Postpaid.New', message: 'Mới' }))).toBe(
      'Mới',
    );
    expect(await postpaidError(httpError(502, 'Bad gateway'))).toBe(
      'Đã xảy ra lỗi. Vui lòng thử lại.',
    );
    expect(await postpaidError(new Error('boom'))).toBe('Đã xảy ra lỗi. Vui lòng thử lại.');
  });

  it('reports a lost connection', async () => {
    expect(await postpaidError(httpError(0, new ProgressEvent('error')))).toBe(
      'Không thể kết nối máy chủ. Vui lòng thử lại.',
    );
  });

  it('reads the error envelope inside a Blob from file downloads', async () => {
    const blob = new Blob(
      [JSON.stringify({ errorCode: 'Postpaid.DocumentNotFound', message: 'x' })],
      { type: 'application/json' },
    );
    const problem = await readPostpaidError(httpError(404, blob));
    expect(problem.code).toBe('Postpaid.DocumentNotFound');
    expect(problem.message).toBe('Không tìm thấy file.');
  });

  it('fills {placeholder} from metadata', () => {
    expect(postpaidMessage('Unknown', 'Còn {remainingAmount}', { remainingAmount: 5 })).toBe(
      'Còn 5',
    );
  });
});
