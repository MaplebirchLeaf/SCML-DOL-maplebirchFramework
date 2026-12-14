import dol from '../../host/DoL';
import type NPCManager from '../NPC';
import type { NPCBase, PronounCode } from '../NPC';

type Ancestor = { name: string; parent: Ancestor | null };

export class Profile {
  private static readonly labels = {
    CN: { name: '姓名', gender: '性别', age: '年龄', species: '种族', m: '男性', f: '女性', adult: '成年', teen: '青年', human: '人类' },
    EN: { name: 'Name', gender: 'Gender', age: 'Age', species: 'Species', m: 'Male', f: 'Female', adult: 'Adult', teen: 'Teen', human: 'Human' }
  } as const;

  public readonly name: string;
  public readonly pronoun?: PronounCode | 'none';
  public readonly age?: number | 'adult' | 'teen';
  public readonly type: string;

  public constructor(manager: NPCManager, npc: NPCBase, name?: string) {
    if (!name && npc.name_known && npc.fullDescription && dol.characters.npc[npc.fullDescription]) name = npc.fullDescription;
    const known = name ? dol.characters.npc[name] : undefined;
    this.name = name ? manager.core.auto(name) : (npc.name_known && npc.name) || npc.description || npc.type!;
    this.pronoun = npc.pronoun || known?.pronoun;
    const age = npc.age || known?.age || 0;
    if (age > 0) this.age = age;
    else if (npc.adult) this.age = 'adult';
    else if (npc.teen) this.age = 'teen';
    this.type = npc.type!;
  }

  public static wrapNames(manager: NPCManager): void {
    const { tool } = manager.core;
    for (const name of ['person', 'persons', 'combatperson', 'combatpersons', 'combatPerson', 'combatPersons']) {
      tool.macro.wrap(
        name,
        function (next) {
          const npc = dol.variables.NPCList[dol.variables.index];
          if (!npc?.type) return next();
          for (let parent = this.parent as Ancestor | null; parent; parent = parent.parent) {
            if (['link', 'button', 'lanLink', 'lanButton', 'silently'].includes(parent.name)) return next();
          }
          if (this.output instanceof HTMLElement && this.output.closest('a, button, label, [role="link"], [role="button"]')) return next();
          const before = this.output.lastChild;
          const result = next();
          const text = this.output.lastChild;
          if (text instanceof Text && text.previousSibling === before && text.data.trim()) {
            const person = $('<span aria-haspopup="dialog"></span>').text(text.data);
            person.ariaClick(() => tool.overlay.replace('maplebirch-person', { width: '18rem', content: new Profile(manager, npc).render(manager) }));
            text.replaceWith(person[0]);
          }
          return result;
        },
        ':storyinit'
      );
    }
  }

  private render(manager: NPCManager): HTMLElement {
    const { core } = manager;
    const text = Profile.labels[core.services.translator.language];
    const gender = this.pronoun === 'm' || this.pronoun === 'f' ? text[this.pronoun] : undefined;
    const age = typeof this.age === 'string' ? text[this.age] : this.age;
    const species = manager.types.get(this.type)?.name ?? (this.type === 'human' ? text.human : this.type);
    const rows = [
      [text.name, this.name, 'gold'],
      [text.gender, gender, this.pronoun === 'm' ? 'blue' : 'pink'],
      [text.age, age, 'green'],
      [text.species, core.auto(species), 'lblue']
    ] as const;
    const panel = document.createElement('div');
    panel.className = 'd-flex justify-content-center';
    const list = document.createElement('div');
    for (const [label, value, color] of rows) {
      const detail = document.createElement('span');
      if (value != null) detail.className = color;
      detail.textContent = String(value ?? '—');
      list.append(label, '-', detail, document.createElement('br'));
    }
    panel.append(list);
    return panel;
  }
}
