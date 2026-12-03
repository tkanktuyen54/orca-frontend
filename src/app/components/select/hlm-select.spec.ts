import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { HlmSelectImports } from './index';

globalThis.ResizeObserver ??= class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
} as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= function (): void {};

const people = [
  { id: 1, name: 'Nguyễn Văn An' },
  { id: 2, name: 'Trần Thị Bình' },
];

@Component({
  imports: [HlmSelectImports, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <hlm-select
      [ngModel]="value()"
      (ngModelChange)="value.set($event)"
      [itemToString]="label"
      [disabled]="disabled()"
    >
      <hlm-select-trigger aria-label="Người đại diện">
        <hlm-select-value placeholder="Chọn người đại diện" />
      </hlm-select-trigger>
      <hlm-select-content *hlmSelectPortal>
        <hlm-select-item [value]="undefined">Chọn người đại diện</hlm-select-item>
        @for (person of people; track person.id) {
          <hlm-select-item [value]="person.id">{{ person.name }}</hlm-select-item>
        }
      </hlm-select-content>
    </hlm-select>
  `,
})
class SelectHost {
  readonly people = people;
  readonly value = signal<number | undefined>(undefined);
  readonly disabled = signal(false);
  readonly label = (id: number) => people.find((person) => person.id === id)?.name ?? '';
}

@Component({
  imports: [HlmSelectImports, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog>
      <hlm-select [(ngModel)]="value">
        <hlm-select-trigger aria-label="Trong dialog">
          <hlm-select-value placeholder="Chọn" />
        </hlm-select-trigger>
        <hlm-select-content *hlmSelectPortal>
          <hlm-select-item value="a">A</hlm-select-item>
        </hlm-select-content>
      </hlm-select>
    </dialog>
  `,
})
class DialogHost {
  value = '';
}

describe('HlmSelect', () => {
  let fixture: ComponentFixture<SelectHost>;
  let trigger: HTMLButtonElement;

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(SelectHost);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    trigger = fixture.nativeElement.querySelector('button[role="combobox"]');
  }

  const keyCodes: Record<string, number> = { Enter: 13, Escape: 27, ArrowUp: 38, ArrowDown: 40 };

  async function key(name: string): Promise<void> {
    trigger.dispatchEvent(
      new KeyboardEvent('keydown', {
        key: name,
        keyCode: keyCodes[name],
        bubbles: true,
        cancelable: true,
      }),
    );
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  function listbox(): HTMLElement | null {
    const id = trigger.getAttribute('aria-controls');
    return id ? document.getElementById(id) : null;
  }

  function options(): HTMLElement[] {
    return [...(listbox()?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
  }

  afterEach(() => TestBed.resetTestingModule());

  it('exposes the combobox and listbox semantics and shows the placeholder', async () => {
    await render();
    expect(trigger.getAttribute('aria-haspopup')).toBe('listbox');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-label')).toBe('Người đại diện');
    expect(trigger.hasAttribute('data-placeholder')).toBe(true);
    expect(trigger.textContent?.trim()).toBe('Chọn người đại diện');
    expect(
      fixture.nativeElement.querySelector('hlm-select-trigger').hasAttribute('aria-label'),
    ).toBe(false);

    trigger.click();
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(listbox()?.getAttribute('role')).toBe('listbox');
    expect(options().map((option) => option.textContent?.trim())).toEqual([
      'Chọn người đại diện',
      'Nguyễn Văn An',
      'Trần Thị Bình',
    ]);
    expect(options()[0].getAttribute('aria-selected')).toBe('true');
  });

  it('writes the chosen id and the undefined placeholder back through ngModel', async () => {
    await render();
    trigger.click();
    fixture.detectChanges();
    options()[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe(1);
    expect(trigger.textContent?.trim()).toBe('Nguyễn Văn An');

    trigger.click();
    fixture.detectChanges();
    options()[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBeUndefined();
    expect(trigger.hasAttribute('data-placeholder')).toBe(true);
  });

  it('opens, moves and commits with the keyboard while focus stays on the trigger', async () => {
    await render();
    trigger.focus();
    await key('ArrowDown');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(trigger.getAttribute('aria-activedescendant')).toBe(options()[0].id);
    await key('ArrowDown');
    expect(trigger.getAttribute('aria-activedescendant')).toBe(options()[1].id);
    expect(options()[1].hasAttribute('data-highlighted')).toBe(true);
    await key('Enter');
    expect(fixture.componentInstance.value()).toBe(1);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(document.activeElement).toBe(trigger);

    await key('ArrowDown');
    await key('ArrowUp');
    expect(trigger.getAttribute('aria-activedescendant')).toBe(options()[0].id);
    await key('Enter');
    expect(fixture.componentInstance.value()).toBeUndefined();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('closes on Escape without changing the value', async () => {
    await render();
    trigger.focus();
    await key('ArrowDown');
    await key('ArrowDown');
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.componentInstance.value()).toBeUndefined();
    expect(document.activeElement).toBe(trigger);
  });

  it('does not open while disabled', async () => {
    await render();
    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(trigger.disabled).toBe(true);
    await key('ArrowDown');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('renders the panel inside an enclosing dialog when overlays use the popover API', () => {
    const prototype = HTMLElement.prototype as unknown as Record<string, unknown>;
    const added = !('showPopover' in prototype);
    if (added) {
      prototype['showPopover'] = function (): void {};
      prototype['hidePopover'] = function (): void {};
    }
    try {
      const dialogFixture = TestBed.createComponent(DialogHost);
      dialogFixture.detectChanges();
      const dialog: HTMLDialogElement = dialogFixture.nativeElement.querySelector('dialog');
      const button = dialog.querySelector<HTMLButtonElement>('button[role="combobox"]')!;
      button.click();
      dialogFixture.detectChanges();
      const list = document.getElementById(button.getAttribute('aria-controls')!)!;
      expect(list.closest('dialog')).toBe(dialog);
      expect(list.closest('[popover]')?.parentElement).toBe(dialog);
    } finally {
      if (added) {
        delete prototype['showPopover'];
        delete prototype['hidePopover'];
      }
    }
  });
});
