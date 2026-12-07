import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { Component, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Title } from '@angular/platform-browser';
import { provideRouter, Router } from '@angular/router';
import { RouterTestingHarness } from '@angular/router/testing';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { routes } from '../../../app.routes';
import { WorkspaceComponent } from '../../../workspace.component';
import { PostpaidApi } from '../postpaid-api.service';
import { POSTPAID_TOAST_MS, PostpaidShellComponent } from './postpaid-shell.component';

@Component({
  imports: [PostpaidShellComponent],
  template: `<app-postpaid-shell actorName="Người xem"
    ><p id="slot">Nội dung</p></app-postpaid-shell
  >`,
})
class ShellHost {
  readonly shell = viewChild.required(PostpaidShellComponent);
}

describe('PostpaidShellComponent', () => {
  beforeEach(() => {
    TestBed.configureTestingModule({
      providers: [provideRouter(routes), provideHttpClient(), provideHttpClientTesting()],
    });
  });

  afterEach(() => vi.useRealTimers());

  it('redirects postpaid-payments to the lazy purchase route and keeps ?actor', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/postpaid-payments?actor=viewer');

    expect(TestBed.inject(Router).url).toBe('/postpaid-payments/purchase?actor=viewer');
    expect(TestBed.inject(Title).getTitle()).toBe('Thanh toán trả sau');
    const page = harness.routeNativeElement!;
    expect(page.tagName.toLowerCase()).toBe('app-postpaid-overview');
    expect(document.querySelectorAll('main')).toHaveLength(1);
    expect(page.querySelector('h1')?.textContent?.trim()).toBe('Thanh toán trả sau');

    const api = harness.routeDebugElement!.injector.get(PostpaidApi);
    api.lookups().subscribe();
    const request = TestBed.inject(HttpTestingController).expectOne(
      '/api/fuel-management/v1/postpaid-payments/lookups?flow=purchase',
    );
    expect(request.request.headers.get('X-Postpaid-Actor')).toBe('viewer');
    request.flush({ isSuccess: true, data: {} });
  });

  it('marks Mua dầu as current and disables Cấp dầu mua ngoài', async () => {
    const harness = await RouterTestingHarness.create();
    await harness.navigateByUrl('/postpaid-payments/purchase?actor=closer&year=2025');
    const nav = harness.routeNativeElement!.querySelector('nav[aria-label="Danh mục"]')!;

    const current = nav.querySelector('a[aria-current="page"]') as HTMLAnchorElement;
    expect(current.textContent?.trim()).toBe('Mua dầu');
    expect(current.getAttribute('href')).toBe('/postpaid-payments/purchase?actor=closer&year=2025');
    expect(nav.querySelectorAll('[aria-current="page"]')).toHaveLength(1);

    const disabled = [...nav.querySelectorAll('[aria-disabled="true"]')];
    expect(disabled.map((item) => item.textContent?.trim())).toEqual(['Cấp dầu mua ngoài']);
    expect(disabled[0].tagName).toBe('SPAN');
    expect(disabled[0].getAttribute('title')).toBe('Chưa hỗ trợ');
    expect(disabled[0].hasAttribute('tabindex')).toBe(false);
    expect([...nav.querySelectorAll('a, button')].map((item) => item.textContent?.trim())).toEqual([
      'Mua dầu',
    ]);
  });

  it('projects content into the single main and shows the actor on the avatar', () => {
    const fixture = TestBed.createComponent(ShellHost);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;

    expect(page.querySelectorAll('main')).toHaveLength(1);
    expect(page.querySelector('main #slot')?.textContent).toBe('Nội dung');
    expect(page.querySelector('.topbar-icon.profile')?.getAttribute('title')).toBe('Người xem');

    const toggle = page.querySelector('button[aria-controls="postpaid-navigation"]')!;
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    (toggle as HTMLButtonElement).click();
    fixture.detectChanges();
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('shows a success toast with role status for 3 seconds', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ShellHost);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const toast = () => page.querySelector<HTMLElement>('.postpaid-toast');

    expect(POSTPAID_TOAST_MS).toBe(3000);
    fixture.componentInstance.shell().notify('Đã chốt công nợ thành công.');
    fixture.detectChanges();
    expect(toast()?.getAttribute('role')).toBe('status');
    expect(toast()?.textContent?.trim()).toBe('Đã chốt công nợ thành công.');

    vi.advanceTimersByTime(2999);
    fixture.detectChanges();
    expect(toast()).not.toBeNull();
    vi.advanceTimersByTime(1);
    fixture.detectChanges();
    expect(toast()).toBeNull();
  });

  it('shows an error toast with role alert and restarts the timer for a new toast', () => {
    vi.useFakeTimers();
    const fixture = TestBed.createComponent(ShellHost);
    fixture.detectChanges();
    const page = fixture.nativeElement as HTMLElement;
    const shell = fixture.componentInstance.shell();
    const toast = () => page.querySelector<HTMLElement>('.postpaid-toast');

    shell.notify('Đã ghi nhận thanh toán thành công.');
    vi.advanceTimersByTime(2000);
    shell.notify('Đã xảy ra lỗi. Vui lòng thử lại.', 'error');
    fixture.detectChanges();
    expect(toast()?.getAttribute('role')).toBe('alert');
    expect(toast()?.classList).toContain('danger');
    expect(page.querySelectorAll('.postpaid-toast')).toHaveLength(1);

    vi.advanceTimersByTime(2999);
    fixture.detectChanges();
    expect(toast()?.textContent?.trim()).toBe('Đã xảy ra lỗi. Vui lòng thử lại.');
    vi.advanceTimersByTime(1);
    fixture.detectChanges();
    expect(toast()).toBeNull();
  });

  it('links the workspace to the postpaid feature', () => {
    const fixture = TestBed.createComponent(WorkspaceComponent);
    fixture.detectChanges();
    const link = [...(fixture.nativeElement as HTMLElement).querySelectorAll('a')].find((item) =>
      item.textContent?.includes('Thanh toán trả sau'),
    );
    expect(link?.getAttribute('href')).toBe('/postpaid-payments');
  });
});
