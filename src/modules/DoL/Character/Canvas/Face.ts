import type { CanvasImage } from '../Canvas';
import type Character from '../../Character';
import dol from '../../Host';
import ImagePacks from '../../compat/ImagePacks';

export default class Face {
  private static readonly reserved = ['aloof', 'catty', 'default', 'foxy', 'gloomy', 'sweet'];
  private readonly native = new Map<string, string>();
  private readonly assets = new Set<string>();
  public readonly styles = new Map<string, string[]>([['default', ['default']]]);

  public constructor(private readonly character: Character) {}

  public init(): void {
    const { core } = this.character;
    core.once(':addon:preload', () => ImagePacks.scan(core, mod => this.scan(mod.zip.files)));
    core.on(':language', () => this.options(), 'face style setup options');
    core.once(':storyready', () => {
      for (const [label, variant] of Object.entries(dol.setup.faceVariantOptions.default)) {
        if (typeof variant === 'string') this.native.set(variant, Face.reserved.includes(variant) ? variant : label);
      }
      this.options();
    });
    this.character.use(
      'post',
      (options, model) => {
        if (!model || !this.assets.size) return;
        const head = `img/face/${options.facestyle}/base-head.png`;
        if (model.layers.basehead && !options.mannequin && this.assets.has(head)) model.layers.basehead.src = head;
        for (const layer of model.layerList) {
          if (layer.show && typeof layer.src === 'string' && layer.src.startsWith('img/face/')) layer.src = this.source(layer.src);
        }
      },
      ['main', this.character.pet.modelName, 'npc-pet-nnpc', 'npc-pet-previous']
    );
  }

  public clear(vars: { facestyle: string; facevariant: string }): void {
    const { facestyle, facevariant } = vars;
    if (!this.styles.has(facestyle)) return;
    if (facestyle !== 'default') vars.facestyle = vars.facevariant = 'default';
    else if (facevariant && !this.native.has(facevariant) && this.styles.get(facestyle)?.includes(facevariant)) vars.facevariant = 'default';
  }

  public apply(options: { facestyle: string; facevariant: string }): void {
    if (!this.styles.has(options.facestyle)) options.facestyle = 'default';
    if (!this.styles.get(options.facestyle)?.includes(options.facevariant)) options.facevariant = 'default';
  }

  public parts(facestyle: string, facevariant: string) {
    const head = `img/face/${facestyle}/base-head.png`;
    const { mouth, brows } = dol.renderer.CanvasModels.main.layers;
    const options = { facestyle, facevariant, mouth: 'smile', brows: 'top' };
    return {
      head: this.assets.has(head) ? head : 'img/body/base-head.png',
      mouthImage: mouth.srcfn(options),
      brow: brows.srcfn(options)
    };
  }

  private source(path: string): string {
    if (!this.assets.has(path)) {
      const [style, variant] = Face.part(path);
      const native = this.native.has(variant);
      if (!this.styles.has(style) || (style === 'default' && native)) return path;
      const folder = `img/face/${style}/`;
      const fallback = path.replace(folder + variant + '/', folder + 'default/');
      if (this.assets.has(fallback)) path = fallback;
      else path = (native ? path : fallback).replace(folder, 'img/face/default/');
    }
    return this.character.canvas.source(path);
  }

  private static part(path: string) {
    const [, , style, folder, file] = path.split('/');
    const variant = file && folder !== 'blush' && folder !== 'blush-freckles' ? folder : 'default';
    return [style, variant];
  }

  public pictures(looks: { facestyle?: string; facevariant?: string }[]) {
    const images: Record<string, Uint8Array> = {};
    for (const [path, { image }] of this.character.canvas.images) {
      if (!path.startsWith('img/face/')) continue;
      const [style, variant] = Face.part(path);
      if (looks.some(look => look.facestyle === style && (variant === 'default' || look.facevariant === variant))) images[path] = image;
    }
    return images;
  }

  public accepts(path: string) {
    if (!/^img\/face\/[\p{L}\p{N}_-][\p{L}\p{N}_ -]*\/(?:[\p{L}\p{N}_-][\p{L}\p{N}_ -]*\/(?:makeup\/)?)?[a-zA-Z0-9_-]+\.png$/u.test(path)) return false;
    const [style, variant] = Face.part(path);
    if (style === 'default' && Face.reserved.includes(variant)) return false;
    if (this.assets.has(path) && !this.character.canvas.images.has(path)) return false;
    return !['masks', 'length', '__proto__', 'prototype', 'constructor'].includes(style) && !['__proto__', 'prototype', 'constructor'].includes(variant);
  }

  public has(style: string, variant: string, files: CanvasImage[] = []): boolean {
    return (
      this.styles.get(style)?.includes(variant) ||
      files.some(({ path }) => {
        if (!path.startsWith('img/face/')) return false;
        const [face, mood] = Face.part(path);
        return face === style && (variant === 'default' || mood === variant);
      })
    );
  }

  private add(style: string, variant?: string): void {
    const variants = this.styles.get(style) ?? ['default'];
    if (variant && !variants.includes(variant)) variants.push(variant);
    this.styles.set(style, variants);
  }

  public index(path: string): void {
    const [style, variant] = Face.part(path);
    if (!style || style === 'masks') return;
    this.assets.add(path);
    if (style !== 'default' || !Face.reserved.includes(variant)) this.add(style, variant);
  }

  public scan(files: Record<string, unknown>): void {
    for (const file in files) {
      if (!file.includes('face') || !file.endsWith('.png')) continue;
      const path = file.replace(/\\/g, '/').match(/(?:^|\/)(img\/face\/[^/]+\/.+)$/)?.[1];
      if (path) this.index(path);
    }
  }

  public options() {
    for (const style of Object.values(dol.setup.faceStyleOptions ?? {})) if (typeof style === 'string') this.add(style);

    for (const [style, variants] of Object.entries(dol.setup.faceVariantOptions ?? {})) {
      this.add(style);
      for (const variant of Object.values(variants as Record<string, string>)) if (typeof variant === 'string') this.add(style, variant);
    }

    const styleOptions: Record<string, string> = {};
    const variantOptions: Record<string, Record<string, string>> = {};

    for (const [style, variants] of this.styles) {
      const styleKey = style === 'default' ? 'traditional' : style;
      styleOptions[this.character.core.auto(styleKey).convert('title')] = style;
      variantOptions[style] = {};
      for (const variant of variants) {
        const variantKey = variant === 'default' ? 'gentle' : (this.native.get(variant) ?? variant);
        variantOptions[style][this.character.core.auto(variantKey).convert('title')] = variant;
      }
    }

    Object.defineProperty(styleOptions, 'length', { get: () => Object.keys(styleOptions).length });
    dol.setup.faceStyleOptions = styleOptions;
    dol.setup.faceVariantOptions = variantOptions;
  }
}
