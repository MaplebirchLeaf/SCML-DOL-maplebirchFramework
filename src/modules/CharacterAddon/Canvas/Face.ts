import type Character from '../../Character';
import dol from '../../../host/DoL';

export default class Face {
  public readonly styles = new Map<string, string[]>();

  public constructor(private readonly character: Character) {}

  public init(): void {
    const { core } = this.character;
    core.on(':language', () => this.options(), 'face style setup options');
    core.once(':storyready', () => this.options());
  }

  public apply(options: { facestyle: string; facevariant: string }): void {
    if (!this.styles.has(options.facestyle)) options.facestyle = 'default';
    if (!this.styles.get(options.facestyle)?.includes(options.facevariant)) options.facevariant = 'default';
  }

  private add(style: string, variant?: string): void {
    const variants = this.styles.get(style) ?? [];
    if (variant && !variants.includes(variant)) variants.push(variant);
    this.styles.set(style, variants);
  }

  public scan(files: Record<string, unknown>): void {
    for (const filePath of Object.keys(files)) {
      const normalized = filePath.replace(/\\/g, '/');
      const faceIndex = normalized.indexOf('img/face/');
      if (faceIndex < 0) continue;
      const imagePath = normalized.slice(faceIndex);
      const [style, variant, file] = imagePath.slice('img/face/'.length).split('/');
      if (!style || !variant || style === 'masks' || variant === 'blush' || variant === 'blush-freckles') continue;
      const native = style === 'default' && ['aloof', 'catty', 'default', 'foxy', 'gloomy', 'sweet'].includes(variant);
      this.add(style, file && !native ? variant : undefined);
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

    const label = (key: string, fallback = key) => {
      try {
        return this.character.core.auto(key) || fallback;
      } catch {
        this.character.log(`缺少语言文本: ${key}`, 'WARN');
        return fallback;
      }
    };

    for (const [style, variants] of this.styles) {
      const styleKey = style === 'default' ? 'traditional' : style;
      styleOptions[label(styleKey).convert('title')] = style;
      variantOptions[style] = {};
      for (const variant of variants) {
        const variantKey = variant === 'default' ? 'gentle' : variant;
        variantOptions[style][label(variantKey).convert('title')] = variant;
      }
    }

    Object.defineProperty(styleOptions, 'length', { get: () => Object.keys(styleOptions).length });
    dol.setup.faceStyleOptions = styleOptions;
    dol.setup.faceVariantOptions = variantOptions;
  }
}
