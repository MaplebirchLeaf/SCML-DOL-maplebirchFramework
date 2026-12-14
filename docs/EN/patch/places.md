# Locations and collections

[Guide index](../README.md) · [中文](../../CN/patch/places.md)

Leave school and watch when `V.location` changes. Configure artwork with its location ID. After donating an item to the museum, check the discovery, donation and display states on the collection page.

> [!TIP]
> Toggle the location condition both ways. For the collectible, check its initial status, then try discovery and donation.

[Change a location image](#change-a-location-image) · [Track a collectible](#track-a-collectible)

## Change a location image

Location config modifies or extends vanilla `setup.LocationImages` and `setup.Locations`. It is useful for adding conditional location layers based on weather, time, or story state.

### Entry Point

```javascript
maplebirch.tool.patch.location.configure(locationId, config, options);
```

### Minimal Example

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

### Arguments

#### locationId

Location ID matching a key in vanilla `setup.LocationImages`, such as `'lake_ruin'`.

#### config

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

#### options

| Field       | Description                                             |
| :---------- | :------------------------------------------------------ |
| `layer`     | Target layer, such as `base`, `emissive`, or `layerTop` |
| `element`   | Target element inside the layer                         |
| `overwrite` | Replace the whole location config                       |

### Add A Layer Element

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

### Merge Full Config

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

### Overwrite A Location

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

### Combined Conditions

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

## Track a collectible

Antique registration adds new museum antique text and collection state.

> [!IMPORTANT]
> The framework only registers text and the default collection state (`notFound`); it does **not** supply icon assets, discovery stories, or rewards. Your mod must still provide the `icon` image file, discovery passages, and `Museum <name>` passages.

### Entry Point

```javascript
maplebirch.tool.patch.antiques.add(key, config);
```

Register during startup. The framework merges text after `museumAntiqueText` runs and calls vanilla `museumAntiqueStatus` after `museumdonate`. Starting or loading a game only fills missing collection entries and preserves progress.

`inject(data)` manually merges into and returns the supplied object; normal registration does not need it.

### Minimal Example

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

### Config Fields

| Field         | Description                                     | Required   |
| :------------ | :---------------------------------------------- | :--------- |
| `hint`        | Winter hint text                                | Yes        |
| `museum`      | Display text after the antique is in the museum | Yes        |
| `name`        | True name (used for passage lookup)             | Yes        |
| `cn_name`     | Chinese display name                            | No         |
| `journal`     | Journal description                             | Yes        |
| `journalName` | Journal display name                            | No         |
| `icon`        | Icon path                                       | Yes        |
| `key`         | Unique id when using array config               | Array only |

> [!NOTE]
> `name` forms the native destination `Museum <name>` even in Chinese builds. The examples require your mod to provide `Museum Curious Relic` and `Museum Old Coin`. Put a separate Chinese display name in `cn_name` rather than changing `name`.

### State Flow

Antique state is still controlled by vanilla **`<<museumAntiqueStatus key status>>`**. Common states:

```text
notFound -> found -> talk -> museum
```

**`stolen`** and **`recovered`** also exist. Discovery locations and rewards should remain in your own passages:

```twine
<<set $antiqueMoney += 4000>>
<<museumAntiqueStatus "antiquemyitem" "found">>
```

DoL 0.5.14.1 stores Winter's current hint in `$museum.antiqueHint`. Removing the mod that supplies the antique clears an invalid current hint. Re-enabling the mod restores the antique's status and its unlocked journal hint.

### boot.json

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

External **`.json`**, **`.yaml`**, or **`.yml`** file. The file can use the same object-map format:

```json
{
  "framework": {
    "antiques": "data/antiques.yaml"
  }
}
```

Array form is also supported. Each item must include **`key`**:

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

---

[Guide index](../README.md) · [中文](../../CN/patch/places.md)
