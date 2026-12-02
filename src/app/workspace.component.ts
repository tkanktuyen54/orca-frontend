import { Component, VERSION } from '@angular/core';
import { RouterLink } from '@angular/router';
import { HlmCardImports } from './components/card';
import { BackendHealthComponent } from './features/backend-health/backend-health.component';

@Component({
  selector: 'app-workspace',
  imports: [RouterLink, BackendHealthComponent, HlmCardImports],
  styleUrl: './app.scss',
  templateUrl: './app.html',
})
export class WorkspaceComponent {
  protected readonly projectName = 'frontend';
  protected readonly angularVersion = VERSION.full;
}
