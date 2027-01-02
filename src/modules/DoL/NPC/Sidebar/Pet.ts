import maplebirch from '../../../../core';
import dol from '../../Host';
import { FloatingPet, type PetOptions } from '../../Character/Pet';
import Model from './Model';

class NPCPetSlot extends FloatingPet {
  private readonly modelName: string;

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
    this.modelName = `npc-pet-${slot}`;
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
    models[this.modelName] ??= {
      name: this.modelName,
      width: main.width,
      height: main.height,
      frames: main.frames,
      metadata: main.metadata,
      scale: main.scale,
      layers: {}
    };
    const pet = { ...state, show: true, dxfn: 0, dyfn: 0, close_up_mask: maplebirch.char.mask(128) };
    if (state.model) Model.masks(pet);
    const options = {
      ...source,
      filters: { ...source.filters },
      maplebirch: {
        ...source.maplebirch,
        [this.slot]: pet
      }
    };
    delete options.generatedLayers;
    this.mount(container, this.modelName, options);
    return true;
  }
}

export default class NPCPet {
  private readonly pets = [new NPCPetSlot('nnpc'), new NPCPetSlot('previous')];
  private frame = 0;

  public sync(): boolean {
    if (!dol.variables.options?.maplebirch?.npcsidebar?.pet?.enabled) {
      if (this.frame) cancelAnimationFrame(this.frame);
      this.frame = 0;
      this.pets.forEach(pet => pet.unmount());
      return false;
    }
    if (this.frame) return true;
    this.frame = requestAnimationFrame(() => {
      try {
        this.render();
      } finally {
        this.frame = 0;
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
}
