import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { HlmProgressImports } from './index';

@Component({
  imports: [HlmProgressImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <hlm-progress aria-label="Tiến độ cọc" [value]="value()" [max]="max()" [getValueLabel]="label">
      <hlm-progress-indicator />
    </hlm-progress>
  `,
})
class ProgressHost {
  readonly value = signal<number | null>(77);
  readonly max = signal(100);
  readonly label = (value: number, max: number) => `${value}/${max} đã thanh toán`;
}

describe('HlmProgress', () => {
  let fixture: ComponentFixture<ProgressHost>;
  let bar: HTMLElement;
  let indicator: HTMLElement;

  function render(): void {
    fixture = TestBed.createComponent(ProgressHost);
    fixture.detectChanges();
    bar = fixture.nativeElement.querySelector('hlm-progress');
    indicator = fixture.nativeElement.querySelector('hlm-progress-indicator');
  }

  afterEach(() => TestBed.resetTestingModule());

  it('exposes an accessible progressbar value', () => {
    render();
    expect(bar.getAttribute('role')).toBe('progressbar');
    expect(bar.getAttribute('aria-label')).toBe('Tiến độ cọc');
    expect(bar.getAttribute('aria-valuemin')).toBe('0');
    expect(bar.getAttribute('aria-valuemax')).toBe('100');
    expect(bar.getAttribute('aria-valuenow')).toBe('77');
    expect(bar.getAttribute('aria-valuetext')).toBe('77/100 đã thanh toán');
    expect(indicator.style.width).toBe('77%');
  });

  it('scales to max and drops the value when indeterminate', () => {
    render();
    fixture.componentInstance.max.set(200);
    fixture.componentInstance.value.set(50);
    fixture.detectChanges();
    expect(indicator.style.width).toBe('25%');

    fixture.componentInstance.value.set(null);
    fixture.detectChanges();
    expect(bar.hasAttribute('aria-valuenow')).toBe(false);
    expect(bar.getAttribute('data-state')).toBe('indeterminate');
  });
});
