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
  public readonly birth?: DateTime;
  public readonly birthday: boolean = false;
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
    const child = npc.childId == null ? undefined : vars.childRecords?.[npc.childId];
    const knownChild = child?.bornDate != null && child.awareOfChild.includes('pc');
    const birth = npc.birth ?? record?.birth ?? (knownChild ? child.bornDate : undefined);
    const age = npc.age || record?.age;
    if (birth != null && Number.isInteger(birth) && birth >= DateTime.MIN_DATE.timeStamp && birth <= Time.date.timeStamp) {
      const today = Time.date;
      this.birth = new DateTime(birth);
      const years = DateTime.toSerialYear(today.year) - DateTime.toSerialYear(this.birth.year);
      const anniversary = new DateTime(this.birth).addYears(years);
      this.birthday = today.month === anniversary.month && today.day === anniversary.day;
      this.age = years - Number(today.month < anniversary.month || (today.month === anniversary.month && today.day < anniversary.day));
    } else if (age && age > 0) this.age = age;
    else if (npc.adult || record?.adult) this.age = 'adult';
    else if (npc.teen || record?.teen) this.age = 'teen';
    this.type = npc.type!;
    this.lover = this.known && !!named && isLoveInterest(named);
    if (knownChild) {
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
          if (this.output instanceof HTMLElement && this.output.closest('a, button, label, [tooltip], [role="link"], [role="button"]')) return next();
          const before = this.output.lastChild;
          const result = next();
          const text = this.output.lastChild;
          if (text instanceof Text && text.previousSibling === before && text.data.trim()) {
            const profile = new Profile(manager, npc);
            const label = profile.known ? profile.name : text.data.trim().replace(/(?:'s|’s|的)$/, '');
            const person = $('<span class="tooltip-anchor" tabindex="0"></span>').text(text.data);
            person.tooltip({ position: 'bottom' });
            person.data('tooltip-settings').message = () => profile.render(manager, label);
            person.on('focus click', () => person.tooltip('show'));
            person.on('blur', () => person.tooltip('hide'));
            person.on('keydown', event => {
              if (event.key === 'Escape') person.tooltip('hide');
            });
            text.replaceWith(person[0]);
          }
          return result;
        },
        ':storyinit'
      );
    }
  }

  private render(manager: NPCManager, caption: string): HTMLTableElement {
    const { core } = manager;
    const text = (key: string) => core.t('npc.' + key);
    const male = this.pronoun === 'm';
    const gender = male || this.pronoun === 'f' ? text(male ? 'male' : 'female').convert('title') : undefined;
    const age = typeof this.age === 'number' ? text('years').replace('{age}', String(this.age)) : this.age && text(this.age);
    const birthday = this.known && this.birth && text('date').replace('{month}', String(this.birth.month)).replace('{day}', String(this.birth.day));
    const teen = typeof this.age === 'number' ? this.age < 18 : this.age === 'teen';
    const species = manager.types.get(this.type)?.name ?? this.type;
    const rows = [
      [this.known ? 'name' : 'description', caption, 'gold'],
      ['gender', gender, male ? 'blue' : 'pink'],
      ['age', age, teen ? 'light-green' : 'green'],
      ['birth', birthday, 'lblue'],
      ['species', species === 'human' ? text('human') : core.auto(species), 'brat'],
      ['child', text(this.child ? 'yes' : 'no'), this.child && 'teal'],
      ['lover', text(this.lover ? 'yes' : 'no'), this.lover && 'lewd']
    ] as const;
    const table = document.createElement('table');
    for (const [label, value, colour] of rows) {
      if (!value) continue;
      const row = table.insertRow();
      const header = document.createElement('th');
      header.scope = 'row';
      header.textContent = text(label) + '\u2003';
      row.append(header);
      const cell = row.insertCell();
      if (colour) cell.className = colour;
      cell.textContent = value;
    }
    return table;
  }
}
