import { App, PluginSettingTab, Setting, setIcon } from 'obsidian';
import type PluginTogglePlugin from './main';
import type { AppWithInternals } from './types';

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

  display(): void {
    const { containerEl } = this;
    containerEl.empty();

    containerEl.createEl('p', {
      text: 'Select plugins that will appear in the quick toggle popup. Only checked plugins are shown in the status bar overlay.',
      cls: 'plugin-toggle-settings-desc',
    });

    const ownSettings = containerEl.createDiv({ cls: 'plugin-toggle-settings-block' });
    ownSettings.createDiv({ text: 'Popup', cls: 'plugin-toggle-settings-block-title' });

    new Setting(ownSettings)
      .setName('Show settings row')
      .setDesc('Show a row with a button that opens this plugin\'s settings at the bottom of the popup.')
      .addToggle((toggle) =>
        toggle
          .setValue(this.plugin.settings.showSettingsRow)
          .onChange(async (value) => {
            this.plugin.settings.showSettingsRow = value;
            await this.plugin.saveSettings();
          }),
      );

    new Setting(ownSettings)
      .setName('Popup scale')
      .setDesc('Scale of the plugin toggle popup.')
      .addSlider((slider) =>
        slider
          .setLimits(0.75, 1.5, 0.05)
          .setValue(this.plugin.settings.popupScale)
          .setDynamicTooltip()
          .onChange(async (value) => {
            this.plugin.settings.popupScale = value;
            await this.plugin.saveSettings();
          }),
      );

    const app = this.app as AppWithInternals;
    const manifests = app.plugins.manifests;
    const enabledPlugins = app.plugins.enabledPlugins;

    Object.entries(manifests)
      .sort(([, a], [, b]) => a.name.localeCompare(b.name))
      .forEach(([id, manifest]) => {
        const isEnabled = enabledPlugins.has(id);

        const setting = new Setting(containerEl)
          .setDesc(manifest.description || '');

        setting.nameEl.empty();
        setting.nameEl.createEl('a', {
          text: manifest.name || id,
          href: `obsidian://show-plugin?id=${id}`,
        });

        if (isEnabled) {
          setting.settingEl.addClass('plugin-toggle-enabled');
        } else {
          setting.settingEl.addClass('plugin-toggle-disabled');
        }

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
      });
  }
}
