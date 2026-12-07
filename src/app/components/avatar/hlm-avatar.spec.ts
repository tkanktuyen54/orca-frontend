import { ChangeDetectionStrategy, Component, signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { afterEach, describe, expect, it } from 'vitest';
import { HlmAvatarImports } from './index';

@Component({
  imports: [HlmAvatarImports],
  changeDetection: ChangeDetectionStrategy.OnPush,
  template: `
    <hlm-avatar title="Nguyễn Thị Ánh">
      @if (src()) {
        <img hlmAvatarImage [src]="src()" alt="Nguyễn Thị Ánh" />
      }
      <span hlmAvatarFallback>AT</span>
    </hlm-avatar>
  `,
})
class AvatarHost {
  readonly src = signal<string | null>(null);
}

describe('HlmAvatar', () => {
  let fixture: ComponentFixture<AvatarHost>;
  const fallback = () => fixture.nativeElement.querySelector('[hlmAvatarFallback]') as HTMLElement;
  const image = () => fixture.nativeElement.querySelector('img') as HTMLImageElement;

  afterEach(() => TestBed.resetTestingModule());

  it('shows the initials when there is no image', () => {
    fixture = TestBed.createComponent(AvatarHost);
    fixture.detectChanges();
    expect(fallback().textContent).toBe('AT');
    expect(fallback().style.visibility).toBe('');
    expect(fixture.nativeElement.querySelector('hlm-avatar').getAttribute('title')).toBe(
      'Nguyễn Thị Ánh',
    );
  });

  it('keeps the fallback while the image loads or fails and hides it once loaded', () => {
    fixture = TestBed.createComponent(AvatarHost);
    fixture.componentInstance.src.set('/missing.png');
    fixture.detectChanges();
    expect(image().style.visibility).toBe('hidden');
    expect(fallback().style.visibility).toBe('');

    image().dispatchEvent(new Event('error'));
    fixture.detectChanges();
    expect(fallback().style.visibility).toBe('');

    image().dispatchEvent(new Event('load'));
    fixture.detectChanges();
    expect(image().style.visibility).toBe('');
    expect(fallback().style.visibility).toBe('hidden');

    fixture.componentInstance.src.set(null);
    fixture.detectChanges();
    expect(fallback().style.visibility).toBe('');
  });
});
