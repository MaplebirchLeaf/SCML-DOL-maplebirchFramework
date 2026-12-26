# 数值计算

[指南目录](../README.md) · [English](../../EN/utils/numpy.md)

`maplebirch.numpy` 提供数组、矩阵、统计和概率分布函数。输入与输出使用数字和普通数组。

示例中的 `np` 是局部变量。

[数组与坐标轴](#数组与坐标轴) · [统计与曲线](#统计与曲线) · [矩阵](#矩阵) · [随机分布与读档](#随机分布与读档)

## 比较行合计与列合计

在游戏控制台运行。每行代表一天，两列分别记录上午和下午的人次。

```javascript
const visits = [
  [12, 8],
  [9, 14]
];
console.log(maplebirch.numpy.sum(visits, 1)); // [20, 23]
console.log(maplebirch.numpy.sum(visits, 0)); // [21, 22]
```

## 数组、统计与采样

### 按行统计示例

示例中每行代表一天，两列分别记录早班和晚班客流量。`axis = 1` 表示分别汇总每一行。

```javascript
const np = maplebirch.numpy;
const visits = [
  [12, 8],
  [9, 14],
  [11, 10]
]; // 每行一天，每列一个班次
const daily = np.sum(visits, 1); // [20, 23, 21]
const busiest = np.argmax(daily); // 1，第二天
const workload = np.matmul(visits, [1, 1.5]); // [24, 30, 26]
```

> [!NOTE]
> 这是框架内置的 TypeScript 数值工具，只提供部分 NumPy 同名操作，无需安装 Python。

### 数组与坐标轴

```javascript
const np = maplebirch.numpy;
const shifts = np.reshape(np.arange(1, 13), [2, 3, -1]); // 两周，每周三天，自动推算班次数
np.shape(shifts); // [2, 3, 2]
np.sum(shifts, -1); // [[3, 7, 11], [15, 19, 23]]
np.mean(shifts); // 6.5
```

省略 `axis` 会统计所有数字。二维表用 `0` 按列汇总，用 `1` 按行汇总，`-1` 始终指最后一维。

数组各行长度必须一致。`reshape` 按行读取，只允许一个维度写成 `-1`。

| 入口                                                                     | 用法                                                                              |
| ------------------------------------------------------------------------ | --------------------------------------------------------------------------------- |
| `array(a)`、`shape(a)`、`flatten(a)`                                     | 复制数值数组、查看各维长度、展开为一维                                            |
| `zeros(shape)`、`ones(shape)`、`full(shape, value)`                      | 用指定值填表。`shape` 可以是长度或各维长度组成的数组                              |
| `eye(rows, cols?)`、`fromfunction(fn, shape)`                            | 生成单位矩阵，或用坐标计算每个值，例如 `np.fromfunction((i, j) => i + j, [2, 3])` |
| `arange(start, stop, step?)`、`linspace(start, stop, count?, endpoint?)` | 前者不含终点，`arange(5)` 从 0 开始。后者默认生成含两端的 50 个等距点             |
| `transpose(a, axes?)`                                                    | 默认反转各轴。`transpose(shifts, [1, 0, 2])` 将天数排到最前                       |
| `add`、`subtract`、`multiply`、`divide`                                  | 逐项计算，从末轴对齐。长度为 1 的维度可以重复使用                                 |
| `clip(a, low, high)`                                                     | 将数值限制在给定范围内                                                            |

> [!TIP]
> `np.multiply([[12, 8]], [1, 1.5])` 保留两列，结果是 `[[12, 12]]`。`np.matmul([[12, 8]], [1, 1.5])` 将两列相加，结果是 `[24]`。

### 统计与曲线

```javascript
const np = maplebirch.numpy;
const prices = [10, 16, 13, 19];
np.diff(prices); // [6, -3, 6]，相邻两天的变化
np.movingAverage(prices, 3); // [13, 16]，满三天才产生第一个结果
np.percentile(prices, 75); // 16.75
np.interp(25, [0, 50, 100], [1, 1.4, 2]); // 熟练度 25 对应 1.2 倍收益
```

| 入口                                               | 说明                                                                  |
| -------------------------------------------------- | --------------------------------------------------------------------- |
| `sum`、`mean`、`median`、`min`、`max`              | 第二个参数可指定轴                                                    |
| `argmin`、`argmax`                                 | 返回从 0 开始的索引，并列时取第一次出现的位置                         |
| `var(a, axis?, ddof?)`、`std(a, axis?, ddof?)`     | 默认计算总体方差、标准差。样本标准差用 `np.std(prices, undefined, 1)` |
| `quantile(a, q, axis?)`、`percentile(a, p, axis?)` | 线性插值。`q` 取 0 到 1，`p` 取 0 到 100                              |
| `average(values, weights)`                         | 一维加权平均，权重和不能为 0                                          |
| `cumsum(a)`、`diff(a)`、`movingAverage(a, window)` | 一维累计和、相邻差值和滑动平均                                        |
| `interp(x, xp, fp)`                                | 一维分段线性插值。坐标 `xp` 严格递增，查询点超出范围时取对应端点值    |

### 矩阵

`dot` 计算两个等长向量的点积，`matmul` 支持矩阵乘向量或矩阵。`linalg.norm` 计算向量的欧氏范数或矩阵的 Frobenius 范数。

方阵可用 `linalg.det` 求行列式、`linalg.inv` 求逆、`linalg.solve` 解线性方程组。

```javascript
const np = maplebirch.numpy;
// 一份茶和两份点心共 11，三份茶和一份点心共 13。
const [tea, snack] = np.linalg.solve(
  [
    [1, 2],
    [3, 1]
  ],
  [11, 13]
); // 3 和 4
```

> [!CAUTION]
> 这组方法面向小型游戏数据。使用 JavaScript 双精度数字，比较小数时应考虑舍入误差。奇异矩阵无法求逆或得到唯一解。

### 随机分布与读档

```javascript
const np = maplebirch.numpy;
// 在结算事件中执行。读档或回退后，重新从当前故事变量取得状态。
V.cafe ??= {};
V.cafe.rng ??= { seed: 42 };
const rng = maplebirch.tool.rand.create(V.cafe.rng);
const sampler = np.random.from(rng);
V.cafe.visits = Math.max(0, Math.round(sampler.normal(20, 4)));
```

`np.random` 默认调用 `Math.random()`。传给 `from` 的对象需提供返回值在 `[0, 1)` 内的 `unit()` 方法。

只把状态和结算结果存入 `V`。界面重绘直接读取 `V.cafe.visits`，避免多消耗一次剧情随机数。

| 入口                                | 说明                                            |
| ----------------------------------- | ----------------------------------------------- |
| `normal(mean = 0, std = 1, size?)`  | 正态分布。每个样本消耗两次抽取                  |
| `uniform(low = 0, high = 1, size?)` | 均匀分布                                        |
| `integers(low, high?, size?)`       | 整数抽取，上界不含在内。`integers(6)` 取 0 到 5 |
| `exponential(scale = 1, size?)`     | 指数分布，可用于模拟等待时间                    |

省略 `size` 返回一个数字。`normal(20, 4, 7)` 生成七个样本，`normal(20, 4, [7, 2])` 直接生成七天、每天两班的表格。

## 配置与 API 速查

| 字段                | 类型       | 必填 | 默认值           | 说明/示例    |
| ------------------- | ---------- | ---- | ---------------- | ------------ |
| `sum(values, axis)` | 数组、数字 | —    | 省略时归约所有值 | 沿指定轴归约 |
| `shape(values)`     | 数组       | —    | —                | 返回数组维度 |

## 常见问题与排错

- 坐标轴弄反？先检查 `shape`。
- 矩阵乘法报错？核对内侧维度。
- 读档后要固定结果？保存采样结果。
