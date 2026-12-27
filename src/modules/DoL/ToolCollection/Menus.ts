import type { MaplebirchCore } from '../../../core';
import dol from '../Host';

class Menus {
  public constructor(private readonly core: MaplebirchCore) {}

  public install(formats: Record<string, string>): void {
    const { core } = this;
    const { macro } = core.tool;
    const menus = [
      ['titleOptions', 'mod settings', 'Options'],
      ['titleCheats', 'mod cheats', 'Cheats'],
      ['titleStats', 'mod statistics', 'Statistics']
    ];
    if (core.tool.zone.data.CloudSave) menus.push(['titleSaves', 'cloud save', 'CloudSave']);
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
    core.on(':options', () => $.wiki('<<updatesidebarimg>>'));
    macro.after('maplebirchOptions', function () {
      const panel = $(this.output).find('#maplebirch-options');
      panel.on('change', 'input[type="checkbox"], select', event => {
        const control = event.currentTarget as HTMLInputElement | HTMLSelectElement;
        const { pet, slot } = control.closest('label')?.dataset ?? {};
        if (pet) {
          core.char.pet.sync();
          if (pet === 'lock') core.npc.Sidebar.pet.sync();
          return;
        }
        if (slot) {
          const sidebar = dol.variables.options.maplebirch.npcsidebar;
          if (sidebar.primary_npc && sidebar.primary_npc === sidebar.secondary_npc) {
            const other = slot === 'primary' ? 'secondary' : 'primary';
            sidebar[`${other}_npc`] = '';
            panel.find(`[data-slot="${other}"] select`).prop('selectedIndex', 0);
          }
        } else if (control instanceof HTMLSelectElement) {
          $.wiki('<<replace #customOverlayContent>><<maplebirchOptions>><</replace>>');
          return;
        }
        $.wiki('<<updatesidebarimg>>');
      });
    });
  }
}

export default Menus;
