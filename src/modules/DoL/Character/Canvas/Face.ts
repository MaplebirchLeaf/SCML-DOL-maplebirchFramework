import { bytesToBase64 } from '../../../../utils/binary';
import type Character from '../../Character';
import dol from '../../Host';

export interface FaceImage {
  path: string;
  image: Uint8Array;
}

export default class Face {
  private static readonly variants = ['aloof', 'catty', 'default', 'foxy', 'gloomy', 'sweet'];
  private readonly images = new Map<string, { image: Uint8Array; url?: string }>();
  private readonly assets = new Set<string>();
  public readonly styles = new Map<string, string[]>([['default', ['default']]]);

  public constructor(private readonly character: Character) {}

  public init(): void {
    const { core } = this.character;
    core.once(':addon:preload', () => this.preloadFaceStyles());
    core.on(':language', () => this.options(), 'face style setup options');
    core.once(':storyready', () => this.options());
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
    else if (facevariant && !Face.variants.includes(facevariant) && this.styles.get(facestyle)?.includes(facevariant)) vars.facevariant = 'default';
  }

  public apply(options: { facestyle: string; facevariant: string }): void {
    if (!this.styles.has(options.facestyle)) options.facestyle = 'default';
    if (!this.styles.get(options.facestyle)?.includes(options.facevariant)) options.facevariant = 'default';
  }

  public parts(style: string, variant: string) {
    const folder = `img/face/${style}/`;
    const head = folder + 'base-head.png';
    return {
      head: this.assets.has(head) ? head : 'img/body/base-head.png',
      mouthImage: folder + 'mouth-smile.png',
      brow: folder + variant + '/brow-top.png'
    };
  }

  public async restore(): Promise<void> {
    const files = await this.character.core.with('faces', 'readonly', tx => tx.objectStore('faces').getAll());
    this.mount(files as FaceImage[]);
  }

  private mount(files: FaceImage[]): void {
    for (const { path, image } of files) {
      const old = this.images.get(path)?.url;
      if (old) delete dol.renderer.ImageCaches[old];
      this.images.set(path, { image });
      this.index(path);
    }
  }

  private source(path: string): string {
    if (!this.assets.has(path)) {
      const [style, variant] = Face.part(path);
      const native = Face.variants.includes(variant);
      if (!this.styles.has(style) || (style === 'default' && native)) return path;
      const folder = `img/face/${style}/`;
      const fallback = path.replace(folder + variant + '/', folder + 'default/');
      if (this.assets.has(fallback)) path = fallback;
      else path = (native ? path : fallback).replace(folder, 'img/face/default/');
    }
    const file = this.images.get(path);
    if (!file) return path;
    return (file.url ??= 'data:image/png;base64,' + bytesToBase64(file.image));
  }

  private static part(path: string) {
    const [, , style, folder, file] = path.split('/');
    const variant = file && folder !== 'blush' && folder !== 'blush-freckles' ? folder : 'default';
    return [style, variant];
  }

  public async install(files: FaceImage[]): Promise<void> {
    await this.character.core.with('faces', 'readwrite', tx => Promise.all(files.map(file => tx.objectStore('faces').put(file))));
    this.mount(files);
    this.options();
  }

  public pictures(looks: { facestyle?: string; facevariant?: string }[]) {
    const images: Record<string, Uint8Array> = {};
    for (const [path, { image }] of this.images) {
      const [style, variant] = Face.part(path);
      if (looks.some(look => look.facestyle === style && (variant === 'default' || look.facevariant === variant))) images[path] = image;
    }
    return images;
  }

  public accepts(path: string) {
    if (!/^img\/face\/[\p{L}\p{N}_-][\p{L}\p{N}_ -]*\/(?:[\p{L}\p{N}_-][\p{L}\p{N}_ -]*\/(?:makeup\/)?)?[a-zA-Z0-9_-]+\.png$/u.test(path)) return false;
    const [style, variant] = Face.part(path);
    if (style === 'default' && Face.variants.includes(variant)) return false;
    if (this.assets.has(path) && !this.images.has(path)) return false;
    return !['masks', 'length', '__proto__', 'prototype', 'constructor'].includes(style) && !['__proto__', 'prototype', 'constructor'].includes(variant);
  }

  public has(style: string, variant: string, files: FaceImage[] = []): boolean {
    return (
      this.styles.get(style)?.includes(variant) ||
      files.some(({ path }) => {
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

  private index(path: string): void {
    const [style, variant] = Face.part(path);
    if (!style || style === 'masks') return;
    this.assets.add(path);
    if (style !== 'default' || !Face.variants.includes(variant)) this.add(style, variant);
  }

  private preloadFaceStyles(): void {
    const modUtils = this.character.core.modUtils;
    for (const modName of modUtils.getModListNameNoAlias()) {
      if (modName === 'ModI18N') continue;
      try {
        const files = modUtils.getModZip(modName)?.zip?.files;
        if (files) this.scan(files);
      } catch (error) {
        this.character.core.log(`读取 ${modName} 的人像文件失败`, 'WARN', error);
      }
    }
  }

  public scan(files: Record<string, unknown>): void {
    for (const file in files) {
      if (!file.includes('face') || !file.endsWith('.png')) continue;
      const path = file.replace(/\\/g, '/').match(/(?:^|\/)(img\/face\/[^/]+\/.+)$/)?.[1];
      if (path) this.index(path);
    }
  }

  private options() {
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
        const variantKey = variant === 'default' ? 'gentle' : variant;
        variantOptions[style][this.character.core.auto(variantKey).convert('title')] = variant;
      }
    }

    Object.defineProperty(styleOptions, 'length', { get: () => Object.keys(styleOptions).length });
    dol.setup.faceStyleOptions = styleOptions;
    dol.setup.faceVariantOptions = variantOptions;
  }
}
