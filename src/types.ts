import type { App, PluginManifest } from 'obsidian';

export interface PluginsApi {
  manifests: Record<string, PluginManifest>;
  enabledPlugins: Set<string>;
  enablePluginAndSave(id: string): Promise<void>;
  disablePluginAndSave(id: string): Promise<void>;
}

export interface HotkeyManagerApi {
  customKeys?: Record<string, unknown>;
  save?: () => void;
}

export interface SettingApi {
  open(): void;
  openTabById(id: string): void;
}

export interface AppWithInternals extends App {
  plugins: PluginsApi;
  hotkeyManager?: HotkeyManagerApi;
  setting: SettingApi;
}
