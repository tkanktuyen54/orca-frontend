import { Component, VERSION } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { HlmCardImports } from './components/card';
import { BackendHealthComponent } from './features/backend-health/backend-health.component';

@Component({
  imports: [RouterOutlet, BackendHealthComponent, HlmCardImports],
  selector: 'app-root',
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class App {
  protected readonly projectName = 'frontend';
  protected readonly angularVersion = VERSION.full;
}
