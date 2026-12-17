import { clone, coverFn } from '../../../../utils/object';
import { isKey, isRecord } from '../../../../utils/config';
import dol from '../../Host';

export interface PlaceConfig {
  parent: string;
  descr?: string;
  area?: boolean;
  bus?: boolean;
  outside?: boolean;
  tanning?: number;
  location?: boolean;
  housing?: { passage: string; available?: () => boolean };
}

export interface LocationConfigOptions {
  overwrite?: boolean;
  layer?: string;
  element?: string;
}

export interface LocationElement {
  condition?: () => boolean;
  image?: string;
  frame?: number | (() => number);
  animation?: { frameDelay?: number; cycleDelay?: number | (() => number) };
  [key: string]: unknown;
}

export interface LocationConfig extends LocationElement {
  folder?: string;
  base?: Record<string, LocationElement> | LocationElement;
  emissive?: Record<string, LocationElement> | LocationElement;
  reflective?: Record<string, LocationElement> | LocationElement;
  layerTop?: Record<string, LocationElement> | LocationElement;
  weather?: Record<string, unknown>;
  particles?: Record<string, unknown>[];
  customMapping?: () => string;
}

export interface LocationUpdate {
  overwrite: boolean;
  config: LocationConfig;
  customMapping: (() => string) | null;
}

export const locationData: Record<string, LocationUpdate> = Object.create(null);

class Location {
  private static readonly places = new Map<string, PlaceConfig>();

  public static add(id: string, config: PlaceConfig): boolean {
    if (!isKey(id) || !isRecord(config) || !isKey(config.parent) || id === config.parent || Location.places.has(id)) return false;
    const { housing } = config;
    if (housing && (!isKey(housing.passage) || (housing.available != null && typeof housing.available !== 'function'))) return false;
    Location.places.set(id, config);
    return true;
  }

  public static homes(): { id: string; name: string; passage: string }[] {
    const homes = [];
    for (const place of Object.values(dol.setup.locations)) {
      const { housing } = place;
      if (!housing || (housing.available && !housing.available())) continue;
      homes.push({ id: place.name, name: place.descr, passage: housing.passage });
    }
    return homes;
  }

  private static build(): void {
    const { places } = Location;
    const { locations, addlocation } = dol.setup;
    while (places.size) {
      const pending = places.size;
      for (const [id, config] of places) {
        if (Object.hasOwn(locations, id)) {
          places.delete(id);
          continue;
        }
        if (!Object.hasOwn(locations, config.parent)) continue;
        const place = addlocation(id).parent(config.parent);
        if (config.location !== false) place.location();
        if (config.area) place.area();
        if (config.bus) place.bus();
        if (config.descr) place.descr(config.descr);
        if (config.tanning != null) place.tanning(config.tanning);
        if (config.outside) place.outside();
        else if (config.outside === false || config.housing) place.inside();
        place.build();
        if (config.housing) locations[id].housing = config.housing;
        places.delete(id);
      }
      if (places.size === pending) throw new Error('地点缺少上级或循环引用: ' + [...places.keys()].join(', '));
    }
  }

  public static configure(locationId: string, config: LocationConfig, options: LocationConfigOptions = {}): boolean {
    if (!isKey(locationId) || !isRecord(config)) return false;
    const { overwrite = false, layer, element } = options;
    if ((layer || element) && (!isKey(layer) || !isKey(element))) return false;
    const update = (locationData[locationId] ??= {
      overwrite: false,
      config: {},
      customMapping: null
    });
    const { customMapping, ...fields } = config;
    if (overwrite) {
      update.overwrite = true;
      update.config = clone(fields);
      update.customMapping = customMapping ?? null;
      return true;
    }
    if (layer && element) {
      const target = update.config[layer];
      const entries: Record<string, unknown> = isRecord(target) ? target : {};
      entries[element] = coverFn(isRecord(entries[element]) ? entries[element] : {}, null, clone(config));
      update.config[layer] = entries;
      return true;
    }
    update.config = coverFn(update.config, null, clone(fields));
    if (customMapping) update.customMapping = customMapping;
    return true;
  }

  public static apply(): void {
    const { LocationImages, Locations } = dol.setup;
    for (const [locationId, update] of Object.entries(locationData)) {
      if (update.overwrite || !LocationImages[locationId]) {
        LocationImages[locationId] = coverFn(
          {
            folder: 'default',
            base: {},
            weather: {
              fogDistributionCurve: 1,
              rainSplashEnabled: false,
              fogEnabled: false,
              groundBounds: { splashes: { top: 0, bottom: 0 }, fog: { top: 0, bottom: 0 } }
            }
          },
          (_key, value) => value !== undefined,
          update.config
        );
      } else {
        coverFn(LocationImages[locationId], null, update.config);
      }
      if (update.customMapping) Locations[locationId] = update.customMapping;
      delete locationData[locationId];
    }
    Location.build();
  }
}

export default Location;
