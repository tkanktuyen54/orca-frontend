import { HttpErrorResponse } from '@angular/common/http';

interface FuelIssue {
  code?: string;
  message?: string;
  metadata?: Record<string, string | number>;
}

interface ErrorEnvelope {
  errorCode?: string;
  message?: string;
  fieldErrors?: Record<string, FuelIssue[]>;
}

const messages: Record<string, string> = {
  BaremHeaderNotFound:
    "Không tìm thấy header hợp lệ trong sheet. Header phải có cột 'Chiều cao H (cm)' và 'Dung tích (lít)'.",
  BaremDataRowsInsufficient:
    'File barem cần có tối thiểu {minimumRowCount} dòng dữ liệu để thực hiện quy đổi.',
  BaremVolumeNotNumeric: 'Giá trị dung tích tại hàng {rowNumber} không hợp lệ, phải là số.',
  BaremValueNegative: 'Giá trị tại hàng {rowNumber} không hợp lệ: {value}, không được âm.',
  BaremHeightNotIncreasing: 'Giá trị không liên tục giữa {previousHeightCm} và {heightCm}.',
  BaremHeightNotNumeric: 'Giá trị chiều cao tại hàng {rowNumber} không hợp lệ, phải là số.',
  BaremVolumeDecreasing:
    'Dung tích tại hàng {rowNumber} ({volumeLiters}) nhỏ hơn hàng trước ({previousVolumeLiters}).',
  BaremDataRowsExceeded: 'File barem vượt quá {maximumRowCount} dòng dữ liệu.',
  BaremParseFailed: 'Không đọc được file barem. Vui lòng kiểm tra lại file .xlsx.',
  PointsRequired: 'File barem phải có ít nhất 2 điểm quy đổi.',
  DuplicatePointHeight: 'File barem có giá trị chiều cao bị trùng lặp.',
  PointVolumeDecreasing: 'Dung tích trong file barem không được giảm khi chiều cao tăng.',
  PointHeightInvalid: 'Giá trị chiều cao trong file barem không hợp lệ.',
  PointVolumeInvalid: 'Giá trị dung tích trong file barem không hợp lệ.',
  BaremUploadFileRequired: 'Vui lòng upload file barem dầu.',
  BaremUploadFileTypeUnsupported: 'Chỉ chấp nhận file barem định dạng .xlsx.',
  BaremUploadFileTooLarge: 'File barem vượt quá dung lượng cho phép (10 MB).',
  SensorExternalIdRequired: 'Vui lòng chọn sensor Igas.',
  VendorInvalid: 'Hãng sensor không hợp lệ.',
  'IgasSensor.NotFound':
    'Không tìm thấy sensor Igas với mã đã chọn. Liên hệ Igas để kiểm tra lại sensor hoặc API.',
  SensorNotOnline: 'Mất kết nối. Liên hệ Igas để kiểm tra lại sensor hoặc API.',
  SensorReadingRequired: 'Sensor chưa gửi số đo nào. Vui lòng chờ thiết bị báo số rồi thử lại.',
  HeightBelowRange: 'Mực dầu đo được thấp hơn dải hiệu chuẩn của barem.',
  HeightAboveRange: 'Mực dầu đo được vượt dải hiệu chuẩn của barem.',
  FileDocumentIdInvalid: 'File barem không hợp lệ. Vui lòng tải lên lại.',
  'Document.NotFound': 'Không tìm thấy file barem. Vui lòng tải lên lại.',
  AccessDenied: 'Bạn không có quyền xem file barem này.',
  TemporaryFileExpired: 'File barem đã hết hạn lưu tạm. Vui lòng tải lên lại.',
  sensorReachable: 'Kết nối thành công.',
  sensorNotReachable: 'Mất kết nối. Liên hệ Igas để kiểm tra lại sensor hoặc API.',
  sensorReadingMissing: 'Sensor đã kết nối nhưng chưa gửi số đo nào.',
  volumeSensorUnlinked: 'Sensor chưa gắn vào bể nào nên chưa quy đổi được lượng dầu.',
  volumeBaremMissing: 'Bể gắn sensor này chưa có barem hiệu lực nên chưa quy đổi được lượng dầu.',
  volumeHeightBelowRange: 'Mực dầu đo được thấp hơn dải hiệu chuẩn của barem.',
  volumeHeightAboveRange: 'Mực dầu đo được vượt dải hiệu chuẩn của barem.',
  volumeBaremPointsInsufficient: 'Barem của bể không đủ điểm quy đổi.',
  'Validation.Failed': 'Dữ liệu không hợp lệ. Vui lòng kiểm tra lại các trường được đánh dấu.',
  PermissionMissing: 'Bạn không có quyền thực hiện thao tác này.',
  VersionConflict: 'Yêu cầu đã thay đổi. Vui lòng tải lại trước khi tiếp tục.',
  InvalidTransition: 'Yêu cầu không còn ở trạng thái cho phép thao tác này.',
  SensorAlreadyLinked: 'Sensor đã được liên kết với cây dầu khác.',
  'Tenant.Required': 'Thiếu thông tin chi nhánh. Vui lòng đăng nhập lại.',
  'Server.Failure': 'Có lỗi xảy ra. Vui lòng thử lại hoặc liên hệ quản trị viên.',
};

export function fuelMessage(
  code?: string | null,
  fallback?: string | null,
  metadata?: FuelIssue['metadata'],
): string {
  const translated = code && (messages[code] ?? messages[code.split('.').at(-1)!]);
  const message = translated || fallback || 'Không thể hoàn thành thao tác. Vui lòng thử lại.';
  return message.replace(/\{(\w+)\}/g, (_, key: string) => String(metadata?.[key] ?? '—'));
}

export async function fuelError(error: unknown): Promise<string> {
  if (!(error instanceof HttpErrorResponse)) return fuelMessage();
  if (error.status === 0) return 'Không thể kết nối máy chủ. Vui lòng thử lại.';
  let envelope: ErrorEnvelope | null = error.error;
  if (error.error instanceof Blob) {
    try {
      envelope = JSON.parse(await error.error.text()) as ErrorEnvelope;
    } catch {
      envelope = null;
    }
  }
  const issues = Object.values(envelope?.fieldErrors ?? {}).flat();
  if (issues.length) {
    return [
      ...new Set(
        issues.map((issue) =>
          fuelMessage(
            issue.code ?? envelope?.errorCode,
            issue.message || envelope?.message,
            issue.metadata,
          ),
        ),
      ),
    ].join('\n');
  }
  return fuelMessage(envelope?.errorCode, envelope?.message);
}
