import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { HlmCalendarImports } from './index';

@Component({
  imports: [HlmCalendarImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <hlm-calendar
      autoFocus
      [date]="date()"
      [min]="min"
      [max]="max"
      (dateChange)="date.set($event)"
    />
  `,
})
class CalendarHost {
  readonly date = signal<Date | undefined>(new Date(2025, 7, 15));
  readonly min = new Date(2025, 6, 10);
  readonly max = new Date(2025, 7, 20);
}

describe('HlmCalendar', () => {
  let fixture: ComponentFixture<CalendarHost>;

  async function render(): Promise<void> {
    fixture = TestBed.createComponent(CalendarHost);
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  async function key(name: string): Promise<void> {
    document.activeElement!.dispatchEvent(
      new KeyboardEvent('keydown', { key: name, bubbles: true, cancelable: true }),
    );
    fixture.detectChanges();
    await fixture.whenStable();
    fixture.detectChanges();
  }

  const heading = () =>
    fixture.nativeElement.querySelector('[brnCalendarHeader]').textContent.trim() as string;
  const focused = () => document.activeElement?.textContent?.trim();

  afterEach(() => TestBed.resetTestingModule());

  it('renders a Vietnamese month grid that starts on Monday', async () => {
    await render();
    const grid: HTMLElement = fixture.nativeElement.querySelector('[role="grid"]');
    expect(heading()).toBe('Tháng 08/2025');
    expect(
      document.getElementById(grid.getAttribute('aria-labelledby')!)?.textContent?.trim(),
    ).toBe(heading());
    const weekdays = [...grid.querySelectorAll('th')];
    expect(weekdays.map((cell) => cell.textContent?.trim())).toEqual([
      'T2',
      'T3',
      'T4',
      'T5',
      'T6',
      'T7',
      'CN',
    ]);
    expect(weekdays[0].getAttribute('aria-label')).toBe('Thứ hai');
    expect(
      fixture.nativeElement
        .querySelector('[data-slot="calendar-previous"]')
        .getAttribute('aria-label'),
    ).toBe('Tháng trước');
  });

  it('focuses the selected day and moves with arrows, PageUp and PageDown', async () => {
    await render();
    expect(focused()).toBe('15');
    expect(document.activeElement?.getAttribute('aria-selected')).toBe('true');
    await key('ArrowUp');
    expect(focused()).toBe('8');
    await key('ArrowRight');
    expect(focused()).toBe('9');
    await key('ArrowDown');
    expect(focused()).toBe('16');
    await key('ArrowDown');
    expect(focused()).toBe('16');
    await key('PageUp');
    expect(heading()).toBe('Tháng 07/2025');
    expect(focused()).toBe('16');
    await key('ArrowLeft');
    expect(focused()).toBe('15');
    await key('PageUp');
    expect(heading()).toBe('Tháng 07/2025');
    await key('PageDown');
    expect(heading()).toBe('Tháng 08/2025');
    expect(focused()).toBe('15');
  });

  it('selects a day with the mouse and blocks days outside min and max', async () => {
    await render();
    const cells = [
      ...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLButtonElement>(
        '[role="gridcell"]',
      ),
    ];
    const day = (label: string) =>
      cells.find(
        (cell) => cell.textContent?.trim() === label && !cell.hasAttribute('data-outside'),
      )!;
    expect(day('21').disabled).toBe(true);
    day('18').click();
    fixture.detectChanges();
    expect(fixture.componentInstance.date()?.getDate()).toBe(18);
    expect(fixture.nativeElement.querySelector('[data-slot="calendar-next"]').disabled).toBe(true);
  });
});
