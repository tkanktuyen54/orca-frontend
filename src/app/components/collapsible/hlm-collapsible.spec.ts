import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { HlmCollapsibleImports } from './index';

globalThis.ResizeObserver ??= class {
  observe(): void {}
  unobserve(): void {}
  disconnect(): void {}
} as unknown as typeof ResizeObserver;

@Component({
  imports: [HlmCollapsibleImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <div
      hlmCollapsible
      [expanded]="expanded()"
      (expandedChange)="changed($event)"
      [disabled]="disabled()"
    >
      <button hlmCollapsibleTrigger>Tháng 03/2026</button>
      <div hlmCollapsibleContent>Nội dung tháng</div>
    </div>
  `,
})
class CollapsibleHost {
  readonly expanded = signal(false);
  readonly disabled = signal(false);
  readonly changes: boolean[] = [];

  changed(value: boolean): void {
    this.changes.push(value);
    this.expanded.set(value);
  }
}

describe('HlmCollapsible', () => {
  let fixture: ComponentFixture<CollapsibleHost>;
  let trigger: HTMLButtonElement;
  let content: HTMLElement;

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(CollapsibleHost);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
    trigger = fixture.nativeElement.querySelector('button');
    content = fixture.nativeElement.querySelector('[data-slot="collapsible-content"]');
  }

  afterEach(() => TestBed.resetTestingModule());

  it('links a button trigger to hidden content', async () => {
    await render();
    expect(trigger.type).toBe('button');
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(trigger.getAttribute('aria-controls')).toBe(content.id);
    expect(content.id).not.toBe('');
    expect(content.hidden).toBe(true);
  });

  it('toggles with the trigger and reports the state', async () => {
    await render();
    trigger.click();
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
    expect(content.hidden).toBe(false);
    expect(content.dataset['state']).toBe('open');

    trigger.click();
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('false');
    expect(content.hidden).toBe(true);
    expect(fixture.componentInstance.changes).toEqual([true, false]);
  });

  it('opens from the caller and stays put while disabled', async () => {
    await render();
    fixture.componentInstance.expanded.set(true);
    fixture.detectChanges();
    expect(trigger.getAttribute('aria-expanded')).toBe('true');

    fixture.componentInstance.disabled.set(true);
    fixture.detectChanges();
    trigger.click();
    fixture.detectChanges();
    expect(trigger.disabled).toBe(true);
    expect(trigger.getAttribute('aria-expanded')).toBe('true');
  });
});
