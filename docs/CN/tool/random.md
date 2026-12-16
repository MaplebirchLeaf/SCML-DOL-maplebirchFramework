# 随机数

[指南目录](../README.md) · [English](../../EN/tool/random.md)

玩家刷新同一个选项时，抽到的书要不要换？只允许抽一次，就把结果写进 `V`。需要按同一顺序继续抽取，才保存随机数生成器的状态。

> [!TIP]
> 调试时把抽取次数也记下来。一次额外的界面查询就可能改变后面的结果。

## 用来做什么

`maplebirch.tool.rand` 用于创建可复现的随机数生成器。它适合需要保存种子、回放随机结果、回退随机流程或调试随机事件的场景。

如果只是临时取一个普通随机数，可以使用 [工具函数](values.md) 中的 `random()` 或 `either()`。如果希望 _同一个状态产生同一串结果_，使用 **`maplebirch.tool.rand.create()`**。

## 使用入口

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
> `create(state)` 会直接使用传入对象作为内部状态，因此把 `V` 中的对象交给随机系统，即可让随机序列跟随存档自动保存与恢复。

## 最小示例

```javascript
const rng = maplebirch.tool.rand.create();

rng.seed = 12345;

const percent = rng.percent(); // 1-100
const index = rng.int(5); // 0-5
```

## API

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

## 设置种子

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

## 百分比判定

`percent()` 返回 `1-100`，适合百分比判断。

```javascript
V.myMod ??= {};
V.myMod.rand ??= {};

const rng = maplebirch.tool.rand.create(V.myMod.rand);

if (rng.percent() <= 30) {
  setup.myMod.triggerRareEvent();
}
```

## 范围随机数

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

空数组调用 `pick` 或 `pluck` 会返回 `undefined`，不消耗随机数。`shuffle` 对长度为 n 的非空数组抽取 n − 1 次。[正态分布与读档](numpy.md) 说明如何将同一随机源交给 `maplebirch.numpy.random.from(rng)`。

## 回退与恢复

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
> 内部历史最多保留最近 100 条记录；超出时最早的记录会被丢弃。赋值 `rng.seed = ...` 会清空历史并把 `index` 重置为 `0`。

这适合调试、历史回退，或在某些流程中重新计算同一次随机结果。

## 保存到存档

如果希望随机序列跟随存档，推荐保存完整状态对象：

```javascript
V.myMod ??= {};
V.myMod.rand ??= {};

const rng = maplebirch.tool.rand.create(V.myMod.rand);
```

状态对象包含 `seed`、`history` 和 `index`。如果只保存 `seed`，可以复现从头开始的序列。如果保存完整状态，则可以精确恢复已经走过的随机历史。

## 示例：随机遭遇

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

## 示例：固定道具池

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

---

[指南目录](../README.md) · [English](../../EN/tool/random.md)
