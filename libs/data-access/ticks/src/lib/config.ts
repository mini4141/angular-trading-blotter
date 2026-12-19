import { InjectionToken } from '@angular/core';
import { AppConfig } from '@atb/models';

/** Loaded from `config.json` before bootstrap (main.ts), so the same build runs locally and on Azure. */
export const APP_CONFIG = new InjectionToken<AppConfig>('APP_CONFIG');

export async function loadAppConfig(): Promise<AppConfig> {
  const res = await fetch('config.json', { cache: 'no-store' });
  if (!res.ok) throw new Error(`config.json: HTTP ${res.status}`);
  return (await res.json()) as AppConfig;
}

export const wsUrl = (gatewayUrl: string, path: string) => gatewayUrl.replace(/^http/, 'ws').replace(/\/$/, '') + path;
