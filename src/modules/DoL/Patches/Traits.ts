import { clone } from '../../../utils/object';
import dol from '../../../host/DoL';

export interface TraitCategory {
  title: string;
  traits: Trait[];
}

interface Trait {
  name: string | (() => string);
  colour: string;
  has: boolean;
  text: string;
}

export interface TraitConfig {
  title: string;
  name: string | (() => string);
  replace?: string | RegExp;
  colour: string | (() => string);
  has: boolean | (() => boolean);
  text: string | (() => string);
}

export const traitsData: TraitConfig[] = [];

class Traits {
  private static value<T>(input: T | (() => T) | undefined, fallback: T): T {
    return typeof input === 'function' ? (input as () => T)() : (input ?? fallback);
  }

  public static add(...traits: Partial<TraitConfig>[]): void {
    for (const trait of traits) {
      if (!trait?.title || !trait.name) continue;
      const next: TraitConfig = {
        title: trait.title,
        name: trait.name,
        replace: trait.replace,
        colour: trait.colour ?? '',
        has: trait.has ?? false,
        text: trait.text ?? ''
      };
      const index = traitsData.findIndex(item => item.title === trait.title && item.name === trait.name);
      if (index >= 0) {
        traitsData[index] = next;
      } else {
        traitsData.push(next);
      }
    }
  }

  public static inject(data: TraitCategory[], translate: (text: string) => string): TraitCategory[] {
    const result: TraitCategory[] = clone(data);
    const categories = new Map<string, Trait[]>();
    for (const category of result) {
      category.title = translate(category.title);
      categories.set(category.title, (category.traits ??= []));
    }
    for (const trait of traitsData) {
      const title = translate(trait.title);
      const item = {
        name: Traits.value(trait.name, ''),
        colour: Traits.value(trait.colour, ''),
        has: Traits.value(trait.has, false),
        text: Traits.value(trait.text, '')
      };
      if (!item.name) continue;
      let entries = categories.get(title);
      if (!entries) {
        entries = [];
        result.push({ title, traits: entries });
        categories.set(title, entries);
      }
      const replace = trait.replace ?? item.name;
      const index = entries.findIndex(existing => {
        if (typeof existing.name === 'function' && !existing.has) return false;
        const name = typeof existing.name === 'function' ? existing.name() : existing.name;
        return name === item.name || (typeof replace === 'string' ? name === replace : name.search(replace) !== -1);
      });
      if (index < 0) entries.push(item);
      else entries[index] = item;
    }

    return (dol.temporary.traitLists = result);
  }
}

export default Traits;
