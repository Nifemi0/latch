declare module "openclaw/plugin-sdk/plugin-entry" {
  export function definePluginEntry<T>(entry: T): T;
}

declare module "openclaw/plugin-sdk/plugin-entry" {
  interface PluginApi {
    pluginConfig?: Record<string, unknown>;
    registerTool(tool: unknown): void;
    on(name: string, handler: (...args: any[]) => unknown, options?: Record<string, unknown>): void;
  }
}
