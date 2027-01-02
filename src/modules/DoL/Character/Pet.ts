import type Character from '../Character';
import dol from '../Host';

export interface PetOptions {
  mask?: number;
  rotation?: number;
  animated?: boolean;
  floating?: boolean;
  locked?: boolean;
  scale?: number;
}

export interface PetSettings extends PetOptions {
  enabled?: boolean;
}

type PetTarget = string | HTMLElement;

interface PetHost {
  mask(x?: number, rotation?: number): string;
}

interface FloatingPetConfig {
  elementId: string;
  storageKey: string;
  className: string;
  fallback(size: number): { left: number; top: number };
}

const PET = {
  model: 'pet',
  elementId: 'maplebirch-character-pet',
  storageKey: 'maplebirch.character.pet.position',
  size: 256
};

const DEFAULT_OPTIONS: Required<PetOptions> = {
  mask: 25,
  rotation: 0,
  animated: false,
  floating: true,
  locked: false,
  scale: 1
};

const SCALE_RANGE = {
  min: 0.5,
  max: 1
};

const DEFAULT_OFFSET = {
  right: 16,
  bottom: 32
};

export abstract class FloatingPet {
  protected canvas?: HTMLCanvasElement;
  protected model?: CanvasModel;
  protected container?: HTMLElement;
  protected options: Required<PetOptions> = { ...DEFAULT_OPTIONS };
  private cleanupFloating?: () => void;

  protected constructor(
    protected readonly host: PetHost,
    protected readonly petConfig: FloatingPetConfig
  ) {}

  public configure(options: PetOptions = {}): this {
    this.options = {
      mask: Math.clamp(options.mask ?? this.options.mask, -128, 128),
      rotation: Math.clamp(options.rotation ?? this.options.rotation, -90, 90),
      animated: options.animated ?? this.options.animated,
      floating: options.floating ?? this.options.floating,
      locked: options.locked ?? this.options.locked,
      scale: Math.clamp(options.scale ?? this.options.scale, SCALE_RANGE.min, SCALE_RANGE.max)
    };
    return this;
  }

  public unmount(): void {
    this.stopAnimation();
    this.cleanupFloating?.();
    this.cleanupFloating = undefined;
    const box = this.container ?? document.getElementById(this.petConfig.elementId);
    if (box) this.clearBox(box);
    if (this.model) delete dol.renderer.CanvasModelCaches[this.model.name]?.[this.petConfig.elementId];
    this.canvas = undefined;
    this.model = undefined;
    this.container = undefined;
  }

  public refresh(): boolean {
    if (!this.canvas || !this.model) return false;
    const context = this.canvas.getContext('2d');
    if (!context) return false;
    this.stopAnimation();
    this.draw(this.model, context);
    return true;
  }

  protected draw(model: CanvasModel, context: CanvasRenderingContext2D, options = model.options): void {
    if (this.options.animated) {
      try {
        model.animate(context, options, dol.renderer.defaultListener);
        return;
      } catch {
        this.options.animated = false;
      }
    }
    model.render(context, options, dol.renderer.defaultListener);
  }

  protected mount(container: HTMLElement, name: string, options?: CanvasModelOptionsData): void {
    this.stopAnimation();
    const model = dol.renderer.locateModel(name, this.petConfig.elementId);
    const context = model.createCanvas(false);
    if (model === this.model) model.reset();
    this.draw(model, context, options);
    const { canvas } = context;
    const previousContainer = this.container;
    this.cleanupFloating?.();
    this.cleanupFloating = undefined;
    if (previousContainer && previousContainer !== container) this.clearBox(previousContainer);
    this.clearBox(container);
    this.model = model;
    this.canvas = canvas;
    this.container = container;
    const size = this.displaySize;
    const maskSrc = this.host.mask(this.options.mask, this.options.rotation);
    container.classList.add(this.petConfig.className);
    container.replaceChildren(canvas);
    Object.assign(container.style, {
      width: `${size}px`,
      height: `${size}px`,
      overflow: 'hidden',
      webkitMaskImage: maskSrc ? `url("${maskSrc}")` : '',
      maskImage: maskSrc ? `url("${maskSrc}")` : '',
      webkitMaskSize: '200% 100%',
      maskSize: '200% 100%',
      webkitMaskPosition: 'left top',
      maskPosition: 'left top',
      webkitMaskRepeat: 'no-repeat',
      maskRepeat: 'no-repeat'
    });
    Object.assign(canvas.style, { width: `${size}px`, height: `${size}px`, transform: '', imageRendering: 'auto', pointerEvents: this.options.floating && this.options.locked ? 'none' : '' });
    if (this.options.floating) this.enableFloating(container);
  }

  private stopAnimation(): void {
    const context = this.canvas?.getContext('2d');
    const animation = context ? dol.renderer.getAnimatingCanvas?.(context) : null;
    animation?.stop?.();
  }

  private get displaySize(): number {
    return Math.round(PET.size * this.options.scale);
  }

  private clearBox(box: HTMLElement): void {
    box.replaceChildren();
    box.classList.remove(this.petConfig.className, 'dragging');
    box.removeAttribute('style');
  }

  private enableFloating(box: HTMLElement): void {
    const size = this.displaySize;
    const locked = this.options.locked;
    const clamp = (left: number, top: number) => ({ left: Math.clamp(left, 0, Math.max(0, window.innerWidth - size)), top: Math.clamp(top, 0, Math.max(0, window.innerHeight - size)) });
    const loadPosition = (): { left: number; top: number } | null => {
      try {
        const data = JSON.parse(localStorage.getItem(this.petConfig.storageKey) || 'null');
        if (typeof data?.left === 'number' && typeof data?.top === 'number') return data;
      } catch (error) {
        console.warn('[maplebirch] 宠物拖动位置读取失败', error);
      }
      return null;
    };
    const savePosition = (): void => {
      const rect = box.getBoundingClientRect();
      localStorage.setItem(this.petConfig.storageKey, JSON.stringify(clamp(rect.left, rect.top)));
    };
    const position = loadPosition();
    const fallback = this.petConfig.fallback(size);
    const current = clamp(position?.left ?? fallback.left, position?.top ?? fallback.top);
    Object.assign(box.style, {
      position: 'fixed',
      left: `${current.left}px`,
      top: `${current.top}px`,
      right: 'auto',
      bottom: 'auto',
      zIndex: '999',
      cursor: locked ? 'default' : 'grab',
      touchAction: locked ? 'auto' : 'none',
      userSelect: locked ? 'auto' : 'none',
      pointerEvents: locked ? 'none' : 'auto',
      display: 'block'
    });
    let pointerId: number | null = null;
    let startX = 0;
    let startY = 0;
    let startLeft = 0;
    let startTop = 0;
    const moveTo = (left: number, top: number): void => {
      const next = clamp(left, top);
      box.style.left = `${next.left}px`;
      box.style.top = `${next.top}px`;
    };
    const onPointerDown = (event: PointerEvent): void => {
      if (event.button !== 0 && event.pointerType === 'mouse') return;
      pointerId = event.pointerId;
      const rect = box.getBoundingClientRect();
      startX = event.clientX;
      startY = event.clientY;
      startLeft = rect.left;
      startTop = rect.top;
      box.setPointerCapture?.(event.pointerId);
      box.classList.add('dragging');
      event.preventDefault();
    };
    const onPointerMove = (event: PointerEvent): void => {
      if (pointerId !== event.pointerId) return;
      moveTo(startLeft + event.clientX - startX, startTop + event.clientY - startY);
      event.preventDefault();
    };
    const onPointerUp = (event: PointerEvent): void => {
      if (pointerId !== event.pointerId) return;
      pointerId = null;
      box.releasePointerCapture?.(event.pointerId);
      box.classList.remove('dragging');
      savePosition();
      event.preventDefault();
    };
    const onResize = (): void => {
      const rect = box.getBoundingClientRect();
      moveTo(rect.left, rect.top);
      savePosition();
    };
    if (!locked) {
      box.addEventListener('pointerdown', onPointerDown);
      box.addEventListener('pointermove', onPointerMove);
      box.addEventListener('pointerup', onPointerUp);
      box.addEventListener('pointercancel', onPointerUp);
    }
    window.addEventListener('resize', onResize);
    this.cleanupFloating = () => {
      if (pointerId !== null) {
        savePosition();
        if (box.hasPointerCapture?.(pointerId)) box.releasePointerCapture(pointerId);
      }
      box.removeEventListener('pointerdown', onPointerDown);
      box.removeEventListener('pointermove', onPointerMove);
      box.removeEventListener('pointerup', onPointerUp);
      box.removeEventListener('pointercancel', onPointerUp);
      window.removeEventListener('resize', onResize);
    };
  }
}

const sidebarOnly = new Set(['pet', 'nnpc', 'cold_breath', 'water_breath', 'water_back', 'water_front', 'fire_back', 'fire_front', 'wraithFlash', 'wraithFlashAccent', 'wraithMirror']);
const sceneLayers = /^(?:follower|decoration|precipitation|petals)_/;

class Pet extends FloatingPet {
  public readonly modelName = PET.model;
  private readonly layers: CanvasLayerMap[] = [];
  private rendering = false;
  private syncFrame = 0;

  public constructor(private manager: Character) {
    super(manager, {
      elementId: PET.elementId,
      storageKey: PET.storageKey,
      className: 'maplebirch-character-pet',
      fallback: size => ({ left: window.innerWidth - size - DEFAULT_OFFSET.right, top: window.innerHeight - size - DEFAULT_OFFSET.bottom })
    });
  }

  public sync(): boolean {
    if (!dol.variables.options?.maplebirch?.character?.pet?.enabled) {
      this.unmount();
      return false;
    }
    if (this.syncFrame) return true;
    this.syncFrame = requestAnimationFrame(() => {
      try {
        const current = this.readSettings();
        if (current.enabled) this.render(`#${PET.elementId}`, current);
        else this.unmount();
      } finally {
        this.syncFrame = 0;
      }
    });
    return true;
  }

  public use(layers: CanvasLayerMap): this {
    this.layers.push(layers);
    return this;
  }

  public capture(mainModel?: CanvasModelOptions): void {
    const models = dol.renderer.CanvasModels as Record<string, CanvasModelOptions | undefined>;
    if (!mainModel?.layers || models[PET.model]) return;

    const layers = Object.fromEntries(Object.entries(mainModel.layers).filter(([name]) => !sidebarOnly.has(name) && !sceneLayers.test(name)));
    for (const petLayerMap of this.layers) {
      for (const [name, layer] of Object.entries(petLayerMap)) layers[name] = { ...layers[name], ...layer };
    }

    models[PET.model] = {
      ...mainModel,
      name: PET.model,
      layers
    };
  }

  public render(target: PetTarget, options: PetOptions = {}): boolean {
    if (this.rendering) return false;
    this.rendering = true;
    try {
      const container = typeof target === 'string' ? document.querySelector<HTMLElement>(target) : target;
      if (!container) return false;

      this.configure(options);

      const models = dol.renderer.CanvasModels as Record<string, CanvasModelOptions | undefined>;
      if (!models[PET.model]) this.capture(models.main);

      if (!models[PET.model]) {
        this.manager.log('pet model is not ready.', 'WARN');
        return false;
      }

      this.mount(container, PET.model);

      return true;
    } finally {
      this.rendering = false;
    }
  }

  public override unmount(): void {
    if (this.syncFrame) cancelAnimationFrame(this.syncFrame);
    this.syncFrame = 0;
    super.unmount();
  }

  private readSettings(): PetSettings {
    const options = dol.variables.options;
    const settings = (options?.maplebirch?.character?.pet ?? {}) as PetSettings;

    return {
      enabled: !!settings.enabled,
      locked: !!options?.maplebirch?.petLocked,
      animated: !!options?.sidebarAnimations,
      mask: settings.mask ?? DEFAULT_OPTIONS.mask,
      rotation: settings.rotation ?? DEFAULT_OPTIONS.rotation,
      scale: settings.scale ?? DEFAULT_OPTIONS.scale,
      floating: true
    };
  }

  protected override draw(model: CanvasModel, context: CanvasRenderingContext2D): void {
    const sidebar = dol.renderer.CanvasModelCaches?.main?.sidebar as CanvasModel | undefined;
    const source = sidebar?.options ?? model.defaultOptions();
    const options = { ...(source ?? { filters: {} }) };
    const filters = source?.filters ?? {};
    options.filters = Object.fromEntries(
      Object.entries(filters).map(([key, value]) => {
        if (Array.isArray(value)) return [key, [...value]];
        if (value && typeof value === 'object') return [key, { ...value }];
        return [key, value];
      })
    );

    super.draw(model, context, options);
  }
}

export default Pet;
