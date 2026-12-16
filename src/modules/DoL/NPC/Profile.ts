import dol from '../Host';
import type NPCManager from '../NPC';
import type { NPCBase, PronounCode } from '../NPC';

type Ancestor = { name: string; parent: Ancestor | null };

export class Profile {
  public readonly name: string;
  public readonly known: boolean;
  public readonly child: boolean = false;
  public readonly lover: boolean;
  public readonly pronoun?: PronounCode | 'none';
  public readonly age?: number | 'adult' | 'teen';
  public readonly type: string;

  public constructor(manager: NPCManager, npc: NPCBase, name?: string) {
    const vars = dol.variables;
    const slot = vars.NPCList.indexOf(npc);
    const named = name ?? npc.nam ?? (slot < 0 ? undefined : vars.npc?.[vars.npcrow?.indexOf(slot)]);
    const record = named ? dol.characters.npc[named] : undefined;
    const masked = slot >= 0 && (named === 'Ivory Wraith' || npc.description === 'pale figure');
    this.known = !!(name || (!masked && npc.name_known && (named || npc.name)));
    const description = named || masked ? npc.description || record?.title : npc.fullDescription || npc.description;
    this.name = this.known ? manager.core.auto(named || npc.name!) : description || npc.type!;
    this.pronoun = npc.pronoun || record?.pronoun;
    const age = npc.age || record?.age;
    if (age && age > 0) this.age = age;
    else if (npc.adult || record?.adult) this.age = 'adult';
    else if (npc.teen || record?.teen) this.age = 'teen';
    this.type = npc.type!;
    this.lover = this.known && !!named && isLoveInterest(named);
    const child = npc.childId == null ? undefined : vars.childRecords?.[npc.childId];
    if (child?.bornDate != null && child.awareOfChild.includes('pc')) {
      const parents = vars.pregnancies?.[child.pregnancyId];
      this.child = child.coParents.includes('pc') || parents?.carrier === 'pc' || (parents?.donor === 'pc' && parents.awareOfDonor.includes('pc'));
    }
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
            const profile = new Profile(manager, npc);
            const person = $('<span aria-haspopup="dialog"></span>').text(text.data);
            person.ariaClick(() => tool.overlay.replace('maplebirch-person', { width: '18rem', content: profile.render(manager) }));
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
    const text = (key: string) => core.t('npc.' + key);
    const gender = this.pronoun === 'm' ? 'male' : this.pronoun === 'f' ? 'female' : undefined;
    const age = typeof this.age === 'number' ? text('years').replace('{age}', String(this.age)) : this.age && text(this.age);
    const species = manager.types.get(this.type)?.name ?? this.type;
    const rows = [
      [this.known ? 'name' : 'description', this.name],
      ['gender', gender && text(gender).convert('title')],
      ['age', age],
      ['species', species === 'human' ? text('human') : core.auto(species)],
      ['child', text(this.child ? 'yes' : 'no')],
      ['lover', text(this.lover ? 'yes' : 'no')]
    ] as const;
    const panel = document.createElement('div');
    panel.className = 'd-flex justify-content-center';
    const table = document.createElement('table');
    for (const [label, value] of rows) {
      if (!value) continue;
      const row = table.insertRow();
      const header = document.createElement('th');
      header.scope = 'row';
      header.textContent = text(label);
      row.append(header);
      const cell = row.insertCell();
      if (row.rowIndex === 0) cell.className = 'gold';
      cell.textContent = value;
    }
    panel.append(table);
    return panel;
  }
}
