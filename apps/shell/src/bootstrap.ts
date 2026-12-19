import { bootstrapApplication } from '@angular/platform-browser';
import { AppConfig } from '@atb/models';
import { APP_CONFIG } from '@atb/data-access-ticks';
import { appConfig } from './app/app.config';
import { AppComponent } from './app/app.component';

export function start(config: AppConfig) {
  return bootstrapApplication(AppComponent, { providers: [...appConfig.providers, { provide: APP_CONFIG, useValue: config }] });
}
