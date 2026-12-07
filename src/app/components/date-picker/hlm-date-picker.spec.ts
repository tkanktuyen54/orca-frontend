import { ChangeDetectionStrategy, Component, signal, viewChild } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule, type NgModel } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { HlmDatePicker, HlmDatePickerImports, parseDisplayDate } from './index';

globalThis.ResizeObserver ??= class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
} as unknown as typeof ResizeObserver;

@Component({
  imports: [HlmDatePickerImports, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <label for="end-date">Ngày kết thúc</label>
    <hlm-date-picker
      #model="ngModel"
      inputId="end-date"
      aria-describedby="end-date-error"
      [min]="min()"
      [max]="max()"
      [ngModel]="value()"
      (ngModelChange)="value.set($event)"
    />
    <p id="end-date-error"></p>
    <button type="button">Sau</button>
  `,
})
class DatePickerHost {
  readonly model = viewChild.required<NgModel>('model');
  readonly picker = viewChild.required(HlmDatePicker);
  readonly value = signal<string | null>(null);
  readonly min = signal<string | null>('2025-08-11');
  readonly max = signal<string | null>('2025-08-20');
}

@Component({
  imports: [HlmDatePickerImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog>
      <hlm-date-picker aria-label="Ngày thanh toán" [(date)]="value" />
    </dialog>
  `,
})
class DialogHost {
  value: string | null = '2025-08-20';
}

describe('HlmDatePicker', () => {
  let fixture: ComponentFixture<DatePickerHost>;
  let input: HTMLInputElement;
  let button: HTMLButtonElement;

  async function settle(): Promise<void> {
    for (let i = 0; i < 3; i++) {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(DatePickerHost);
    await settle();
    input = fixture.nativeElement.querySelector('input');
    button = fixture.nativeElement.querySelector('[data-slot="date-input-calendar"]');
  }

  async function type(text: string, commit: 'enter' | 'blur' = 'blur'): Promise<void> {
    input.focus();
    input.value = text;
    input.dispatchEvent(new Event('input', { bubbles: true }));
    if (commit === 'enter') {
      input.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }));
    } else {
      input.dispatchEvent(new FocusEvent('blur'));
      input.blur();
    }
    await settle();
  }

  async function key(target: Element, name: string): Promise<void> {
    target.dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }),
    );
    await settle();
  }

  function panel(): HTMLElement | null {
    const id = button.getAttribute('aria-controls');
    return id ? document.getElementById(id) : null;
  }

  afterEach(() => TestBed.resetTestingModule());

  it('is a labelled text box with a separate calendar button', async () => {
    await render();
    const label: HTMLLabelElement = fixture.nativeElement.querySelector('label');
    expect(label.htmlFor).toBe(input.id);
    expect(input.type).toBe('text');
    expect(input.placeholder).toBe('dd/mm/yyyy');
    expect(input.getAttribute('aria-describedby')).toBe('end-date-error');
    expect(
      fixture.nativeElement.querySelector('hlm-date-picker').hasAttribute('aria-describedby'),
    ).toBe(false);
    expect(button.getAttribute('aria-label')).toBe('Mở lịch');
    expect(button.getAttribute('aria-haspopup')).toBe('dialog');
    expect(button.getAttribute('aria-expanded')).toBe('false');
  });

  it('commits a typed dd/MM/yyyy date with Enter and shows the model value', async () => {
    await render();
    await type('15/08/2025', 'enter');
    expect(fixture.componentInstance.value()).toBe('2025-08-15');
    expect(input.value).toBe('15/08/2025');
    expect(input.hasAttribute('aria-invalid')).toBe(false);

    fixture.componentInstance.value.set('2025-08-12');
    await settle();
    expect(input.value).toBe('12/08/2025');

    fixture.componentInstance.value.set(null);
    await settle();
    expect(input.value).toBe('');
  });

  it('keeps an invalid date out of the model and marks the field invalid', async () => {
    await render();
    await type('15/08/2025');
    await type('31/02/2025');
    expect(fixture.componentInstance.value()).toBeNull();
    expect(input.value).toBe('31/02/2025');
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(fixture.componentInstance.model().errors).toEqual({ dateFormat: true });
    expect(fixture.componentInstance.picker().inputText()).toBe('31/02/2025');

    await type('abc');
    expect(fixture.componentInstance.model().errors).toEqual({ dateFormat: true });

    fixture.componentInstance.model().control.setValue(null);
    await settle();
    expect(input.value).toBe('');
    expect(fixture.componentInstance.model().errors).toBeNull();

    await type('abc');

    await type('');
    expect(input.hasAttribute('aria-invalid')).toBe(false);
    expect(fixture.componentInstance.model().errors).toBeNull();
  });

  it('accepts min and max themselves and rejects the day outside them', async () => {
    await render();
    await type('11/08/2025');
    expect(fixture.componentInstance.value()).toBe('2025-08-11');
    await type('20/08/2025');
    expect(fixture.componentInstance.value()).toBe('2025-08-20');

    await type('21/08/2025');
    expect(fixture.componentInstance.value()).toBeNull();
    expect(input.getAttribute('aria-invalid')).toBe('true');
    expect(fixture.componentInstance.model().errors).toEqual({ dateMax: { max: '2025-08-20' } });

    await type('10/08/2025');
    expect(fixture.componentInstance.value()).toBeNull();
    expect(fixture.componentInstance.model().errors).toEqual({ dateMin: { min: '2025-08-11' } });
  });

  it('opens the calendar from the button, moves by keyboard and returns focus on pick', async () => {
    await render();
    fixture.componentInstance.value.set('2025-08-15');
    await settle();
    button.focus();
    button.click();
    await settle();
    expect(button.getAttribute('aria-expanded')).toBe('true');
    const grid = panel()!.querySelector('[role="grid"]')!;
    expect(
      document.getElementById(grid.getAttribute('aria-labelledby')!)?.textContent?.trim(),
    ).toBe('Tháng 08/2025');
    expect(document.activeElement?.textContent?.trim()).toBe('15');
    expect(document.activeElement?.getAttribute('aria-selected')).toBe('true');

    await key(document.activeElement!, 'ArrowRight');
    expect(document.activeElement?.textContent?.trim()).toBe('16');
    (document.activeElement as HTMLButtonElement).click();
    await settle();
    expect(fixture.componentInstance.value()).toBe('2025-08-16');
    expect(input.value).toBe('16/08/2025');
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(button);
  });

  it('disables days outside min and max and focuses max when the value is empty', async () => {
    await render();
    button.click();
    await settle();
    expect(document.activeElement?.textContent?.trim()).toBe('20');
    const day = (label: string) =>
      [...panel()!.querySelectorAll<HTMLButtonElement>('[role="gridcell"]')].find(
        (cell) => cell.textContent?.trim() === label && !cell.hasAttribute('data-outside'),
      )!;
    expect(day('21').getAttribute('aria-disabled')).toBe('true');
    expect(day('10').getAttribute('aria-disabled')).toBe('true');
    expect(day('11').hasAttribute('aria-disabled')).toBe(false);

    await key(document.activeElement!, 'ArrowRight');
    expect(document.activeElement?.textContent?.trim()).toBe('20');
  });

  it('closes on Escape without changing the value', async () => {
    await render();
    fixture.componentInstance.value.set('2025-08-15');
    await settle();
    button.focus();
    button.click();
    await settle();
    await key(document.activeElement!, 'ArrowLeft');
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true, cancelable: true }),
    );
    await settle();
    expect(button.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.componentInstance.value()).toBe('2025-08-15');
    expect(document.activeElement).toBe(button);
  });

  it('opens with Alt+ArrowDown from the text box', async () => {
    await render();
    input.focus();
    input.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'ArrowDown', altKey: true, bubbles: true }),
    );
    await settle();
    expect(button.getAttribute('aria-expanded')).toBe('true');
  });

  it('renders the calendar inside an enclosing dialog', async () => {
    const prototype = HTMLElement.prototype as unknown as Record<string, unknown>;
    const added = !('showPopover' in prototype);
    if (added) {
      prototype['showPopover'] = function (): void {};
      prototype['hidePopover'] = function (): void {};
    }
    try {
      const dialogFixture = TestBed.createComponent(DialogHost);
      dialogFixture.detectChanges();
      await dialogFixture.whenStable();
      const dialog: HTMLDialogElement = dialogFixture.nativeElement.querySelector('dialog');
      expect(dialog.querySelector('input')?.getAttribute('aria-label')).toBe('Ngày thanh toán');
      expect(dialog.querySelector('input')?.value).toBe('20/08/2025');
      const calendarButton = dialog.querySelector<HTMLButtonElement>(
        '[data-slot="date-input-calendar"]',
      )!;
      calendarButton.click();
      dialogFixture.detectChanges();
      const content = document.getElementById(calendarButton.getAttribute('aria-controls')!)!;
      expect(content.closest('dialog')).toBe(dialog);
      expect(content.closest('[popover]')?.parentElement).toBe(dialog);
    } finally {
      if (added) {
        delete prototype['showPopover'];
        delete prototype['hidePopover'];
      }
    }
  });

  it('parses only real calendar dates', () => {
    expect(parseDisplayDate('1/2/2025')).toBe('2025-02-01');
    expect(parseDisplayDate('29/02/2024')).toBe('2024-02-29');
    expect(parseDisplayDate('29/02/2025')).toBeNull();
    expect(parseDisplayDate('2025-02-01')).toBeNull();
    expect(parseDisplayDate('00/01/2025')).toBeNull();
  });
});
