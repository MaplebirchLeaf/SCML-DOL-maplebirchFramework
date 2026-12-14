// ./src/compat/Plus.ts

import type Transformation from '../modules/CharacterAddon/Transformation';
import type { SuppressCondition } from '../modules/CharacterAddon/TransformationConfig';
import dol from '../host/DoL';

interface TransformationPart {
  name: string;
  tfRequired: number;
  default?: string;
  [key: string]: unknown;
}

interface SetupTransformation {
  name: string;
  readonly level: number;
  readonly build: number;
  type: 'physicalTransform' | 'specialTransform';
  parts: TransformationPart[];
  traits: TransformationPart[];
}

interface TransformationPatch {
  parts?: TransformationPart[];
  traits?: TransformationPart[];
}

export default class Plus {
  protected static setup(transformation: Transformation, id: 'DoLX' | 'DoLP'): void {
    for (const name of ['bear', 'bunny', 'waterdragon']) {
      const level = () => dol.variables[name];
      const key = name + 'build';
      transformation.animalTransforms.push({ name, level, build: () => dol.variables[key] });
      transformation.animalMacros[name] = [name + 'Transform', level];
      transformation.buildUpdaters[name] = change => (dol.variables[key] = Math.clamp(dol.variables[key] + change, 0, 100));
    }
    Object.assign(transformation.suppressConditions, this.SuppressConditions);
    transformation.hooks.setup.add(id, context => {
      context.transformations = this.merge(context.transformations);
    });
    transformation.hooks.clear.add(id, valid => this.extend(valid));
    transformation.gain = this.change;
  }

  public static readonly nnpc = {
    showfn: (options: Record<string, unknown>) => {
      if (dol.variables.options.maplebirch.npcsidebar.show) return false;
      if (dol.temporary.effects === true) return true;
      return options.show_nnpc === true;
    }
  };

  public static active(name: string, part: string): boolean {
    const value = dol.variables.transformationParts?.[name]?.[part];
    return value !== undefined && value !== 'disabled' && value !== 'hidden';
  }

  // prettier-ignore
  public static readonly PreservedTraits: readonly string[] = [
    'fangs', 'sharpEyes', 'dragonEyes', 'mateForLife', 'chase', 'flaunting',
    'preyAnimal', 'strongFeet', 'predatoryAnimal', 'tempTolerance', 'aquatic',
    'wdgrace', 'activeTF'
  ] as const;

  public static readonly SuppressConditions: Record<string, SuppressCondition[]> = {
    cat: [source => source !== 'cat', () => this.catDecay()],
    waterdragon: [source => source !== 'waterdragon', () => dol.variables.worn.earrings.variable !== 'lilacheadpiece'],
    bunny: [source => source !== 'bunny', () => dol.variables.worn.head.name !== 'carrot pin']
  };

  private static catDecay(): boolean {
    return dol.variables.worn.neck.name !== 'cat bell collar' && dol.variables.worn.head.name !== 'fish hairpin';
  }

  // Plus 对原版转化增加的 parts / traits
  public static readonly TransformationPatches: Record<string, TransformationPatch> = {
    wolf: {
      parts: [{ name: 'cheeks', tfRequired: 5, default: 'feral' }],
      traits: [
        { name: 'fangs', tfRequired: 2 },
        { name: 'predatoryAnimal', tfRequired: 6 }
      ]
    },

    cat: {
      parts: [{ name: 'heterochromia', tfRequired: 7 }],
      traits: [
        { name: 'fangs', tfRequired: 2 },
        { name: 'sharpEyes', tfRequired: 2 },
        { name: 'predatoryAnimal', tfRequired: 6 }
      ]
    },

    bird: {
      traits: [
        { name: 'sharpEyes', tfRequired: 2 },
        { name: 'mateForLife', tfRequired: 3 },
        { name: 'predatoryAnimal', tfRequired: 6 }
      ]
    },

    fox: {
      parts: [{ name: 'cheeks', tfRequired: 5 }],
      traits: [
        { name: 'fangs', tfRequired: 2 },
        { name: 'sharpEyes', tfRequired: 2 },
        { name: 'mateForLife', tfRequired: 3 },
        { name: 'chase', tfRequired: 4 },
        { name: 'predatoryAnimal', tfRequired: 6 }
      ]
    }
  };

  // Plus 新增转化
  // prettier-ignore
  public static readonly Transformations: SetupTransformation[] = [
    // 水龙转化 (Water Dragon)
    {
      name: 'waterdragon',
      get level() { return dol.variables.waterdragon; },
      get build() { return dol.variables.waterdragonbuild; },
      type: 'physicalTransform',
      parts: [
        { name: 'horns', tfRequired: 3 },
        { name: 'ears', tfRequired: 4 },
        { name: 'tail', tfRequired: 6 }
      ],
      traits: [
        { name: 'fangs', tfRequired: 2 },
        { name: 'sharpEyes', tfRequired: 2 },
        { name: 'dragonEyes', tfRequired: 2 },
        { name: 'wdgrace', tfRequired: 6 },
        { name: 'aquatic', tfRequired: 7 }
      ]
    },

    // 熊转化 (Bear)
    {
      name: 'bear',
      get level() { return dol.variables.bear; },
      get build() { return dol.variables.bearbuild; },
      type: 'physicalTransform',
      parts: [
        { name: 'ears', tfRequired: 4 },
        { name: 'plumage', tfRequired: 4 },
        { name: 'tail', tfRequired: 6 },
        {
          name: 'pubes',
          tfRequired: 6,
          get default() {
            return dol.variables.settings.pubicHairEnabled ? 'default' : 'hidden';
          }
        }
      ],
      traits: [
        { name: 'fangs', tfRequired: 2 }
      ]
    },

    // 兔转化 (Bunny)
    {
      name: 'bunny',
      get level() { return dol.variables.bunny; },
      get build() { return dol.variables.bunnybuild; },
      type: 'physicalTransform',
      parts: [
        { name: 'ears', tfRequired: 4 },
        { name: 'tail', tfRequired: 6 }
      ],
      traits: [
        { name: 'strongFeet', tfRequired: 2 },
        { name: 'preyAnimal', tfRequired: 6 }
      ]
    },

    // 大神 / 狼神转化 (Okami)
    {
      name: 'okami',
      get level() { return Plus.active('okami', 'misc') ? 1 : 0; },
      get build() { return Plus.active('okami', 'misc') ? 100 : 0; },
      type: 'specialTransform',
      parts: [
        { name: 'ears', tfRequired: 1 },
        { name: 'tail', tfRequired: 1 },
        { name: 'wings', tfRequired: 1 },
        { name: 'misc', tfRequired: 1 }
      ],
      traits: []
    },

    // 炽天使转化 (Seraphim)
    {
      name: 'seraphim',
      get level() { return Plus.active('seraphim', 'wings') ? 1 : 0; },
      get build() { return Plus.active('seraphim', 'wings') ? 100 : 0; },
      type: 'specialTransform',
      parts: [
        { name: 'wings', tfRequired: 1 },
        { name: 'plumage', tfRequired: 1 },
        { name: 'eyes', tfRequired: 1 }
      ],
      traits: []
    },

    // 天狐 / 妖狐转化 (Kitsune)
    {
      name: 'kitsune',
      get level() { return Plus.active('kitsune', 'tail') ? 1 : 0; },
      get build() { return Plus.active('kitsune', 'tail') ? 100 : 0; },
      type: 'specialTransform',
      parts: [
        { name: 'ears', tfRequired: 1 },
        { name: 'tail', tfRequired: 1 },
        { name: 'cheeks', tfRequired: 1 },
        { name: 'misc', tfRequired: 1 }
      ],
      traits: []
    }
  ];

  public static change(change: number): number {
    if (change < 1) return change;
    const level = Number(dol.variables.featsBoosts?.upgrades?.adaptiveGenes ?? 0);
    return level >= 1 ? (change * (level + 50)) / 50 : change;
  }

  public static extend(valid: { names: Set<string>; traits: Set<string> }): void {
    for (const tf of this.Transformations) valid.names.add(tf.name);
    for (const trait of this.PreservedTraits) valid.traits.add(trait);
  }

  public static merge<
    T extends {
      name?: string;
      parts?: TransformationPart[];
      traits?: TransformationPart[];
    }
  >(base: T[]): Array<T | SetupTransformation> {
    const result = base.map(tf => {
      if (!tf.name) return tf;
      const patch = this.TransformationPatches[tf.name];
      if (!patch) return tf;
      return this.mergeProperties(tf, {
        parts: this.mergeParts(tf.parts, patch.parts),
        traits: this.mergeParts(tf.traits, patch.traits)
      });
    });

    const names = new Set(result.map(tf => tf.name).filter(Boolean));
    return [...result, ...this.Transformations.filter(tf => !names.has(tf.name))];
  }

  private static mergeProperties<T extends object>(base: T, extra: object): T {
    return Object.create(Object.getPrototypeOf(base), {
      ...Object.getOwnPropertyDescriptors(base),
      ...Object.getOwnPropertyDescriptors(extra)
    }) as T;
  }

  private static mergeParts(base: TransformationPart[] = [], extra: TransformationPart[] = []): TransformationPart[] {
    const result = [...base];
    for (const part of extra) {
      const index = result.findIndex(item => item.name === part.name);
      if (index === -1) {
        result.push(part);
      } else {
        result[index] = this.mergeProperties(result[index], part);
      }
    }
    return result;
  }
}
