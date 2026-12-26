import { App, PluginSettingTab, Setting, setIcon, type SettingDefinitionItem, type SettingGroupItem } from 'obsidian';
import type PluginTogglePlugin from './main';

export interface PluginEntry {
  toggle: boolean;
  hotkeys: { modifiers: string | null; key: string | null }[];
}

export interface PluginToggleSettings {
  managedPlugins: Record<string, PluginEntry>;
  showSettingsRow: boolean;
  popupScale: number;
}

export const DEFAULT_SETTINGS: PluginToggleSettings = {
  managedPlugins: {},
  showSettingsRow: true,
  popupScale: 1,
};

export class PluginToggleSettingTab extends PluginSettingTab {
  plugin: PluginTogglePlugin;

  constructor(app: App, plugin: PluginTogglePlugin) {
    super(app, plugin);
    this.plugin = plugin;
    this.icon = 'puzzle';
  }

  getSettingDefinitions(): SettingDefinitionItem[] {
    const manifests = this.plugin.appInternal.plugins.manifests;

    const pluginItems: SettingGroupItem[] = Object.entries(manifests)
      .sort(([, a], [, b]) => (a.name || '').localeCompare(b.name || ''))
      .map(([id, manifest]) => ({
        id: `plugin-${id}`,
        name: manifest.name || id,
        desc: manifest.description || '',
        render: (setting: Setting) => {
          this.renderPluginRow(setting, id);
        },
      }));

    const pluginListItems: SettingGroupItem[] = [
      {
        id: 'plugins-description',
        name: 'Select plugins that will appear in the quick toggle popup. Only checked plugins are shown in the status bar overlay.',
        searchable: false,
        render: (setting: Setting) => {
          setting.settingEl.empty();
          setting.settingEl.addClass('plugin-toggle-settings-desc');
          setting.settingEl.createEl('p', {
            text: 'Select plugins that will appear in the quick toggle popup. Only checked plugins are shown in the status bar overlay.',
          });
        },
      },
      ...(pluginItems.length > 0
        ? pluginItems
        : [{ id: 'no-plugins', name: 'No plugins found.', searchable: false } satisfies SettingGroupItem]),
    ];

    return [
      {
        type: 'group',
        id: 'popup',
        heading: 'Popup',
        cls: 'plugin-toggle-settings-block',
        items: [
          {
            name: 'Show settings row',
            desc: 'Show a row with a button that opens this plugin\'s settings at the bottom of the popup.',
            control: { type: 'toggle', key: 'showSettingsRow' },
          },
          {
            name: 'Popup scale',
            desc: 'Scale of the plugin toggle popup.',
            control: { type: 'slider', key: 'popupScale', min: 0.75, max: 1.5, step: 0.05 },
          },
        ],
      },
      {
        type: 'group',
        id: 'plugins',
        heading: 'Plugins',
        items: pluginListItems,
      },
    ];
  }

  getControlValue(key: string): unknown {
    return (this.plugin.settings as unknown as Record<string, unknown>)[key];
  }

  async setControlValue(key: string, value: unknown): Promise<void> {
    (this.plugin.settings as unknown as Record<string, unknown>)[key] = value;
    await this.plugin.saveSettings();
  }

  private renderPluginRow(setting: Setting, id: string): void {
    const app = this.plugin.appInternal;
    const manifest = app.plugins.manifests[id];
    const isEnabled = app.plugins.enabledPlugins.has(id);

    setting.nameEl.empty();
    setting.nameEl.createEl('a', {
      text: manifest?.name || id,
      href: `obsidian://show-plugin?id=${id}`,
    });

    setting.settingEl.addClass(isEnabled ? 'plugin-toggle-enabled' : 'plugin-toggle-disabled');

    const indicator = setting.settingEl.createSpan({ cls: 'plugin-toggle-indicator' });
    setting.settingEl.prepend(indicator);

    const gearIcon = setting.controlEl.createSpan({ cls: 'plugin-toggle-gear' });
    setIcon(gearIcon, 'settings');
    gearIcon.setAttribute('aria-label', 'Plugin settings');
    gearIcon.addEventListener('click', () => {
      app.setting.openTabById(id);
    });

    setting.addToggle((toggle) =>
      toggle
        .setValue(this.plugin.settings.managedPlugins[id]?.toggle ?? false)
        .onChange(async (value) => {
          const existing = this.plugin.settings.managedPlugins[id];
          this.plugin.settings.managedPlugins[id] = {
            toggle: value,
            hotkeys: existing?.hotkeys || [],
          };
          await this.plugin.saveSettings();
        }),
    );
  }
}
