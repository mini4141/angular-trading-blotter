import { init } from '@module-federation/enhanced/runtime';
import type { AppConfig } from '@atb/models';

// Nothing shared may load before the federation runtime is initialised, so config.json is fetched here directly.
fetch('config.json', { cache: 'no-store' })
  .then((r) => r.json() as Promise<AppConfig>)
  .then((config) => {
    const entry = new URL(config.orderTicketEntry ?? 'order-ticket/mf-manifest.json', document.baseURI).href;
    init({ name: 'shell', remotes: [{ name: 'orderTicket', entry }] });
    return import('./bootstrap').then((m) => m.start(config));
  })
  .catch((err) => console.error(err));
