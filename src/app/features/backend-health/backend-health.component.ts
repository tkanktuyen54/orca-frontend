import { HttpClient } from '@angular/common/http';
import { Component, DestroyRef, inject, OnInit, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { timeout } from 'rxjs';
import { HlmButtonImports } from '../../components/button';
import { HlmCardImports } from '../../components/card';

interface BackendHealth {
  status: string;
  service: string;
  javaVersion: string;
  timestamp: string;
}

type ConnectionState = 'idle' | 'checking' | 'online' | 'offline';

@Component({
  imports: [HlmButtonImports, HlmCardImports],
  selector: 'app-backend-health',
  styleUrl: './backend-health.component.scss',
  templateUrl: './backend-health.component.html',
})
export class BackendHealthComponent implements OnInit {
  private readonly http = inject(HttpClient);
  private readonly destroyRef = inject(DestroyRef);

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
