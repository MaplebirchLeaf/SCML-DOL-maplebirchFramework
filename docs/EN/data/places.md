# Locations, housing and antiques

[Guide index](../README.md) · [中文](../../CN/data/places.md)

Register locations and housing with `tool.patch.location.add` and configure location images with `location.configure`. Use `tool.patch.antiques` for antiques.

[Locations and housing](#locations-and-housing) · [Location images](#location-images) · [Antiques](#antiques)

## Quick example

**`framework.js`**

```javascript
maplebirch.tool.patch.location.add('my_loft', { parent: 'domus', descr: 'Loft' });
```

```mermaid
flowchart TD
    A["Room ID · my_loft"] --> B["places → location data"]
    A --> C["housing.passage → My Loft"]
    B --> D["Enter room → location = my_loft"]
    C --> D
    D --> E["Visit balcony → sublocation = my_balcony"]
```

## Location and antique configuration

Put static data in `addonPlugin[].params.framework`. See the [JSON and YAML example](overview.md).

### Locations and housing

You can also register that same static location under `addonPlugin[].params` in `boot.json`:

```json
{
  "framework": {
    "places": {
      "my_loft": { "parent": "domus", "descr": "Loft" }
    }
  }
}
```

Add a rentable loft on Domus Street. Call `location.add` at startup.

Supply the return passage and the condition for using the home. Your rental scene sets `V.myMod.rented` after payment.

```javascript
const { location } = maplebirch.tool.patch;
location.add('my_loft', {
  parent: 'domus',
  descr: 'Loft',
  housing: {
    passage: 'My Loft',
    available: () => V.myMod?.rented === true
  }
});
location.add('my_balcony', { parent: 'my_loft', location: false, outside: true });
```

Use the native `<<location>>` macro on entry. On the balcony, `$location` remains `my_loft`, `$sublocation` becomes `my_balcony` and `$outside` is 1.

The parent supplies the area and street.

```twee
:: My Loft
<<location "my_loft">>
<<link [[Balcony|My Balcony]]>><</link>>

:: My Balcony
<<location "my_balcony">>
<<link [[Loft|My Loft]]>><</link>>
```

List accessible homes on a custom map or return menu. Each call checks `available` again.

```twee
<<for _home range maplebirch.tool.patch.location.homes()>>
  <<link _home.name _home.passage>><</link>><br>
<</for>>
```

| Option               | Use                                                                                             |
| -------------------- | ----------------------------------------------------------------------------------------------- |
| `parent`, `descr`    | Existing parent ID and optional display name. Native locations keep their original definitions. |
| `location: false`    | Inherit the parent's `$location` as a sublocation. A new location uses its own ID by default.   |
| `area`, `bus`        | Set to `true` to make this an area or street.                                                   |
| `outside`, `tanning` | Outdoor status and tanning factor. Housing defaults to indoors.                                 |
| `housing`            | `passage` is the return destination. Omitting `available` always lists the home.                |

> [!NOTE]
> `homes()` returns accessible mod homes with `id`, `name` and `passage`. Your story handles leases, keys and other entrances. Orphanage sleep events stay at their original location.

For static definitions, use `params.framework.places` with IDs as keys and these options as values. Use a script for dynamic checks.

`params.framework.locations` remains reserved for fishing spots. Configure background art with `configure` below.

### Location images

Location config modifies or extends vanilla `setup.LocationImages` and `setup.Locations`. It is useful for adding conditional location layers based on weather, time, or story state.

#### Image configuration

```javascript
maplebirch.tool.patch.location.configure(locationId, config, options);
```

#### Image example

```javascript
maplebirch.tool.patch.location.configure(
  'lake_ruin',
  {
    condition: () => Weather.bloodMoon && !Weather.isSnow
  },
  {
    layer: 'base',
    element: 'bloodmoon'
  }
);
```

This merges the condition into `lake_ruin.base.bloodmoon`.

#### Image parameters

`locationId` selects the location, `config` defines the images and `options` controls how the configuration is merged.

##### locationId

Location ID matching a key in vanilla `setup.LocationImages`, such as `'lake_ruin'`.

##### config

Location image config:

| Field           | Description                                  |
| :-------------- | :------------------------------------------- |
| `condition`     | Function returning whether the layer is used |
| `folder`        | Image folder                                 |
| `base`          | Base layer config                            |
| `emissive`      | Emissive layer config                        |
| `reflective`    | Reflective layer config                      |
| `layerTop`      | Top layer config                             |
| `weather`       | Fog, rain splashes and ground boundaries     |
| `particles`     | Particle config array                        |
| `customMapping` | Custom location mapping                      |

> [!IMPORTANT]
> `condition` functions are evaluated during rendering. Keep them pure checks and avoid mutating game state inside them.

> [!NOTE]
> `folder` is relative to vanilla `img/misc/locations/`, and image layer elements need an `image` filename. New or overwritten locations receive defaults for missing weather fields: fog and rain splashes are disabled, the fog distribution curve is `1`, and both ground boundaries have `top` and `bottom` set to `0`. Partial weather and boundary objects keep explicit values and receive only missing defaults. Ordinary updates to existing locations do not reset vanilla weather settings.

##### options

| Field       | Description                                             |
| :---------- | :------------------------------------------------------ |
| `layer`     | Target layer, such as `base`, `emissive`, or `layerTop` |
| `element`   | Target element inside the layer                         |
| `overwrite` | Replace the whole location config                       |

#### Layer conditions

Supply both `layer` and `element` to add or update one element within a layer:

```javascript
maplebirch.tool.patch.location.configure(
  'forest_clearing',
  {
    condition: () => Weather.precipitation === 'rain'
  },
  {
    layer: 'base',
    element: 'rainy'
  }
);
```

You can also add top-layer decorations:

```javascript
maplebirch.tool.patch.location.configure(
  'main_street',
  {
    condition: () => V.myMod?.festival === true
  },
  {
    layer: 'layerTop',
    element: 'festival_decorations'
  }
);
```

#### Animated layers

Assume `forest_clearing` already has a folder and a base image. Arrange frames horizontally in `lantern.png`, each as wide as the location canvas. Package the image under the location’s `folder`.

```javascript
maplebirch.tool.patch.location.configure(
  'forest_clearing',
  {
    image: 'lantern.png',
    condition: () => Time.hour >= 18,
    animation: { frameDelay: 200, cycleDelay: 1000 }
  },
  { layer: 'emissive', element: 'lantern' }
);
```

`image` is the filename. The element appears when `condition` returns `true`. For a fixed frame, supply `frame` as a number or a function returning one. For animation, set `animation.frameDelay` in multiples of 50 ms as used by the game. `animation.cycleDelay` gives the pause between cycles in milliseconds and also accepts a function returning a number. Supply `layer` and `element` together. Omit `overwrite` for a single element because `overwrite: true` replaces the whole location configuration.

#### Merging configurations

Without `layer` and `element`, the configuration is merged into the location. Repeated configurations for the same location are merged by default:

```javascript
maplebirch.tool.patch.location.configure('old_ruins', {
  folder: 'old-ruins',
  base: {
    default: {
      condition: () => true,
      image: 'base.png'
    }
  },
  weather: {
    rainSplashEnabled: true,
    fogEnabled: true,
    fogDistributionCurve: 1.2,
    groundBounds: {
      splashes: {
        top: 7,
        bottom: 0
      },
      fog: {
        top: 15,
        bottom: 0
      }
    }
  }
});
```

Ground boundaries count upward in pixels from `0` at the bottom of the image. Set the corresponding ranges to match the location image when enabling fog or splashes.

#### Replacing a configuration

```javascript
maplebirch.tool.patch.location.configure(
  'old_ruins',
  {
    folder: 'ruins-remastered',
    base: {
      main: {
        condition: () => true,
        image: 'base.png'
      }
    },
    weather: {
      rainSplashEnabled: false,
      fogEnabled: false
    }
  },
  {
    overwrite: true
  }
);
```

#### Combining conditions

```javascript
maplebirch.tool.patch.location.configure(
  'mountain_pass',
  {
    condition: () => {
      const night = Time.hour < 6 || Time.hour >= 18;
      return Weather.precipitation === 'snow' && night;
    }
  },
  {
    layer: 'base',
    element: 'snow_night'
  }
);
```

### Antiques

Register antiques in a startup script or in `boot.json`. Players can check the **Antiques** section of the **Journal** and donate their finds to Winter at the museum.

> [!IMPORTANT]
> The framework adds the text and sets the initial status to `notFound`. Supply the icon, discovery scene, rewards and `Museum <name>` passage in your mod.

#### Registering antiques

```javascript
maplebirch.tool.patch.antiques.add(key, config);
```

Use a unique `key` for each antique. Refer to that key during discovery, dialogue and donation.

Starting or loading a game fills in missing entries and preserves existing progress.

#### Script example

```javascript
maplebirch.tool.patch.antiques.add('antiquemyitem', {
  hint: '"For a curious little relic," Winter says.',
  museum: 'The curious relic rests on a pedestal.',
  name: 'Curious Relic',
  cn_name: '奇妙遗物',
  journal: '"A curious little relic."',
  journalName: 'Small relic',
  icon: 'antiques/my-relic.png'
});
```

#### Antique fields

| Field         | Type   | Required   | Default | Notes / example                                 |
| ------------- | ------ | ---------- | ------- | ----------------------------------------------- |
| `hint`        | string | Yes        | —       | Winter hint text                                |
| `museum`      | string | Yes        | —       | Display text after the antique is in the museum |
| `name`        | string | Yes        | —       | English name used for passage lookup            |
| `cn_name`     | string | No         | —       | Chinese display name                            |
| `journal`     | string | Yes        | —       | Journal description                             |
| `journalName` | string | No         | —       | Journal display name                            |
| `icon`        | string | Yes        | —       | Icon path                                       |
| `key`         | string | Array only | —       | Unique id when using array config               |

> [!NOTE]
> `name` forms the native destination `Museum <name>` even in Chinese builds. The examples require your mod to provide `Museum Curious Relic` and `Museum Old Coin`. Put a separate Chinese display name in `cn_name` rather than changing `name`.

#### Discovery and donation

Antique state is still controlled by vanilla `<<museumAntiqueStatus key status>>`. Common states:

```text
notFound -> found -> talk -> museum
```

`stolen` and `recovered` also exist. Discovery locations and rewards should remain in your own passages:

```twee
<<set $antiqueMoney += 4000>>
<<museumAntiqueStatus "antiquemyitem" "found">>
```

The game stores Winter's current hint in `$museum.antiqueHint`. Removing the mod that supplies the antique clears an invalid current hint.

Re-enabling the mod restores the antique's status and its unlocked journal hint.

#### Registering antiques in boot.json

Object-map form. _This is the recommended format when registering multiple entries._

```json
{
  "framework": {
    "antiques": {
      "antiquemyitem": {
        "hint": "\"For a curious little relic,\" Winter says.",
        "museum": "The curious relic rests on a pedestal.",
        "name": "Curious Relic",
        "cn_name": "奇妙遗物",
        "journal": "\"A curious little relic.\"",
        "journalName": "Small relic",
        "icon": "antiques/my-relic.png"
      },
      "antiquemycoin": {
        "hint": "\"For a small old coin,\" Winter says.",
        "museum": "The old coin rests in a small display case.",
        "name": "Old Coin",
        "cn_name": "旧硬币",
        "journal": "\"A small old coin.\"",
        "icon": "antiques/my-coin.png"
      }
    }
  }
}
```

External `.json`, `.yaml`, or `.yml` file. The file can use the same object-map format:

```json
{
  "framework": {
    "antiques": "data/antiques.yaml"
  }
}
```

Array form is also supported. Each item must include `key`:

```yaml
- key: antiquemyitem
  hint: '"For a curious little relic," Winter says.'
  museum: The curious relic rests on a pedestal.
  name: Curious Relic
  cn_name: 奇妙遗物
  journal: '"A curious little relic."'
  journalName: Small relic
  icon: antiques/my-relic.png
- key: antiquemycoin
  hint: '"For a small old coin," Winter says.'
  museum: The old coin rests in a small display case.
  name: Old Coin
  cn_name: 旧硬币
  journal: '"A small old coin."'
  icon: antiques/my-coin.png
```

## Configuration and API reference

| Field      | Type                 | Required | Default | Notes / example      |
| ---------- | -------------------- | -------- | ------- | -------------------- |
| `places`   | keyed object / array | No       | —       | `location.add`       |
| `antiques` | keyed object / array | No       | —       | `antiques.add`       |
| —          | JS argument          | —        | —       | `location.configure` |

## Troubleshooting

- Room not on the map? Check the parent location ID and entry passage’s `<<location>>`.
- Background unchanged? Check the ZIP path and merge or replacement options.
- Home missing? Check `housing.passage` and its availability condition.
