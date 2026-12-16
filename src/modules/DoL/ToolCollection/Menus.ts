import type { MaplebirchCore } from '../../../core';
import dol from '../Host';

class Menus {
  public constructor(private readonly core: MaplebirchCore) {}

  public install(): void {
    const { macro } = this.core.tool;
    const chinese = this.core.modUtils.getModListNameNoAlias().includes('ModI18N');
    const formats = {
      'en-GB': chinese ? '英(日/月/年)' : 'GB(dd/mm/yyyy)',
      'en-US': chinese ? '美(月/日/年)' : 'US(mm/dd/yyyy)',
      'zh-CN': chinese ? '中(年/月/日)' : 'CN(yyyy/mm/dd)'
    };
    const menus = [
      ['titleOptions', 'mod settings', 'Options'],
      ['titleCheats', 'mod cheats', 'Cheats'],
      ['titleStats', 'mod statistics', 'Statistics']
    ];
    if (this.core.tool.zone.data.CloudSave) menus.push(['titleSaves', 'cloud save', 'CloudSave']);
    for (const [title, label, zone] of menus) {
      macro.after(title, function () {
        const tabs = this.output.querySelector('#overlayTabs');
        if (!tabs) return;
        const cheats = zone === 'Cheats';
        const target = cheats ? '#cheatsShown' : '#customOverlayContent';
        const scroll = cheats ? '<<run $("#customOverlayContent").scrollTop(0)>>' : '';
        $(tabs).wiki(`<<lanButton "${label}" "title">><<toggleTab>><<replace ${target}>><<maplebirch${zone}>><</replace>>${scroll}<</lanButton>>`);
      });
    }
    macro.after('optionsgeneral', function () {
      for (const [locale, label] of Object.entries(formats)) {
        const text = this.output.querySelector(`label.${locale}`)?.lastChild;
        if (text?.nodeType === Node.TEXT_NODE) text.textContent = ' ' + label;
      }
    });
    macro.after('optionsinformation', function () {
      $(this.output).wiki('<<maplebirchInformation>>');
    });
    $(document).on(
      'change',
      [
        'select[name="lanListbox-optionsmaplebirchnpcsidebarnnpc"]',
        'select[name="lanListbox-optionsmaplebirchcharactercharartselect"]',
        'select[name="lanListbox-optionsmaplebirchcharactercloseupselect"]'
      ].join(', '),
      () => this.refresh()
    );
    const { core } = this;
    macro.after('npcSettingsMenu', function () {
      const menu = $(this.output);
      menu.find('#listbox--npcid option').text((_, name) => core.auto(name));
      const skin = menu.find('#npcSkinToneSetting');
      skin.wiki('<<maplebirchNPCSkin>>');
      skin.parent().wiki('<<maplebirchNPCAppearance>>');
      if (dol.variables.debug) {
        const colours = menu.children('.settingsToggleItemWide').has('input[name$="haircolour"], input[name$="eyecolour"]');
        const br = colours.first().prev('br');
        br[0]?.previousSibling?.remove();
        br.remove();
        colours.remove();
      }
    });
    $(document).on('change', 'select.maplebirch-npc-model-primary, select.maplebirch-npc-model-secondary', event => {
      const select = event.currentTarget as HTMLSelectElement;
      const sidebar = dol.variables.options.maplebirch.npcsidebar;
      if (sidebar.primary_npc && sidebar.primary_npc === sidebar.secondary_npc) {
        const primaryChanged = select.classList.contains('maplebirch-npc-model-primary');
        if (primaryChanged) sidebar.secondary_npc = '';
        else sidebar.primary_npc = '';
        const previous = document.querySelector<HTMLSelectElement>(primaryChanged ? 'select.maplebirch-npc-model-secondary' : 'select.maplebirch-npc-model-primary');
        if (previous) previous.selectedIndex = 0;
      }
      this.sidebar();
    });
    $(document).on('change', 'input[id^="checkbox-optionsmaplebirchnpcsidebar"]', () => this.sidebar());
    $(document).on('change', 'input[name*="optionsmaplebirchcharacterpet"]', () => this.pet());
    $(document).on('change', 'input[name*="optionsmaplebirchpetlocked"]', () => {
      if (!this.ready) return;
      this.pet();
      try {
        this.core.npc.Sidebar.pet.sync();
      } catch (error) {
        this.report('NPC pet canvas update error:', error);
      }
    });
  }

  private get ready(): boolean {
    return this.core.services.modules.initPhase.preInitCompleted;
  }

  private report(message: string, error: unknown): void {
    this.core.infra.diagnostics.write(message, 'ERROR', 'options', error);
  }

  private refresh(): void {
    if (!this.ready) return;
    try {
      $.wiki('<<replace #customOverlayContent>><<maplebirchOptions>><</replace>>');
    } catch (error) {
      this.report('选项界面刷新错误:', error);
    }
  }

  private sidebar(): void {
    if (!this.ready) return;
    try {
      $.wiki('<<updatesidebarimg>>');
    } catch (error) {
      this.report('Sidebar canvas update error:', error);
    }
  }

  private pet(): void {
    if (!this.ready) return;
    try {
      this.core.char.pet.sync();
    } catch (error) {
      this.report('Pet canvas update error:', error);
    }
  }
}

export default Menus;
