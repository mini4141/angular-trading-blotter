import { ModuleFederationConfig } from '@nx/module-federation';

/**
 * The order ticket is registered at run time (src/main.ts) from config.json, so one build runs behind nginx
 * locally and on the Azure static website. No compile-time remote URLs.
 */
const config: ModuleFederationConfig = {
  name: 'shell',
  remotes: [],
};

export default config;
