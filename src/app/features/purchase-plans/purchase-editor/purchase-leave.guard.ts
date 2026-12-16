import { CanDeactivateFn } from '@angular/router';

/** Màn có thay đổi chưa lưu trả `false` hoặc một Promise chờ người dùng xác nhận. */
export interface LeaveAware {
  canLeave(): boolean | Promise<boolean>;
}

export const leaveEditor: CanDeactivateFn<LeaveAware> = (component) => component.canLeave();
