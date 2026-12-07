import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { HlmComboboxImports, hlmComboboxKeepAll } from './index';

globalThis.ResizeObserver ??= class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
} as unknown as typeof ResizeObserver;
Element.prototype.scrollIntoView ??= function (): void {};

interface Supplier {
  id: number;
  name: string;
  group: string;
}

const suppliers: Supplier[] = [
  { id: 1, name: 'Petrolimex Cầu Giấy', group: 'Hà Nội' },
  { id: 2, name: 'PV Oil Hà Đông', group: 'Hà Nội' },
  { id: 3, name: 'Petrolimex Hải Phòng', group: 'Hải Phòng' },
];

@Component({
  imports: [HlmComboboxImports, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <hlm-combobox
      [ngModel]="value()"
      (ngModelChange)="value.set($event)"
      [itemToString]="label"
      [isItemEqualToValue]="sameSupplier"
      [filter]="keepAll"
      [disabled]="disabled()"
      (searchChange)="searches.push($event)"
      (stateChanged)="states.push($event)"
    >
      <hlm-combobox-trigger variant="title" aria-label="Nhà cung cấp">
        <hlm-combobox-value placeholder="Chọn nhà cung cấp" />
      </hlm-combobox-trigger>
      <hlm-combobox-content *hlmComboboxPortal>
        <input hlmComboboxInput aria-label="Tìm nhà cung cấp" placeholder="Tìm nhà cung cấp" />
        <hlm-combobox-empty>Không tìm thấy nhà cung cấp.</hlm-combobox-empty>
        <hlm-combobox-list>
          @for (group of groups; track group) {
            <hlm-combobox-group>
              <hlm-combobox-label>{{ group }}</hlm-combobox-label>
              @for (supplier of inGroup(group); track supplier.id) {
                <hlm-combobox-item [value]="supplier">{{ supplier.name }}</hlm-combobox-item>
              }
            </hlm-combobox-group>
          }
        </hlm-combobox-list>
      </hlm-combobox-content>
    </hlm-combobox>
  `,
})
class ComboboxHost {
  readonly groups = ['Hà Nội', 'Hải Phòng'];
  readonly value = signal<Supplier | null>(null);
  readonly disabled = signal(false);
  readonly searches: string[] = [];
  readonly states: string[] = [];
  readonly keepAll = hlmComboboxKeepAll;
  readonly label = (supplier: Supplier) => supplier.name;
  readonly sameSupplier = (a: Supplier, b: Supplier | null | undefined) => a?.id === b?.id;
  readonly inGroup = (group: string) => suppliers.filter((supplier) => supplier.group === group);
}

@Component({
  imports: [HlmComboboxImports, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <dialog>
      <hlm-combobox [(ngModel)]="value">
        <hlm-combobox-trigger aria-label="Trong dialog">
          <hlm-combobox-value placeholder="Chọn" />
        </hlm-combobox-trigger>
        <hlm-combobox-content *hlmComboboxPortal>
          <input hlmComboboxInput aria-label="Tìm" />
          <hlm-combobox-list>
            <hlm-combobox-item value="a">A</hlm-combobox-item>
          </hlm-combobox-list>
        </hlm-combobox-content>
      </hlm-combobox>
    </dialog>
  `,
})
class DialogHost {
  value: string | null = null;
}

const keyCodes: Record<string, number> = {
  Enter: 13,
  Escape: 27,
  ArrowUp: 38,
  ArrowDown: 40,
  Tab: 9,
};

describe('HlmCombobox', () => {
  let fixture: ComponentFixture<ComboboxHost>;
  let trigger: HTMLButtonElement;

  async function settle(): Promise<void> {
    for (let i = 0; i < 3; i++) {
      fixture.detectChanges();
      await fixture.whenStable();
      await new Promise((resolve) => setTimeout(resolve));
    }
  }

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(ComboboxHost);
    await settle();
    trigger = fixture.nativeElement.querySelector('button[role="combobox"]');
  }

  async function key(target: Element, name: string): Promise<KeyboardEvent> {
    const event = new KeyboardEvent('keydown', {
      key: name,
      keyCode: keyCodes[name],
      bubbles: true,
      cancelable: true,
    });
    target.dispatchEvent(event);
    await settle();
    return event;
  }

  function content(): HTMLElement | null {
    const id = trigger.getAttribute('aria-controls');
    return id ? document.getElementById(id) : null;
  }

  function search(): HTMLInputElement {
    return content()!.querySelector<HTMLInputElement>('input[role="combobox"]')!;
  }

  function options(): HTMLElement[] {
    return [...(content()?.querySelectorAll<HTMLElement>('[role="option"]') ?? [])];
  }

  async function open(): Promise<void> {
    trigger.focus();
    trigger.click();
    await settle();
  }

  afterEach(() => TestBed.resetTestingModule());

  it('takes its accessible name from the caller and shows the placeholder', async () => {
    await render();
    expect(trigger.getAttribute('aria-label')).toBe('Nhà cung cấp');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-haspopup')).toBe('dialog');
    expect(trigger.dataset['variant']).toBe('title');
    expect(trigger.hasAttribute('data-placeholder')).toBe(true);
    expect(trigger.textContent?.trim()).toBe('Chọn nhà cung cấp');
    expect(
      fixture.nativeElement.querySelector('hlm-combobox-trigger').hasAttribute('aria-label'),
    ).toBe(false);
  });

  it('opens on click, focuses the search box and keeps the option groups', async () => {
    await render();
    await open();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(fixture.componentInstance.states).toContain('open');
    expect(document.activeElement).toBe(search());
    expect(search().getAttribute('aria-label')).toBe('Tìm nhà cung cấp');

    const groups = [...content()!.querySelectorAll<HTMLElement>('[role="group"]')];
    expect(groups.length).toBe(2);
    expect(document.getElementById(groups[1].getAttribute('aria-labelledby')!)?.textContent).toBe(
      'Hải Phòng',
    );
    expect(groups[1].querySelector('[role="option"]')?.textContent?.trim()).toBe(
      'Petrolimex Hải Phòng',
    );
    expect(options().map((option) => option.getAttribute('aria-selected'))).toEqual([
      'false',
      'false',
      'false',
    ]);
  });

  it('moves with the arrow keys, commits with Enter and returns focus to the trigger', async () => {
    await render();
    await open();
    const input = search();
    await key(input, 'ArrowDown');
    await key(input, 'ArrowDown');
    expect(input.getAttribute('aria-activedescendant')).toBe(options()[1].id);
    expect(options()[1].hasAttribute('data-highlighted')).toBe(true);

    await key(input, 'Enter');
    expect(fixture.componentInstance.value()).toEqual(suppliers[1]);
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.hasAttribute('data-placeholder')).toBe(false);
    expect(trigger.textContent?.trim()).toBe('PV Oil Hà Đông');
    expect(document.activeElement).toBe(trigger);
  });

  it('selects with the mouse and marks the selected option', async () => {
    await render();
    await open();
    options()[2].click();
    await settle();
    expect(fixture.componentInstance.value()).toEqual(suppliers[2]);
    expect(document.activeElement).toBe(trigger);

    await open();
    expect(options()[2].getAttribute('aria-selected')).toBe('true');
  });

  it('closes on Escape without changing the value', async () => {
    await render();
    fixture.componentInstance.value.set(suppliers[0]);
    await open();
    await key(search(), 'ArrowDown');
    await key(search(), 'ArrowDown');
    document.body.dispatchEvent(
      new KeyboardEvent('keydown', { key: 'Escape', keyCode: 27, bubbles: true, cancelable: true }),
    );
    await settle();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(fixture.componentInstance.value()).toEqual(suppliers[0]);
    expect(document.activeElement).toBe(trigger);
  });

  it('reports the search text for server-side filtering and keeps every option', async () => {
    await render();
    await open();
    const input = search();
    input.value = 'Hải';
    input.dispatchEvent(new Event('input', { bubbles: true }));
    await settle();
    expect(fixture.componentInstance.searches).toContain('Hải');
    expect(options().filter((option) => !option.hasAttribute('data-hidden')).length).toBe(3);
  });

  it('opens from the trigger with ArrowDown and writes null back to the placeholder', async () => {
    await render();
    fixture.componentInstance.value.set(suppliers[0]);
    await settle();
    expect(trigger.textContent?.trim()).toBe('Petrolimex Cầu Giấy');

    trigger.focus();
    await key(trigger, 'ArrowDown');
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    await key(search(), 'Tab');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    fixture.componentInstance.value.set(null);
    await settle();
    expect(trigger.hasAttribute('data-placeholder')).toBe(true);
    expect(trigger.textContent?.trim()).toBe('Chọn nhà cung cấp');
  });

  it('does not open while disabled', async () => {
    await render();
    fixture.componentInstance.disabled.set(true);
    await settle();
    expect(trigger.disabled).toBe(true);
    await key(trigger, 'ArrowDown');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
  });

  it('renders the panel inside an enclosing dialog', async () => {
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
      const panel = document.getElementById(button.getAttribute('aria-controls')!)!;
      expect(panel.closest('dialog')).toBe(dialog);
      expect(panel.closest('[popover]')?.parentElement).toBe(dialog);
      panel.querySelector<HTMLElement>('[role="option"]')!.click();
      dialogFixture.detectChanges();
      expect(dialogFixture.componentInstance.value).toBe('a');
    } finally {
      if (added) {
        delete prototype['showPopover'];
        delete prototype['hidePopover'];
      }
    }
  });
});
