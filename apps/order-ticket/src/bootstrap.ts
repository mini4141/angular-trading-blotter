import { Component } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { RouterOutlet } from '@angular/router';
import { APP_CONFIG, loadAppConfig } from '@atb/data-access-ticks';
import { appConfig } from './app/app.config';

@Component({ selector: 'atb-root', imports: [RouterOutlet], template: '<router-outlet />' })
class StandaloneRootComponent {}

loadAppConfig()
  .then((config) => bootstrapApplication(StandaloneRootComponent, { providers: [...appConfig.providers, { provide: APP_CONFIG, useValue: config }] }))
  .catch((err) => console.error(err));
