import { Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { HlmNativeDialog } from '../../components/dialog/hlm-native-dialog';
import { PostpaidConfirmDialogComponent } from './postpaid-confirm-dialog.component';

/** Modal cha giống modal Chốt/Thanh toán: Hủy, ✕ và Esc gọi `requestCancel()` mở hộp xác nhận lồng bên trong. */
@Component({
  imports: [HlmNativeDialog, PostpaidConfirmDialogComponent],
  template: `
    <button id="opener" type="button" (click)="open.set(true)">Chốt công nợ</button>
    @if (open()) {
      <dialog
        hlmNativeDialog
        id="parent"
        aria-label="Chốt công nợ mới"
        (dismissed)="requestCancel()"
      >
        <input id="field" aria-label="Ngày kết thúc" />
        <button id="cancel" type="button" (click)="requestCancel()">Hủy</button>
        @if (confirming()) {
          <app-postpaid-confirm-dialog
            (confirmed)="confirmCancel()"
            (cancelled)="continueEditing()"
          />
        }
      </dialog>
    }
  `,
})
class NestedHost {
  readonly open = signal(false);
  readonly confirming = signal(false);
  parentDismissals = 0;
  confirmed = 0;
  cancelled = 0;

  requestCancel(): void {
    this.parentDismissals++;
    this.confirming.set(true);
  }
  continueEditing(): void {
    this.cancelled++;
    this.confirming.set(false);
  }
  confirmCancel(): void {
    this.confirmed++;
    this.confirming.set(false);
    this.open.set(false);
  }
}

// jsdom chưa có HTMLDialogElement.showModal(); mô phỏng bước focus của trình duyệt (ưu tiên `autofocus`).
const prototype = HTMLDialogElement.prototype as unknown as Record<string, unknown>;
const original = { showModal: prototype['showModal'], close: prototype['close'] };

describe('PostpaidConfirmDialogComponent', () => {
  let fixture: ComponentFixture<NestedHost>;
  let host: NestedHost;
  let page: HTMLElement;

  beforeAll(() => {
    prototype['showModal'] = function (this: HTMLDialogElement) {
      this.setAttribute('open', '');
      const target =
        this.querySelector<HTMLElement>('[autofocus]') ??
        this.querySelector<HTMLElement>('button, input');
      target?.focus();
    };
    prototype['close'] = function (this: HTMLDialogElement) {
      this.removeAttribute('open');
    };
  });

  afterAll(() => {
    prototype['showModal'] = original.showModal;
    prototype['close'] = original.close;
  });

  beforeEach(async () => {
    fixture = TestBed.createComponent(NestedHost);
    host = fixture.componentInstance;
    page = fixture.nativeElement as HTMLElement;
    await render();
  });

  async function render(): Promise<void> {
    fixture.detectChanges();
    await fixture.whenStable();
    await Promise.resolve();
  }

  const query = <T extends HTMLElement>(selector: string) => page.querySelector<T>(selector);
  const confirmDialog = () => query<HTMLDialogElement>('dialog[role="alertdialog"]');
  const button = (name: string) =>
    [...page.querySelectorAll('button')].find((item) => item.textContent?.trim() === name);

  async function openParent(): Promise<void> {
    query<HTMLButtonElement>('#opener')!.focus();
    query<HTMLButtonElement>('#opener')!.click();
    await render();
  }

  async function openConfirmFrom(element: HTMLElement): Promise<void> {
    element.focus();
    if (element instanceof HTMLButtonElement) element.click();
    else query('#parent')!.dispatchEvent(new Event('cancel', { cancelable: true }));
    await render();
  }

  it('renders an accessible SC-03 alert dialog with the D23 labels', async () => {
    await openParent();
    await openConfirmFrom(query('#cancel')!);

    const dialog = confirmDialog()!;
    expect(dialog.hasAttribute('open')).toBe(true);
    expect(dialog.getAttribute('data-slot')).toBe('alert-dialog-content');
    const title = document.getElementById(dialog.getAttribute('aria-labelledby')!);
    const message = document.getElementById(dialog.getAttribute('aria-describedby')!);
    expect(title?.tagName).toBe('H2');
    expect(title?.textContent?.trim()).toBe('Huỷ bản ghi?');
    expect(message?.textContent?.trim()).toBe(
      'Bạn có dữ liệu chưa được lưu. Nếu rời khỏi trang, toàn bộ thông tin sẽ bị mất.',
    );
    expect(button('Tiếp tục nhập')).toBeDefined();
    expect(button('Xác nhận huỷ')).toBeDefined();
    expect(query('#parent')!.contains(dialog)).toBe(true);
  });

  it('focuses "Tiếp tục nhập" first and returns focus to Hủy when continuing', async () => {
    await openParent();
    await openConfirmFrom(query('#cancel')!);
    const keep = button('Tiếp tục nhập')!;
    expect(keep.hasAttribute('autofocus')).toBe(true);
    expect(document.activeElement).toBe(keep);

    keep.click();
    await render();

    expect(host.cancelled).toBe(1);
    expect(host.confirmed).toBe(0);
    expect(confirmDialog()).toBeNull();
    expect(query('#parent')!.hasAttribute('open')).toBe(true);
    expect(document.activeElement).toBe(query('#cancel'));
  });

  it('treats Esc on the confirmation as "Tiếp tục nhập" without reaching the parent modal', async () => {
    await openParent();
    await openConfirmFrom(query('#field')!);
    expect(host.parentDismissals).toBe(1);
    expect(document.activeElement).toBe(button('Tiếp tục nhập'));

    const escape = new Event('cancel', { cancelable: true });
    confirmDialog()!.dispatchEvent(escape);
    await render();

    expect(escape.defaultPrevented).toBe(true);
    expect(host.cancelled).toBe(1);
    expect(host.parentDismissals).toBe(1);
    expect(confirmDialog()).toBeNull();
    expect(query('#parent')!.hasAttribute('open')).toBe(true);
    expect(document.activeElement).toBe(query('#field'));
  });

  it('closes both dialogs on "Xác nhận huỷ" and returns focus to the button that opened the modal', async () => {
    await openParent();
    await openConfirmFrom(query('#cancel')!);

    button('Xác nhận huỷ')!.click();
    await render();

    expect(host.confirmed).toBe(1);
    expect(host.cancelled).toBe(0);
    expect(query('dialog')).toBeNull();
    expect(document.activeElement).toBe(query('#opener'));
  });
});
