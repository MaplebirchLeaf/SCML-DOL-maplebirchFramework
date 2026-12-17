import maplebirch from '../../../../core';
import dol from '../../Host';
import { FloatingPet, type PetOptions, type PetSettings } from '../../Character/Pet';
import Model from './Model';

class NPCPetSlot extends FloatingPet {
  private readonly model_name: string;
  private render_options?: CanvasModelOptionsData;

  public constructor(private readonly slot: 'nnpc' | 'previous') {
    const second = slot === 'previous';
    super(
      { mask: (x, rotation) => maplebirch.char.mask(x, rotation) },
      {
        elementId: `maplebirch-npc-pet-${second ? 'second' : 'first'}`,
        storageKey: `maplebirch.npc.pet.${second ? 'second' : 'first'}.position`,
        className: 'maplebirch-npc-pet',
        fallback: size => ({ left: 16, top: Math.max(0, window.innerHeight - size - (second ? size + 48 : 32)) })
      }
    );
    this.model_name = `npc-pet-${slot}`;
  }

  public render(source: CanvasModelOptionsData, settings: PetOptions): boolean {
    const state = source.maplebirch?.[this.slot] as Record<string, any> | undefined;
    if (!state?.name) {
      this.unmount();
      return false;
    }
    const container = document.getElementById(this.petConfig.elementId);
    if (!container) return false;
    this.configure(settings);
    const models = dol.renderer.CanvasModels as Record<string, CanvasModelOptions | undefined>;
    const main = models.main;
    if (!main) return false;
    models[this.model_name] = {
      name: this.model_name,
      width: main.width,
      height: main.height,
      frames: main.frames,
      metadata: main.metadata,
      scale: main.scale,
      layers: {}
    };
    const model = dol.renderer.locateModel(this.model_name);
    const context = model.createCanvas(false);
    const pet = { ...state, show: true, dxfn: 0, dyfn: 0, close_up_mask: maplebirch.char.mask(128) };
    if (state.model) Model.masks(pet);
    this.render_options = {
      ...source,
      filters: { ...source.filters },
      maplebirch: {
        ...source.maplebirch,
        [this.slot]: pet
      }
    };
    delete this.render_options.generatedLayers;
    model.reset();
    this.draw(model, context);
    this.mount(container, model, context.canvas);
    return true;
  }

  protected draw(model: CanvasModel, context: CanvasRenderingContext2D): void {
    if (!this.render_options) return;
    this.stopAnimation();
    try {
      if (this.options.animated) model.animate(context, this.render_options, dol.renderer.defaultListener);
      else model.render(context, this.render_options, dol.renderer.defaultListener);
    } catch (error) {
      if (!this.options.animated) throw error;
      this.options.animated = false;
      model.render(context, this.render_options, dol.renderer.defaultListener);
    }
  }
}

export default class NPCPet {
  private readonly pets = [new NPCPetSlot('nnpc'), new NPCPetSlot('previous')];
  private frame = 0;
  private syncing = false;

  public sync(): boolean {
    const settings = (dol.variables.options?.maplebirch?.npcsidebar?.pet ?? {}) as PetSettings;
    if (!settings.enabled) {
      this.cancel();
      this.pets.forEach(pet => pet.unmount());
      return false;
    }
    this.cancel();
    this.frame = requestAnimationFrame(() => {
      this.frame = 0;
      if (this.syncing) return;
      this.syncing = true;
      try {
        this.render();
      } finally {
        this.syncing = false;
      }
    });
    return true;
  }

  private render(): void {
    const stored = dol.variables.options;
    const sidebar = stored?.maplebirch?.npcsidebar;
    const settings = sidebar?.pet;
    if (!settings?.enabled) {
      this.pets.forEach(pet => pet.unmount());
      return;
    }
    const source = ((dol.renderer.CanvasModelCaches?.main?.sidebar as CanvasModel | undefined)?.options ?? dol.renderer.CanvasModels.main.defaultOptions()) as CanvasModelOptionsData;
    if (!source.maplebirch?.actors) Model.preprocess(source);
    const options: PetOptions = { ...settings, locked: !!stored?.maplebirch?.petLocked, animated: !!stored?.sidebarAnimations, floating: true };
    this.pets[0].render(source, options);
    if (sidebar.second_model) this.pets[1].render(source, options);
    else this.pets[1].unmount();
  }

  public reset(): void {
    localStorage.removeItem('maplebirch.npc.pet.first.position');
    localStorage.removeItem('maplebirch.npc.pet.second.position');
    this.sync();
  }

  private cancel(): void {
    if (!this.frame) return;
    cancelAnimationFrame(this.frame);
    this.frame = 0;
  }
}
