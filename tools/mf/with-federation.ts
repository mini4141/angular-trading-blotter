import { withModuleFederation } from '@nx/module-federation/angular';
import type { ModuleFederationConfig } from '@nx/module-federation';
import { NormalModuleReplacementPlugin } from 'webpack';
import type { Configuration } from 'webpack';

/**
 * Nx 20.8 shares workspace libraries with rspack's NormalModuleReplacementPlugin even in a webpack build
 * (shareWorkspaceLibraries defaults its bundler to 'rspack'), which webpack cannot apply. Swap it for webpack's own.
 * See docs/DECISIONS.md.
 */
export async function withFederation(config: ModuleFederationConfig) {
  const apply = await withModuleFederation(config, { dts: false });
  return (webpackConfig: Configuration) => {
    const out = apply(webpackConfig) as Configuration;
    out.plugins = (out.plugins ?? []).map((p) => {
      const rp = p as unknown as { constructor: { name: string }; _args?: [RegExp, string] };
      if (rp?.constructor?.name === 'NormalModuleReplacementPlugin' && !(p instanceof NormalModuleReplacementPlugin) && rp._args) {
        return new NormalModuleReplacementPlugin(...rp._args);
      }
      return p;
    });
    return out;
  };
}
