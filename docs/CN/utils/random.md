# 随机数与种子

[指南目录](../README.md) · [English](../../EN/utils/random.md)

`maplebirch.tool.rand` 生成可复现的随机序列。单次抽取可以直接保存结果，连续抽取则保存生成器状态。

正态分布等数值采样见[数值计算](numpy.md)。

[随机工具选择](#随机工具选择) · [生成器接口](#生成器接口) · [回退与恢复](#回退与恢复) · [保存生成器状态](#保存生成器状态) · [随机遭遇示例](#随机遭遇示例)

## 从同一个种子复现点数

在游戏控制台运行。重设种子会回到序列起点。要接着上次的结果抽取，保存生成器状态。

```javascript
const rng = maplebirch.tool.rand.create();
rng.seed = 12345;
const first = rng.int(1, 6);
rng.seed = 12345;
console.log(first === rng.int(1, 6)); // true
```

## 抽取与保存

### 随机工具选择

| 需求                           | 入口                                  |
| ------------------------------ | ------------------------------------- |
| 临时取值或抽选一项             | [`random` 和 `either`](values.md)     |
| 固定种子、回退或读档后继续抽取 | `maplebirch.tool.rand.create`         |
| 按指定分布采样                 | [`maplebirch.numpy.random`](numpy.md) |

### 创建生成器

```javascript
const rng = maplebirch.tool.rand.create();
```

也可以传入可保存的状态对象：

```javascript
V.myMod ??= {};
V.myMod.rand ??= {};

const rng = maplebirch.tool.rand.create(V.myMod.rand);
```

> [!TIP]
> 读档后再用 `V.myMod.rand` 创建生成器，就能接着上次的顺序抽取。每次都传一个新的 `{}` 会丢掉之前的进度。

#### 基本示例

```javascript
const rng = maplebirch.tool.rand.create();

rng.seed = 12345;

const percent = rng.percent(); // 1-100
const index = rng.int(5); // 0-5
```

#### 按人物标识生成种子

从稳定的人物标识生成种子。每次重建都会从相同的第一项开始，切换槽位也可以保持同一发型。

```javascript
const { rand } = maplebirch.tool;
const rng = rand.create({ seed: rand.seedOf('per:cafe:clerk') });
const style = rng.int(0, 3);
```

这里可能得到 0、1、2、3。需要正态分布时，把同一个生成器传给 [`maplebirch.numpy.random.from(rng)`](numpy.md)。

### 生成器接口

| API                                   | 说明                           |
| :------------------------------------ | :----------------------------- |
| `maplebirch.tool.rand.create(state?)` | 创建随机数生成器               |
| `rng.seed`                            | 获取或重置种子                 |
| `rng.int(max)`                        | 生成 `0-max` 的整数            |
| `rng.int(min, max)`                   | 指定两端，包含上下界，允许负数 |
| `rng.unit()`                          | 抽取 `[0, 1)` 内的浮点数       |
| `rng.pick(items)`                     | 从数组中取一项，保留原数组     |
| `rng.pluck(items)`                    | 从原数组中取出并删除一项       |
| `rng.shuffle(items)`                  | 原地洗牌并返回同一个数组       |
| `rng.percent()`                       | 生成 `1-100` 的整数            |
| `rng.back(steps?)`                    | 把随机历史指针向后回退         |
| `rng.forward(steps?)`                 | 在已生成的历史中把指针向前恢复 |
| `rng.history`                         | 已生成结果的副本               |
| `rng.index`                           | 当前历史指针                   |

`int(max)` 和 `percent()` 每调用一次都会推进随机指针。

#### 设置种子

设置 `seed` 会清空历史并重新开始随机序列：

```javascript
const rng = maplebirch.tool.rand.create();

rng.seed = 42;

const a = rng.percent();
const b = rng.percent();
```

使用相同种子会得到相同的随机序列：

```javascript
function roll(seed) {
  const rng = maplebirch.tool.rand.create();
  rng.seed = seed;
  return [rng.percent(), rng.percent(), rng.percent()];
}

roll(100); // 每次结果一致
roll(100); // 与上方一致
```

`reset(seed)` 和给 `seed` 赋值一样，都会清空历史并把指针归零。省略种子时使用当前时间。历史最多保留 100 次抽取，`back` 和 `forward` 只能在这段历史内移动。

```javascript
const rng = maplebirch.tool.rand.create();
rng.reset(42);
const first = rng.int(1, 6);
rng.reset(42);
console.log(rng.int(1, 6) === first);
```

#### 百分比判定

`percent()` 返回 `1-100`，适合百分比判断。

```javascript
V.myMod ??= {};
V.myMod.rand ??= {};

const rng = maplebirch.tool.rand.create(V.myMod.rand);

if (rng.percent() <= 30) {
  setup.myMod.triggerRareEvent();
}
```

#### 范围与抽取

`int(max)` 返回 `0` 到 `max` 之间的整数，最大值包含在结果范围内。

```javascript
const index = rng.int(4); // 0, 1, 2, 3, 4
const value = rng.int(100); // 0-100
```

同一班次需要安排两项不同的工作，可以从候选列表里依次抽出。

```javascript
const tasks = ['counter', 'kitchen', 'cleanup'];
const first = rng.pluck(tasks); // 移除已分配的工作
const second = rng.pluck(tasks);
const delay = rng.int(-5, 10); // 允许提前五分钟或迟到十分钟
```

空数组调用 `pick` 或 `pluck` 会返回 `undefined`，不消耗随机数。`shuffle` 对长度为 n 的非空数组抽取 n − 1 次。

[正态分布与读档](numpy.md) 说明如何将同一随机源交给 `maplebirch.numpy.random.from(rng)`。

### 回退与恢复

```mermaid
flowchart LR
  Roll["int() / percent()"] --> Check{"index < history.length?"}
  Check -- "是" --> Reuse["复用 history[index++]"]
  Check -- "否" --> Gen["推进种子并追加到 history (上限 100)"]
  Back["back(steps)"] --> MoveBack["index 向后回退 (下限 0)"]
  Forward["forward(steps)"] --> MoveFwd["index 在已有 history 内向前移动"]
```

`back(steps)` 只移动历史指针。之后再次取随机数，会复用已经生成过的历史结果。

```javascript
const first = rng.percent();
const second = rng.percent();

rng.back(1);

const again = rng.percent(); // 与 second 相同
```

`forward(steps)` 只会在已经生成过的历史里向前移动指针，不会生成新的随机数。

```javascript
rng.back(2);
rng.forward(1);
```

> [!NOTE]
> 最多能回看最近 100 次结果。设置 `rng.seed` 会清空历史，计数 `index` 从 `0` 重新开始。

这适合调试、历史回退，或在某些流程中重新计算同一次随机结果。

### 保存生成器状态

如果希望随机序列跟随存档，推荐保存完整状态对象：

```javascript
V.myMod ??= {};
V.myMod.rand ??= {};

const rng = maplebirch.tool.rand.create(V.myMod.rand);
```

状态对象包含 `seed`、`history` 和 `index`。如果只保存 `seed`，可以复现从头开始的序列。

如果保存完整状态，则可以精确恢复已经走过的随机历史。

### 随机遭遇示例

```javascript
function createEncounterRng() {
  V.myMod ??= {};
  V.myMod.encounterRand ??= {};

  return maplebirch.tool.rand.create(V.myMod.encounterRand);
}

function randomEncounter() {
  const rng = createEncounterRng();
  const roll = rng.percent();

  if (roll <= 20) return 'weakEnemy';
  if (roll <= 60) return 'normalEnemy';
  if (roll <= 85) return 'treasure';
  return 'specialEvent';
}
```

#### 固定物品池

```javascript
function generateLoot(seed) {
  const rng = maplebirch.tool.rand.create();
  rng.seed = seed;

  const types = ['weapon', 'armor', 'potion', 'ring'];
  const type = types[rng.int(types.length - 1)];
  const rarityRoll = rng.percent();

  let rarity = 'common';
  if (rarityRoll <= 5) rarity = 'legendary';
  else if (rarityRoll <= 20) rarity = 'rare';

  return {
    type,
    rarity,
    value: rng.int(100) + 1
  };
}
```

## 配置与 API 速查

| 字段            | 类型 | 必填 | 默认值 | 说明/示例              |
| --------------- | ---- | ---- | ------ | ---------------------- |
| `create(state)` | 对象 | —    | 新状态 | 传入存档对象继续序列   |
| `seed`          | 数字 | —    | —      | 明确设置种子，复现抽样 |

## 常见问题与排错

- 重进场景结果变化？把一次抽样的结果保存下来。
- 读档后序列错位？重新从当前存档对象创建生成器。
- 同样种子结果不同？核对抽样调用的顺序和次数。
