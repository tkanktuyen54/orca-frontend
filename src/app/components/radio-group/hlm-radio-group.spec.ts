import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { FormsModule } from '@angular/forms';
import { afterEach, describe, expect, it } from 'vitest';
import { HlmRadioGroupImports } from './index';

@Component({
  imports: [HlmRadioGroupImports, FormsModule],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <hlm-radio-group
      aria-label="Loại thanh toán"
      [ngModel]="value()"
      (ngModelChange)="value.set($event)"
      [disabled]="disabled()"
    >
      <hlm-radio value="partial" aria-describedby="partial-hint">Thanh toán từng phần</hlm-radio>
      <hlm-radio value="full" [disabled]="fullDisabled()">Thanh toán tất cả</hlm-radio>
    </hlm-radio-group>
  `,
})
class RadioHost {
  readonly value = signal<string | null>('partial');
  readonly disabled = signal(false);
  readonly fullDisabled = signal(false);
}

describe('HlmRadioGroup', () => {
  let fixture: ComponentFixture<RadioHost>;

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(RadioHost);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const radios = () => [
    ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLInputElement>('input'),
  ];
  const labels = () => [
    ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLLabelElement>('label'),
  ];

  afterEach(() => TestBed.resetTestingModule());

  it('exposes a named radiogroup of native radios that share one name', async () => {
    await render();
    const group = fixture.nativeElement.querySelector('hlm-radio-group');
    expect(group.getAttribute('role')).toBe('radiogroup');
    expect(group.getAttribute('aria-label')).toBe('Loại thanh toán');
    expect(radios().map((radio) => radio.type)).toEqual(['radio', 'radio']);
    expect(new Set(radios().map((radio) => radio.name)).size).toBe(1);
    expect(labels().map((label) => label.textContent?.trim())).toEqual([
      'Thanh toán từng phần',
      'Thanh toán tất cả',
    ]);
    expect(radios()[0].closest('label')).toBe(labels()[0]);
    expect(radios()[0].getAttribute('aria-describedby')).toBe('partial-hint');
    expect(fixture.nativeElement.querySelector('hlm-radio').hasAttribute('aria-describedby')).toBe(
      false,
    );
    expect(radios().map((radio) => radio.checked)).toEqual([true, false]);
  });

  it('selects through the label, the native input and writes back through ngModel', async () => {
    await render();
    labels()[1].querySelector<HTMLElement>('[data-slot="radio-label"]')!.click();
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe('full');
    expect(radios().map((radio) => radio.checked)).toEqual([false, true]);

    radios()[0].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe('partial');

    fixture.componentInstance.value.set(null);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(radios().map((radio) => radio.checked)).toEqual([false, false]);
  });

  it('moves focus to the radio when its indicator is pressed', async () => {
    await render();
    labels()[1].querySelector<HTMLElement>('[data-slot="indicator"]')!.click();
    fixture.detectChanges();
    expect(document.activeElement).toBe(radios()[1]);
    expect(fixture.componentInstance.value()).toBe('full');
  });

  it('ignores disabled options and a disabled group', async () => {
    await render();
    fixture.componentInstance.fullDisabled.set(true);
    fixture.detectChanges();
    expect(radios()[1].disabled).toBe(true);
    radios()[1].click();
    fixture.detectChanges();
    expect(fixture.componentInstance.value()).toBe('partial');

    fixture.componentInstance.fullDisabled.set(false);
    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    expect(radios().every((radio) => radio.disabled)).toBe(true);
  });
});
