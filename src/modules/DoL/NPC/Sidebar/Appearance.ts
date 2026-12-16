import { strFromU8, strToU8, unzipSync, zipSync } from 'fflate';
import type { FaceImage } from '../../Character/Canvas/Face';
import dol from '../../Host';
import maplebirch from '../../../../core';
import { isRecord } from '../../../../utils/object';
import Portraits from './Portraits';

type Check = (value: any) => boolean;

export default class Appearance {
  private static readonly parse = JSON.parse.bind(JSON);
  private static readonly flag: Check = value => typeof value === 'boolean';
  private static readonly position: Check = value => value === 'front' || value === 'back';
  private static readonly horizontal: Check = value => Number.isInteger(value) && value >= -96 && value <= 96;
  private static readonly vertical: Check = value => Number.isInteger(value) && value >= -62 && value <= 46;
  private static readonly lengthCheck: Check = value => Number.isFinite(value) && value >= 0 && value <= 1000;
  private static readonly named: Check = value => value === '' || dol.setup.NPCNameList.includes(value);

  public static readonly hairAliases = new Map([
    ['mousy', 'softbrown'],
    ['chestnut', 'copperbrown']
  ]);

  public static colours(kind: 'hair' | 'eyes' | 'lipstick' | 'eyeshadow' | 'mascara' | 'blusher', current?: string | number) {
    const { colours } = dol.setup;
    const palette = kind === 'blusher' ? { 'rosy pink': colours.blusher[0] } : colours[kind + '_map'];
    const keys = Object.keys(palette).filter(key => key !== 'random' && !key.startsWith('colorWheelTemporary') && !key.endsWith(' possessed'));
    const hair = kind === 'hair';
    if (hair) keys.push(...Appearance.hairAliases.keys());
    const choices = new Map<string, { key: string | number; name: string; css: string }>();
    if ((hair || kind === 'eyes') && current != null && !keys.includes(String(current))) {
      choices.set('default', { key: current, name: String(current || maplebirch.t('colour.default')), css: '' });
    }
    for (const key of keys) {
      const entry = palette[hair ? (Appearance.hairAliases.get(key) ?? key) : key];
      const colour = kind === 'mascara' ? entry.csstext : key;
      if (choices.has(colour) && current !== key) continue;
      const label = maplebirch.t('colour.' + colour);
      const name = label.startsWith('[') ? (entry.name_cap ?? key) : label;
      const css = hair || kind === 'eyes' ? entry.csstext : kind + '-' + key.replaceAll(' ', '-');
      choices.set(colour, { key, name, css });
    }
    return [...choices.values()];
  }

  private static readonly settings: Record<string, Check> = {
    show: Appearance.flag,
    model: Appearance.flag,
    second_model: Appearance.flag,
    position: Appearance.position,
    dxfn: Appearance.horizontal,
    previous_dx: Appearance.horizontal,
    dyfn: Appearance.vertical,
    previous_dy: Appearance.vertical,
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
    hairColour: value => value === 0 || (typeof value === 'string' && (Appearance.hairAliases.has(value) || Object.hasOwn(dol.setup.colours.hair_map, value))),
    eyeColour: value => value === 0 || (typeof value === 'string' && Object.hasOwn(dol.setup.colours.eyes_map, value))
  };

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

  private static prepare(text: string, files: FaceImage[] = []) {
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
    const clean = Appearance.pick(settings, Appearance.settings);
    if (Object.keys(clean).length !== Object.keys(Appearance.settings).length || Object.keys(clean).length !== Object.keys(settings).length) throw new Error('Invalid portrait settings');
    for (const [name, key] of Object.entries(display)) {
      if (!Appearance.validPortrait(name, key)) throw new Error('Unknown portrait: ' + name);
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

  public static download(): void {
    const vars = dol.variables;
    const text = Appearance.export();
    const images = maplebirch.char.canvas.face.pictures([vars, ...vars.NPCName]);
    if (!Object.keys(images).length) {
      saveAs(new Blob([text], { type: 'application/json' }), 'maplebirch-appearance.json');
      return;
    }
    const zip = zipSync({ 'appearance.json': strToU8(text), ...images }, { level: 0 });
    saveAs(new Blob([zip], { type: 'application/zip' }), 'maplebirch-appearance.zip');
  }

  public static async load(file: File): Promise<void> {
    if (!file.name.toLowerCase().endsWith('.zip')) return Appearance.import(await file.text());
    const face = maplebirch.char.canvas.face;
    let total = 0;
    const entries = unzipSync(new Uint8Array(await file.arrayBuffer()), {
      filter: entry => {
        if (entry.name !== 'appearance.json' && !face.accepts(entry.name)) return false;
        total += entry.originalSize;
        if (total > 32 * 1024 * 1024) throw new Error('Face pack too large');
        return true;
      }
    });
    const files: FaceImage[] = [];
    for (const [path, bytes] of Object.entries(entries)) {
      if (path === 'appearance.json') continue;
      const header = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
      if (header.getUint32(0) !== 0x89504e47 || header.getUint32(4) !== 0x0d0a1a0a || header.getUint32(16) * header.getUint32(20) > 16777216) throw new Error('Invalid face PNG');
      const image = new Blob([bytes], { type: 'image/png' });
      (await createImageBitmap(image)).close();
      files.push({ path, image: bytes });
    }
    const apply = entries['appearance.json'] && Appearance.prepare(strFromU8(entries['appearance.json']), files);
    if (!files.length && !apply) throw new Error('No appearance data');
    if (files.length) await face.install(files);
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

  private static validPortrait(name: string, key: unknown): boolean {
    return dol.setup.NPCNameList.includes(name) && (key === 'none' || Portraits.choices(name).includes(key as string));
  }
}
