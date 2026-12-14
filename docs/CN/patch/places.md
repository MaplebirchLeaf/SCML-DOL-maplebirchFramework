# 地点与收藏

[指南目录](../README.md) · [English](../../EN/patch/places.md)

从学校走到街上，先看 `V.location` 什么时候改变。地点图片按自己的地点 ID 配置。物品捐给博物馆后，再到藏品页核对发现、捐赠和展示状态。

> [!TIP]
> 测试地点时来回切换条件。测试藏品时先检查未发现状态，再走一次发现与捐赠流程。

[调整地点图片](#调整地点图片) · [跟踪藏品状态](#跟踪藏品状态)

## 调整地点图片

地点配置用于修改或补充原版 `setup.LocationImages` 和 `setup.Locations`，适合根据天气、时间、事件状态等条件，为地点添加不同图层或替换图片配置。

### 使用入口

```javascript
maplebirch.tool.patch.location.configure(locationId, config, options);
```

### 最小写法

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

### 参数

#### locationId

地点 ID，对应原版 `setup.LocationImages` 中的键名，例如 `'lake_ruin'`。

#### config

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

#### options

| 字段        | 说明                                                      |
| :---------- | :-------------------------------------------------------- |
| `layer`     | 指定图层，如 `base`、`emissive`、`reflective`、`layerTop` |
| `element`   | 指定图层内元素                                            |
| `overwrite` | 是否覆盖整个地点配置                                      |

### 按图层添加条件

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

### 合并完整配置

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

### 覆盖配置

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

### 组合条件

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

## 跟踪藏品状态

用于向博物馆古董系统添加新的古董文本和收藏状态。

> [!IMPORTANT]
> 框架只负责注册文本和默认收藏状态（`notFound`），**不会**提供图标资源、发现剧情或奖励。模组仍需自行提供 `icon` 图标文件、发现剧情以及 `Museum <name>` 段落。

### 使用入口

```javascript
maplebirch.tool.patch.antiques.add(key, config);
```

在启动脚本中注册。框架在 `museumAntiqueText` 执行后合并文本，在 `museumdonate` 执行后调用原版 `museumAntiqueStatus`。新游戏及读档只补齐缺失的收集条目，保留已有进度。

`inject(data)` 是手动合并入口，返回传入的对象。通常无需调用。

### 最小示例

```javascript
maplebirch.tool.patch.antiques.add('antiquemyitem', {
  hint: '温特说：“找一件奇妙的小遗物吧。”',
  museum: '奇妙的遗物陈列在展台上。',
  name: 'Curious Relic',
  cn_name: '奇妙遗物',
  journal: '一件奇妙的小遗物。',
  journalName: '小遗物',
  icon: 'antiques/my-relic.png'
});
```

### 配置字段

| 字段          | 说明                       | 必填   |
| :------------ | :------------------------- | :----- |
| `hint`        | 温特的提示文本             | 是     |
| `museum`      | 古董放入博物馆后的展示文本 | 是     |
| `name`        | 真实名称（用于段落拼接）   | 是     |
| `cn_name`     | 中文显示名称               | 否     |
| `journal`     | 日志描述                   | 是     |
| `journalName` | 日志中使用的名称           | 否     |
| `icon`        | 图标路径                   | 是     |
| `key`         | 数组配置时使用的唯一标识   | 仅数组 |

> [!NOTE]
> `name` 会用于拼接原版入口 `Museum <name>`（即使在中文版中也是如此）。示例保留 `Curious Relic` 和 `Old Coin`，模组须提供 `Museum Curious Relic` 与 `Museum Old Coin` 两个段落；中文显示名称请填写在 `cn_name` 中，其余描述文本可直接写中文。

### 状态流转

古董状态仍由原版 **`<<museumAntiqueStatus key status>>`** 控制。常见状态流转：

```text
notFound -> found -> talk -> museum
```

也存在 **`stolen`**、**`recovered`** 状态。发现古董的剧情需要在 passage 中自行编写：

```twine
<<set $antiqueMoney += 4000>>
<<museumAntiqueStatus "antiquemyitem" "found">>
```

在 DoL 0.5.14.1 中，Winter 本周的提示存放在 `$museum.antiqueHint`。卸载提供古董的模组后，框架会清除失效的当前提示。重新启用模组时会恢复古董状态和已获得的日记提示。

### boot.json

对象映射写法，_推荐用于一次注册多个条目_：

```json
{
  "framework": {
    "antiques": {
      "antiquemyitem": {
        "hint": "温特说：“找一件奇妙的小遗物吧。”",
        "museum": "奇妙的遗物陈列在展台上。",
        "name": "Curious Relic",
        "cn_name": "奇妙遗物",
        "journal": "一件奇妙的小遗物。",
        "journalName": "小遗物",
        "icon": "antiques/my-relic.png"
      },
      "antiquemycoin": {
        "hint": "温特说：“找一枚小小的旧硬币吧。”",
        "museum": "旧硬币陈列在一个小展柜中。",
        "name": "Old Coin",
        "cn_name": "旧硬币",
        "journal": "一枚小小的旧硬币。",
        "icon": "antiques/my-coin.png"
      }
    }
  }
}
```

也可以引用 **`.json`**、**`.yaml`** 或 **`.yml`** 文件。文件内部可以使用同样的对象映射格式：

```json
{
  "framework": {
    "antiques": "data/antiques.yaml"
  }
}
```

数组写法也支持，但每一项必须带 **`key`**：

```yaml
- key: antiquemyitem
  hint: '温特说：“找一件奇妙的小遗物吧。”'
  museum: 奇妙的遗物陈列在展台上。
  name: Curious Relic
  cn_name: 奇妙遗物
  journal: '一件奇妙的小遗物。'
  journalName: 小遗物
  icon: antiques/my-relic.png
- key: antiquemycoin
  hint: '温特说：“找一枚小小的旧硬币吧。”'
  museum: 旧硬币陈列在一个小展柜中。
  name: Old Coin
  cn_name: 旧硬币
  journal: '一枚小小的旧硬币。'
  icon: antiques/my-coin.png
```

---

[指南目录](../README.md) · [English](../../EN/patch/places.md)
