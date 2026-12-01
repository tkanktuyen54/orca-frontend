import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal, VERSION } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { RouterOutlet } from '@angular/router';
import { timeout } from 'rxjs';

interface BackendHealth {
  status: string;
  service: string;
  javaVersion: string;
  timestamp: string;
}

type ConnectionState = 'idle' | 'checking' | 'online' | 'offline';

@Component({
  imports: [RouterOutlet],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly projectName = 'frontend';
  protected readonly angularVersion = VERSION.full;
  protected readonly connection = signal<ConnectionState>('idle');
  protected readonly health = signal<BackendHealth | null>(null);

  ngOnInit(): void {
    this.checkHealth();
  }

  protected checkHealth(): void {
    if (this.connection() === 'checking') return;

    this.connection.set('checking');
    this.health.set(null);

    this.http
      .get<BackendHealth>('/api/health')
      .pipe(timeout(5_000), takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: (response) => {
          this.health.set(response);
          this.connection.set('online');
        },
        error: () => {
          this.connection.set('offline');
        },
      });
  }
}
