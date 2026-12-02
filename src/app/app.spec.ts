import { provideHttpClient } from '@angular/common/http';
import { HttpTestingController, provideHttpClientTesting } from '@angular/common/http/testing';
import { VERSION } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { provideRouter } from '@angular/router';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { WorkspaceComponent } from './workspace.component';

describe('WorkspaceComponent', () => {
  let fixture: ComponentFixture<WorkspaceComponent>;
  let http: HttpTestingController;
  let page: HTMLElement;

  const healthyBackend = {
    status: 'UP',
    service: 'orca-backend',
    javaVersion: '25.0.1',
    timestamp: '2026-12-01T08:30:00Z',
  };

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [WorkspaceComponent],
      providers: [provideRouter([]), provideHttpClient(), provideHttpClientTesting()],
    }).compileComponents();

    http = TestBed.inject(HttpTestingController);
    fixture = TestBed.createComponent(WorkspaceComponent);
    page = fixture.nativeElement as HTMLElement;
  });

  afterEach(() => {
    http.verify();
    vi.useRealTimers();
  });

  it('renders the project, actual Angular version, and workspace status', () => {
    fixture.detectChanges();
    http.expectOne({ method: 'GET', url: '/api/health' }).flush(healthyBackend);
    fixture.detectChanges();

    expect(page.querySelector('h1')?.textContent).toContain('frontend');
    expect(page.querySelectorAll('[data-slot="card"]')).toHaveLength(2);
    expect(page.textContent).toContain(VERSION.full);
    expect(page.textContent).toContain('Workspace ready');
  });

  it('checks on init, prevents duplicate checks, and displays all health fields', () => {
    fixture.detectChanges();
    const button = page.querySelector('button')!;
    expect(button.getAttribute('data-slot')).toBe('button');
    expect(button.disabled).toBe(true);
    expect(page.textContent).toContain('Checking connection');
    button.click();

    http.expectOne({ method: 'GET', url: '/api/health' }).flush(healthyBackend);
    fixture.detectChanges();

    expect(page.textContent).toContain('Backend online');
    for (const value of Object.values(healthyBackend)) {
      expect(page.querySelector('.health-details')?.textContent).toContain(value);
    }
    expect(button.disabled).toBe(false);
  });

  it('handles a network failure and reconnects when the button is clicked', () => {
    fixture.detectChanges();
    http.expectOne('/api/health').error(new ProgressEvent('error'));
    fixture.detectChanges();

    expect(page.textContent).toContain('Waiting for backend');
    expect(page.textContent).toContain('Start the backend on port 8080');
    expect(page.querySelector('.health-details')).toBeNull();

    page.querySelector('button')!.click();
    fixture.detectChanges();
    expect(page.querySelector('button')!.disabled).toBe(true);
    http.expectOne({ method: 'GET', url: '/api/health' }).flush(healthyBackend);
    fixture.detectChanges();
    expect(page.textContent).toContain('Backend online');
  });

  it('handles HTTP errors and clears a previous successful response', () => {
    fixture.detectChanges();
    http.expectOne('/api/health').flush(healthyBackend);
    fixture.detectChanges();
    page.querySelector('button')!.click();
    http.expectOne('/api/health').flush('Unavailable', {
      status: 503,
      statusText: 'Service Unavailable',
    });
    fixture.detectChanges();

    expect(page.textContent).toContain('Waiting for backend');
    expect(page.textContent).not.toContain(healthyBackend.service);
    expect(page.querySelector('button')!.disabled).toBe(false);
  });

  it('stops waiting after five seconds if the backend never responds', () => {
    vi.useFakeTimers();
    fixture.detectChanges();
    const request = http.expectOne('/api/health');
    vi.advanceTimersByTime(5_000);
    fixture.detectChanges();

    expect(request.cancelled).toBe(true);
    expect(page.textContent).toContain('Waiting for backend');
    expect(page.querySelector('button')!.disabled).toBe(false);
  });

  it('cancels a pending health check when the component is destroyed', () => {
    fixture.detectChanges();
    const request = http.expectOne('/api/health');
    fixture.destroy();

    expect(request.cancelled).toBe(true);
  });
});
