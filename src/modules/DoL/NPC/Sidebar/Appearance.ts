import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import Hair from '../../Character/Canvas/Hair';
import type { CanvasImage } from '../../Character/Canvas';
import dol from '../../Host';
import maplebirch from '../../../../core';
import { isRecord } from '../../../../utils/object';
import Portraits from './Portraits';
import type { NPCBase, NPCData } from '../../NPC';

type Check = (value: any) => boolean;

export default class Appearance {
  public static readonly mask = Object.freeze({ mask: 30, rotation: 0 });
  public static readonly offsets = Object.freeze({ dxfn: -48, dyfn: -8, previous_dx: -36, previous_dy: -8 });

  public static readonly defaults = Object.freeze({
    skinTone: '',
    skinShade: 'light',
    faceFreckles: false,
    bodyFreckles: 'none',
    facestyle: 'default',
    facevariant: 'default',
    blush: 0,
    tears: 0,
    lipstick_colour: '',
    eyeshadow_colour: '',
    mascara_colour: '',
    blusher_colour: '',
    ears_position: 'back',
    hair_position: 'back',
    hair_sides_length: 200,
    hair_fringe_length: 200
  });

  private static readonly defaultEntries = Object.entries(Appearance.defaults);

  public static fill(npc: NPCData): void {
    for (const [field, value] of Appearance.defaultEntries) npc[field] ??= value;
    if (!npc.hair_side_type || !npc.hair_fringe_type) {
      Object.assign(npc, Appearance.styles(npc, maplebirch.tool.rand.seedOf(npc.nam)));
    }
  }

  public static seed(npc: NPCBase, slot?: number, named?: string): number {
    if (named) return maplebirch.tool.rand.seedOf(named);
    if (npc.portraitSeed != null) return npc.portraitSeed;
    const key = npc.per ? 'per:' + npc.per : ['slot:' + slot, npc.name, npc.fullDescription, npc.type].join('|');
    return maplebirch.tool.rand.seedOf(key);
  }

  private static sample(seed: number, part: string, keys: string[]) {
    const { rand } = maplebirch.tool;
    return rand.create({ seed: rand.seedOf(seed + part) }).pick(keys);
  }

  public static styles(npc: NPCBase, seed: number) {
    const pick = (part: 'sides' | 'fringe') => {
      const keys = dol.setup.hairstyles[part].map((style: { variable: string }) => style.variable);
      return Appearance.sample(seed, part, keys.sort()) ?? 'default';
    };
    return {
      hair_side_type: npc.hair_side_type || pick('sides'),
      hair_fringe_type: npc.hair_fringe_type || pick('fringe')
    };
  }

  public static resolve(npc: NPCBase, seed: number) {
    const colour = (kind: 'hair' | 'eyes', current?: string) => (current && current !== 'random' ? current : Appearance.sample(seed, kind, maplebirch.char.naturalColours(kind)));
    return {
      ...Appearance.styles(npc, seed),
      hair_position: npc.hair_position || Appearance.defaults.hair_position,
      hair_sides_length: npc.hair_sides_length ?? hairLengthStringToNumber(Appearance.sample(seed, 'length', ['short', 'shoulder', 'chest'])!),
      hair_fringe_length: npc.hair_fringe_length ?? Appearance.defaults.hair_fringe_length,
      eyeColour: colour('eyes', npc.eyeColour),
      hairColour: colour('hair', npc.hairColour)
    };
  }

  private static readonly parse = JSON.parse.bind(JSON);
  private static readonly flag: Check = value => typeof value === 'boolean';
  private static readonly position: Check = value => value === 'front' || value === 'back';
  private static readonly horizontal: Check = value => Number.isInteger(value) && value >= -96 && value <= 96;
  private static readonly vertical: Check = value => Number.isInteger(value) && value >= -62 && value <= 46;
  private static readonly lengthCheck: Check = value => Number.isFinite(value) && value >= 0 && value <= 1000;
  private static readonly named: Check = value => value === '' || dol.setup.NPCNameList.includes(value);

  private static readonly settings: Record<string, Check> = {
    show: Appearance.flag,
    model: Appearance.flag,
    second_model: Appearance.flag,
    position: Appearance.position,
    dxfn: Appearance.horizontal,
    previous_dx: Appearance.horizontal,
    dyfn: Appearance.vertical,
    previous_dy: Appearance.vertical,
    primary_flip: Appearance.flag,
    secondary_flip: Appearance.flag,
    primary_npc: Appearance.named,
    secondary_npc: Appearance.named,
    mask: value => Number.isInteger(value) && Math.abs(value) <= 128,
    rotation: value => Number.isInteger(value) && Math.abs(value) <= 90
  };

  private static readonly traits: Record<string, Check> = {
    skinTone: value => ['', 'r', 'g', 'y', 'b'].includes(value),
    skinShade: value => ['light', 'medium', 'dark', 'gyaru'].includes(value),
    faceFreckles: Appearance.flag,
    blush: value => Number.isInteger(value) && value >= 0 && value <= 5,
    tears: value => Number.isInteger(value) && value >= 0 && value <= 4,
    lipstick_colour: value => value === '' || (typeof value === 'string' && Object.hasOwn(dol.setup.colours.lipstick_map, value)),
    eyeshadow_colour: value => value === '' || (typeof value === 'string' && Object.hasOwn(dol.setup.colours.eyeshadow_map, value)),
    mascara_colour: value => value === '' || (typeof value === 'string' && Object.hasOwn(dol.setup.colours.mascara_map, value)),
    blusher_colour: value => value === '' || value === 'rosy pink',
    bodyFreckles: value => ['none', 'upper', 'full'].includes(value),
    ears_position: Appearance.position,
    facestyle: value => typeof value === 'string',
    facevariant: value => typeof value === 'string',
    hair_side_type: value => dol.setup.hairstyles.sides.some((style: { variable: string }) => style.variable === value),
    hair_fringe_type: value => dol.setup.hairstyles.fringe.some((style: { variable: string }) => style.variable === value),
    hair_position: Appearance.position,
    hair_sides_length: Appearance.lengthCheck,
    hair_fringe_length: Appearance.lengthCheck,
    skincolour: value => Number.isFinite(value) && value >= 0 && value <= 100,
    hairColour: value => value === 0 || (typeof value === 'string' && (Hair.aliases.has(value) || Object.hasOwn(dol.setup.colours.hair_map, value))),
    eyeColour: value => value === 0 || (typeof value === 'string' && Object.hasOwn(dol.setup.colours.eyes_map, value))
  };

  public static readonly fields = Object.freeze(Object.keys(Appearance.traits));

  private static pick(source: Record<string, unknown>, checks: Record<string, Check>) {
    const result: Record<string, unknown> = {};
    for (const [key, check] of Object.entries(checks)) {
      const value = source[key];
      if (value !== undefined && check(value)) result[key] = value;
    }
    return result;
  }

  public static export(): string {
    const vars = dol.variables;
    const sidebar = vars.options.maplebirch.npcsidebar;
    const settings = Appearance.pick(sidebar, Appearance.settings);
    const display = Object.fromEntries(Object.entries(sidebar.display).filter(([name, key]) => Appearance.validPortrait(name, key)));
    const people = Object.fromEntries(vars.NPCName.map(npc => [npc.nam, Appearance.pick(npc, Appearance.traits)] as const).filter(([, traits]) => Object.keys(traits).length));
    const player = { facestyle: vars.facestyle, facevariant: vars.facevariant };
    return JSON.stringify({ player, settings, display, people }, null, 2);
  }

  private static prepare(text: string, files: CanvasImage[] = []) {
    const { player, settings, display, people } = Appearance.parse(text);
    const vars = dol.variables;
    const face = maplebirch.char.canvas.face;
    if (
      player !== undefined &&
      (!isRecord(player) ||
        Object.keys(player).length !== 2 ||
        typeof player.facestyle !== 'string' ||
        typeof player.facevariant !== 'string' ||
        !face.has(player.facestyle, player.facevariant, files))
    )
      throw new Error('Invalid player face');
    if (player && settings === undefined && display === undefined && people === undefined)
      return () => {
        Object.assign(vars, player);
      };
    if (!isRecord(settings) || !isRecord(display) || !isRecord(people)) throw new Error('Invalid NPC appearance');
    const input = { primary_flip: false, secondary_flip: false, ...settings };
    const clean = Appearance.pick(input, Appearance.settings);
    if (Object.keys(clean).length !== Object.keys(Appearance.settings).length || Object.keys(clean).length !== Object.keys(input).length) throw new Error('Invalid portrait settings');
    for (const [name, key] of Object.entries(display)) {
      if (!Appearance.validPortrait(name, key, files)) throw new Error('Unknown portrait: ' + name);
    }
    const changes = Object.entries(people).map(([name, fields]) => {
      const npc = vars.NPCName.find(entry => entry.nam === name);
      if (!npc || !isRecord(fields)) throw new Error('Unknown NPC: ' + name);
      const traits = Appearance.pick(fields, Appearance.traits) as Partial<typeof npc>;
      if (Object.keys(traits).length !== Object.keys(fields).length) throw new Error('Invalid appearance: ' + name);
      if (!face.has(traits.facestyle ?? npc.facestyle ?? 'default', traits.facevariant ?? npc.facevariant ?? 'default', files)) throw new Error('Unknown face variant');
      return { npc, traits };
    });
    return () => {
      if (player) Object.assign(vars, player);
      Object.assign(vars.options.maplebirch.npcsidebar, clean, { display });
      for (const { npc, traits } of changes) Object.assign(npc, traits);
    };
  }

  public static import(text: string): void {
    Appearance.prepare(text)();
  }

  public static async download(): Promise<void> {
    const vars = dol.variables;
    const { canvas } = maplebirch.char;
    const looks = [vars, ...vars.NPCName];
    const paths = [...canvas.images.keys()].filter(path => path.startsWith('img/ui/nnpc/') || canvas.face.matches(path, looks));
    const images: Record<string, Uint8Array> = { 'appearance.json': strToU8(Appearance.export()) };
    images['img/ui/nnpc/'] = new Uint8Array();
    for (const name of dol.setup.NPCNameList) {
      const folder = name.toLowerCase().replaceAll(' ', '_');
      images['img/ui/nnpc/' + folder + '/'] = new Uint8Array();
    }
    for (const { path, image } of await canvas.read(paths)) images[path] = image;
    const zip = zipSync(images, { level: 0 });
    saveAs(new Blob([zip], { type: 'application/zip' }), 'maplebirch-appearance.zip');
  }

  public static async load(file: File): Promise<void> {
    if (!file.name.toLowerCase().endsWith('.zip')) return Appearance.import(await file.text());
    const { canvas } = maplebirch.char;
    let total = 0;
    const entries = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: entry => {
        const path = entry.name;
        if (path !== 'appearance.json' && !canvas.face.accepts(path) && !Portraits.parse(path)) return false;
        total += entry.originalSize;
        if (total > 32 * 1024 * 1024) throw new Error('Appearance pack too large');
        return true;
      }
    });
    const files: CanvasImage[] = [];
    for (const [path, bytes] of Object.entries(entries)) {
      if (path === 'appearance.json') continue;
      const portrait = Portraits.parse(path);
      files.push({ path: portrait?.path ?? path, image: bytes });
    }
    const apply = entries['appearance.json'] && Appearance.prepare(strFromU8(entries['appearance.json']), files);
    if (!files.length && !apply) throw new Error('No appearance data');
    if (files.length) {
      await canvas.installImages(files);
      Portraits.index(files.map(file => file.path));
    }
    apply?.();
  }

  public static upload(): void {
    const input = document.createElement('input');
    input.type = 'file';
    input.accept = '.json,.zip';
    input.onchange = async () => {
      const file = input.files?.[0];
      if (!file) return;
      try {
        await Appearance.load(file);
      } catch (error) {
        maplebirch.npc.log('外观文件导入失败', 'WARN', error);
        return;
      }
      $.wiki('<<replace #customOverlayContent>><<maplebirchOptions>><</replace>><<updatesidebarimg>>');
    };
    input.click();
  }

  private static validPortrait(name: string, key: unknown, files: CanvasImage[] = []): boolean {
    if (!dol.setup.NPCNameList.includes(name) || typeof key !== 'string') return false;
    if (key === 'none' || Portraits.choices(name).includes(key)) return true;
    return files.some(file => {
      const entry = Portraits.parse(file.path);
      return entry?.name === name && entry.key === key;
    });
  }
}
