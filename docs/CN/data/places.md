# 地点、住房与古董

[指南目录](../README.md) · [English](../../EN/data/places.md)

`tool.patch.location.add` 登记地点和住房，`location.configure` 配置地点图片。古董由 `tool.patch.antiques` 管理。

[地点与住房](#地点与住房) · [地点图片](#地点图片) · [古董](#古董)

## 快速示例

**`framework.js`**

```javascript
maplebirch.tool.patch.location.add('my_loft', { parent: 'domus', descr: 'Loft' });
```

```mermaid
flowchart TD
    A["房间 ID · my_loft"] --> B["places → 地点数据"]
    A --> C["housing.passage → My Loft"]
    B --> D["进入房间 → location = my_loft"]
    C --> D
    D --> E["进入阳台 → sublocation = my_balcony"]
```

## 地点与古董配置

静态配置写入 `addonPlugin[].params.framework`。参见[完整 JSON 与 YAML 示例](overview.md)。

### 地点与住房

同一个静态地点也可以放进 `boot.json` 的 `addonPlugin[].params`：

```json
{
  "framework": {
    "places": {
      "my_loft": { "parent": "domus", "descr": "Loft" }
    }
  }
}
```

以下示例在宅邸街（`domus`）添加一间可租赁的阁楼。启动脚本通过 `location.add` 登记地点。

`housing.passage` 指定回家时进入的段落，`housing.available` 检查入住条件。租房剧情在玩家付款后设置 `V.myMod.rented`。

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

进入房间时使用原版 `<<location>>`。站在阳台时，`$location` 仍是 `my_loft`，`$sublocation` 变为 `my_balcony`，`$outside` 为 1。

区域和街区沿用上级地点。

```twee
:: My Loft
<<location "my_loft">>
<<link [[去阳台|My Balcony]]>><</link>>

:: My Balcony
<<location "my_balcony">>
<<link [[回阁楼|My Loft]]>><</link>>
```

在自制地图或回家菜单里列出当前可用的住房。每次调用都会重新检查 `available`。

```twee
<<for _home range maplebirch.tool.patch.location.homes()>>
  <<link _home.name _home.passage>><</link>><br>
<</for>>
```

| 配置                 | 用途                                                          |
| -------------------- | ------------------------------------------------------------- |
| `parent`、`descr`    | 已有的上级地点 ID 和可选的显示名。同名原版地点保留原样。      |
| `location: false`    | 作为子地点，沿用上级的 `$location`。默认使用新地点自己的 ID。 |
| `area`、`bus`        | 设为 `true` 时，将该地点设为区域或街区。                      |
| `outside`、`tanning` | 指定室外或室内及日晒系数。住房默认在室内。                    |
| `housing`            | `passage` 为回家段落，省略 `available` 时始终列出。           |

> [!NOTE]
> `homes()` 返回模组登记的可用住房，每项包含 `id`、`name` 和 `passage`。租约、钥匙和其他进门路径由剧情管理。原版孤儿院的睡眠事件不会自动移到新住房。

纯数据可写入 `params.framework.places`，键为地点 ID，值为上表配置。需要动态判断时使用脚本。

`params.framework.locations` 仍用于钓点。更换背景图使用下方的 `configure`。

### 地点图片

地点配置用于修改或补充原版 `setup.LocationImages` 和 `setup.Locations`，适合根据天气、时间、事件状态等条件，为地点添加不同图层或替换图片配置。

#### 图片配置接口

```javascript
maplebirch.tool.patch.location.configure(locationId, config, options);
```

#### 图片示例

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

这会向 `lake_ruin` 的 `base.bloodmoon` 配置中合并一个条件。

#### 图片参数

`locationId` 指定地点，`config` 定义图片，`options` 控制合并方式。

##### locationId

地点 ID，对应原版 `setup.LocationImages` 中的键名，例如 `'lake_ruin'`。

##### config

地点图片配置：

| 字段            | 说明                         |
| :-------------- | :--------------------------- |
| `condition`     | 条件函数，返回是否使用该配置 |
| `folder`        | 图片文件夹                   |
| `base`          | 基础层                       |
| `emissive`      | 自发光层                     |
| `reflective`    | 反射层                       |
| `layerTop`      | 顶层                         |
| `weather`       | 雾、雨滴飞溅和地面边界       |
| `particles`     | 粒子配置数组                 |
| `customMapping` | 自定义地点映射               |

> [!IMPORTANT]
> `condition` 函数会在渲染期间被调用，请只做纯状态判断，避免在其中修改游戏变量或触发副作用。

> [!NOTE]
> `folder` 相对于原版 `img/misc/locations/`，图层元素需要提供 `image` 文件名。新增地点或使用 `overwrite: true` 时，未填写的天气字段会补为：关闭雾和雨滴飞溅、雾分布曲线为 `1`、两种地面边界的 `top` 和 `bottom` 均为 `0`；部分填写 `weather` 或边界时只补缺少的字段；普通合并已有地点不会重置原版天气配置。

##### options

| 字段        | 说明                                                      |
| :---------- | :-------------------------------------------------------- |
| `layer`     | 指定图层，如 `base`、`emissive`、`reflective`、`layerTop` |
| `element`   | 指定图层内元素                                            |
| `overwrite` | 是否覆盖整个地点配置                                      |

#### 图层条件

同时指定 `layer` 和 `element`，可以只添加或更新图层中的一个元素：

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

也可以添加顶层装饰：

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

#### 动画图层

假设 `forest_clearing` 已有图片目录和底图。将灯笼的连续帧横向拼在 `lantern.png` 里，每帧宽度与地点画布一致。把图片放进该地点的 `folder`，并打包进模组。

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

`image` 为文件名。`condition` 返回 `true` 时显示。静态指定帧用 `frame`（数字或返回数字的函数）。自动轮播用 `animation.frameDelay`，按原版约定填 50 毫秒的倍数。`animation.cycleDelay` 是两轮间的等待毫秒数，也可写返回数字的函数。`layer` 与 `element` 必须成对填写。`overwrite: true` 会替换整份地点配置，局部追加时省略。

#### 合并配置

不传 `layer` 和 `element` 时，会把 `config` 合并到该地点配置中。多次配置同一地点时，默认也会合并：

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

地面边界以图片底部为 `0`，按像素向上计数。启用雾或飞溅时，应按地点图片填写对应范围。

#### 覆盖配置

如果需要完全替换原地点配置：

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

#### 组合条件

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

### 古董

在启动脚本或 `boot.json` 中登记古董。玩家发现古董后，可以在「日志」的「古董」一栏查看记录，再到博物馆找温特捐赠。

> [!IMPORTANT]
> 框架登记古董的文本和初始状态 `notFound`。模组需提供图标、发现古董的剧情和 `Museum <name>` 段落，并在剧情中设置奖励。

#### 登记古董

```javascript
maplebirch.tool.patch.antiques.add(key, config);
```

每件古董使用唯一的 `key`。发现、对话和捐赠时使用同一个键。

新游戏和读档时只补齐缺失的条目，保留已记录的进度。

#### 脚本示例

```javascript
maplebirch.tool.patch.antiques.add('antiquemyitem', {
  hint: '温特提到一件遗物。',
  museum: '奇妙的遗物陈列在展台上。',
  name: 'Curious Relic',
  cn_name: '奇妙遗物',
  journal: '一件刻有花纹的遗物。',
  journalName: '小遗物',
  icon: 'antiques/my-relic.png'
});
```

#### 古董字段

| 字段          | 类型   | 必填   | 默认值 | 说明/示例                  |
| ------------- | ------ | ------ | ------ | -------------------------- |
| `hint`        | string | 是     | —      | 温特的提示文本             |
| `museum`      | string | 是     | —      | 古董放入博物馆后的展示文本 |
| `name`        | string | 是     | —      | 用于查找段落的英文名称     |
| `cn_name`     | string | 否     | —      | 中文显示名称               |
| `journal`     | string | 是     | —      | 日志描述                   |
| `journalName` | string | 否     | —      | 日志中使用的名称           |
| `icon`        | string | 是     | —      | 图标路径                   |
| `key`         | string | 仅数组 | —      | 数组配置时使用的唯一标识   |

> [!NOTE]
> `name` 会用于拼接原版入口 `Museum <name>`（即使在中文版中也是如此）。示例保留 `Curious Relic` 和 `Old Coin`，模组须提供 `Museum Curious Relic` 与 `Museum Old Coin` 两个段落；中文显示名称请填写在 `cn_name` 中，其余描述文本可直接写中文。

#### 发现与捐赠

古董状态仍由原版 `<<museumAntiqueStatus key status>>` 控制。通常按以下顺序变化。

```text
notFound -> found -> talk -> museum
```

`stolen` 和 `recovered` 分别表示失窃和追回。以下代码放在玩家首次取得古董的段落中。

```twee
<<set $antiqueMoney += 4000>>
<<museumAntiqueStatus "antiquemyitem" "found">>
```

温特本周的提示保存在 `$museum.antiqueHint`。卸载提供古董的模组后，框架会清除失效的当前提示。

重新启用模组时会恢复古董状态和已获得的日志提示。

#### 通过 boot.json 登记古董

对象映射写法，_推荐用于一次注册多个条目_：

```json
{
  "framework": {
    "antiques": {
      "antiquemyitem": {
        "hint": "温特提到一件遗物。",
        "museum": "奇妙的遗物陈列在展台上。",
        "name": "Curious Relic",
        "cn_name": "奇妙遗物",
        "journal": "一件刻有花纹的遗物。",
        "journalName": "小遗物",
        "icon": "antiques/my-relic.png"
      },
      "antiquemycoin": {
        "hint": "温特正在寻找一枚旧硬币。",
        "museum": "旧硬币陈列在一个小展柜中。",
        "name": "Old Coin",
        "cn_name": "旧硬币",
        "journal": "一枚旧硬币。",
        "icon": "antiques/my-coin.png"
      }
    }
  }
}
```

也可以引用 `.json`、`.yaml` 或 `.yml` 文件。文件内部可以使用同样的对象映射格式：

```json
{
  "framework": {
    "antiques": "data/antiques.yaml"
  }
}
```

数组写法也支持，但每一项必须带 `key`：

```yaml
- key: antiquemyitem
  hint: '温特提到一件遗物。'
  museum: 奇妙的遗物陈列在展台上。
  name: Curious Relic
  cn_name: 奇妙遗物
  journal: '一件刻有花纹的遗物。'
  journalName: 小遗物
  icon: antiques/my-relic.png
- key: antiquemycoin
  hint: '温特正在寻找一枚旧硬币。'
  museum: 旧硬币陈列在一个小展柜中。
  name: Old Coin
  cn_name: 旧硬币
  journal: '一枚旧硬币。'
  icon: antiques/my-coin.png
```

## 配置与 API 速查

| 字段       | 类型            | 必填 | 默认值 | 说明/示例            |
| ---------- | --------------- | ---- | ------ | -------------------- |
| `places`   | 键值对象 / 数组 | 否   | —      | `location.add`       |
| `antiques` | 键值对象 / 数组 | 否   | —      | `antiques.add`       |
| —          | JS 参数         | —    | —      | `location.configure` |

## 常见问题与排错

- 房间不在地图上？核对父地点 ID 和进入场景中的 `<<location>>`。
- 背景没有变化？核对 ZIP 中的路径与合并或替换选项。
- 没有可用住房？核对 `housing.passage` 与可用性条件。
