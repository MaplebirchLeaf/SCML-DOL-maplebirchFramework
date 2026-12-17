import { clone } from '../../../../utils';
import dol from '../../Host';
import type Canvas from '../Canvas';

interface HairGradientOptions {
  style: string;
}

interface HairGradientPreprocessOptions {
  hair_sides_length: string;
  hair_colour_style?: string;
  hair_colour_gradient?: HairGradientOptions;
  hair_fringe_colour_style?: string;
  hair_fringe_colour_gradient?: HairGradientOptions;
  maplebirch?: {
    char?: {
      mask_src?: string;
      mask_src_close_up?: string;
    };
    [key: string]: any;
  };
  filters?: {
    [key: string]: any;
  };
  [key: string]: any;
}

export default class Hair {
  public static readonly aliases = new Map([
    ['mousy', 'softbrown'],
    ['chestnut', 'copperbrown']
  ]);

  public readonly layers = ['hair_sides', 'hair_fringe'];

  public constructor(private readonly canvas: Canvas) {}

  private gradient(filter: Record<string, any>, positions: number[] | undefined, length: string): Record<string, any> {
    const colors = filter.blend?.colors;
    if (!Array.isArray(colors) || !Array.isArray(positions) || positions.length !== colors.length) return filter;

    const adjusted = clone(filter);
    const hairLength = hairLengthStringToNumber(length);
    const lengthFn = adjusted.blend.lengthFunctions?.[0];
    const brightness = adjusted.brightness?.adjustments;
    for (const [index, position] of positions.entries()) {
      const value = Math.clamp(position, 0, 1);
      const stop = Math.clamp(typeof lengthFn === 'function' ? lengthFn(hairLength, value) : value, 0, 1);
      adjusted.blend.colors[index][0] = stop;
      if (brightness?.[index]) brightness[index][0] = stop;
    }
    return adjusted;
  }

  public apply(options: HairGradientPreprocessOptions) {
    const filters = options.filters;
    if (!filters) return;
    delete filters.hair_close_up;
    delete filters.hair_fringe_close_up;
    if (options.hair_colour_style !== 'gradient' && options.hair_fringe_colour_style !== 'gradient') return;
    const characterOptions = dol.variables.options?.maplebirch?.character ?? {};
    const gradients = (style: string | undefined, gradient: HairGradientOptions | undefined, part: 'sides' | 'fringe', name: string) => {
      const closeUp = `${name}_close_up`;
      const filter = filters[name];
      if (style !== 'gradient' || !Array.isArray(filter?.blend?.colors)) return;
      const positions = (view: 'charArt' | 'closeUp') => gradient && characterOptions[view]?.value?.[part]?.[gradient.style];
      const mainStops = positions('charArt');
      const detailStops = positions('closeUp');
      const standing = (filters[name] = this.gradient(filter, mainStops, options.hair_sides_length));
      if (mainStops === detailStops || (mainStops?.length === detailStops?.length && mainStops?.every((stop: number, i: number) => stop === detailStops[i]))) return;
      const detail = this.gradient(filter, detailStops, options.hair_sides_length);
      if (standing.blend.colors.some(([stop]: [number, string], index: number) => stop !== detail.blend.colors[index][0])) filters[closeUp] = detail;
    };
    gradients(options.hair_colour_style, options.hair_colour_gradient, 'sides', 'hair');
    gradients(options.hair_fringe_colour_style, options.hair_fringe_colour_gradient ?? options.hair_colour_gradient, 'fringe', 'hair_fringe');
    if (filters.hair_close_up || filters.hair_fringe_close_up) {
      const view = ((options.maplebirch ??= {}).char ??= {});
      view.mask_src = this.canvas.mask.draw(characterOptions.mask ?? 0, characterOptions.rotation ?? 0);
      view.mask_src_close_up = this.canvas.mask.draw(characterOptions.mask ?? 0, characterOptions.rotation ?? 0, true);
    }
  }

  private clip({ masksrcfn, masksrc }: LayerConfig, filter: string, closeUp = false) {
    const key = closeUp ? 'mask_src_close_up' : 'mask_src';
    return function (this: LayerConfig, options: HairGradientPreprocessOptions): CanvasLayerMaskSrc {
      const native = masksrcfn ? masksrcfn.call(this, options) : masksrc;
      const clip = options.filters?.[filter] && options.maplebirch?.char?.[key];
      this.maplebirchHairClip = clip;
      if (!clip) return native;
      return Array.isArray(native) ? [...native, clip] : native ? [native, clip] : [clip];
    };
  }

  public install(): void {
    const renderer = dol.renderer;
    const pipeline = renderer.RenderingPipeline;
    const index = pipeline.findIndex((step: { name: string }) => step.name === 'mask');
    if (index < 0 || pipeline.some((step: { name: string }) => step.name === 'maplebirch-hair-clip')) return;
    const native = pipeline[index];
    pipeline.splice(index, 0, {
      name: 'maplebirch-hair-clip',
      condition: (layer: LayerConfig) => !!layer.mask && !!layer.maplebirchHairClip && Array.isArray(layer.masksrc) && layer.masksrc.at(-1) === layer.maplebirchHairClip,
      render(image: HTMLCanvasElement | HTMLImageElement, layer: LayerConfig, context: { layer: LayerConfig }) {
        const masks = Array.isArray(layer.mask) ? layer.mask : [layer.mask];
        const clip = masks.at(-1);
        const base = masks.slice(0, -1);
        const masked = base.length ? native.render(image, { ...layer, mask: base.length === 1 ? base[0] : base }, context) : image;
        const canvas = renderer.ensureCanvas(masked);
        const ctx = canvas.getContext('2d');
        ctx.save();
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = 'destination-in';
        ctx.drawImage(clip, 0, 0, canvas.width, canvas.height);
        ctx.restore();
        context.layer = { ...layer, mask: undefined };
        return canvas;
      }
    });
  }

  public split(layers: CanvasLayerMap): CanvasLayerMap {
    const result: CanvasLayerMap = {};
    for (const [name, layer] of Object.entries(layers)) {
      const baseName = name.replace(/_close_up$/, '');
      if (name !== baseName && this.layers.includes(baseName) && layers[baseName]) continue;
      result[name] = layer;
      if (!this.layers.includes(name)) continue;
      const closeUp = `${name}_close_up`;
      if (!layers[closeUp]) continue;
      const filter = name === 'hair_sides' ? 'hair' : 'hair_fringe';
      const closeUpFilter = `${filter}_close_up`;
      const base = layer.defaultOptions ?? layer;
      const detail = { ...base, ...layers[closeUp] };
      result[name] = { ...layer, masksrcfn: this.clip(base, closeUpFilter) };
      Object.assign(
        result,
        this.canvas.guarded({
          [closeUp]: {
            ...detail,
            masksrcfn: this.clip(detail, closeUpFilter, true),
            showfn(options) {
              return !!options.filters?.[closeUpFilter] && (detail.showfn ? detail.showfn.call(this, options) : !!detail.show);
            },
            filtersfn(options) {
              return (detail.filtersfn?.call(this, options) ?? detail.filters)?.map(key => (key === filter ? closeUpFilter : key));
            }
          }
        })
      );
    }
    return result;
  }
}
