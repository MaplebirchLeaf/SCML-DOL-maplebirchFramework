# 通用工具函数

[指南目录](../README.md) · [English](../../EN/utils/values.md)

`maplebirch.utils` 提供复制、比较、合并、查询和格式转换等操作。合并会修改目标对象。

需要保留模板时，先用 `clone` 复制。

[函数索引](#函数索引) · [clone](#clone) · [fill](#fill) · [loadImage](#loadimage) · [SelectCase](#selectcase) · [全局函数](#全局函数)

## 复制后修改列表

在游戏控制台查看两份数据。副本多一个地点，原模板保持不变。

```javascript
const template = { labels: ['forest'] };
const copy = maplebirch.utils.clone(template);
copy.labels.push('beach');
console.log(template.labels.length, copy.labels.length); // 1 2
```

## 按用途查函数

### 调用方式

对已有值操作时，优先使用 `maplebirch.utils` 函数式工具。数组与字符串的实例方法（`contains`/`convert` 等）仍然保留：

```javascript
const source = {
  sidebar: { enabled: true },
  labels: ['beast', 'forest']
};

// 原始配置留作默认值，修改副本不会改变它。
const copy = maplebirch.utils.clone(source);
copy.sidebar.enabled = false;
console.log(source.sidebar.enabled); // true

// 深度比较内容；两个不同对象也可以相等。
const same = maplebirch.utils.equal(source, copy); // false

// 数组与字符串的实例工具仍然可以使用。
const labels = ['beast', 'forest'];
const ok = labels.contains('beast'); // true
const key = 'My Text'.convert('snake'); // 'my_text'
```

创建新对象或新数组时，使用静态方法：

```javascript
const defaultOptions = { sidebar: { enabled: true, width: 240 } };
const userOptions = { sidebar: { width: 320 } };
const options = Object.merge(defaultOptions, userOptions);
// options: { sidebar: { enabled: true, width: 320 } }
// defaultOptions.sidebar.width: 240

const baseList = ['home', 'school'];
const modList = ['schoolNote:library'];
const list = Array.append(baseList, modList);
// list: ['home', 'school', 'schoolNote:library']
// baseList: ['home', 'school']
```

数值工具放在 `Math` 上：

```javascript
const input = 145;
const value = Math.clamp(input, 0, 100); // 100
```

#### 实例方法与静态方法

> [!WARNING]
> `maplebirch.utils.merge`、`append`、`cover` 都会**修改并返回第一个参数**。如果你不想影响原数据，请改用 `Object.merge()`、`Object.append()`、`Object.cover()`、`Array.merge()`、`Array.append()`、`Array.cover()` 静态方法。

处理对象时，先决定是否要保留原数据。它们对数组的处理不同：

```javascript
const source = { list: [3] };

// 各用一份新目标，方便对比三种结果。
const merged = maplebirch.utils.merge({ list: [1, 2] }, source); // 按下标合并，结果 [3, 2]。
const appended = maplebirch.utils.append({ list: [1, 2] }, source); // 追加，结果 [1, 2, 3]。
const covered = maplebirch.utils.cover({ list: [1, 2] }, source); // 替换整个数组，结果 [3]。
```

普通对象上没有 `obj.merge()`、`obj.append()`、`obj.cover()`，也没有实例 `clone()` 或 `equal()`。数组的 `contains`/`either` 与字符串的 `contains`/`convert` 实例方法仍然保留。

静态方法会创建一个新的对象或数组：

```javascript
const defaults = { sidebar: { enabled: true, width: 240 } };
const current = { sidebar: { width: 320 } };
const next = Object.merge(defaults, current); // { sidebar: { enabled: true, width: 320 } }

const base = ['home'];
const extra = ['schoolNote:library'];
const list = Array.append(base, extra); // ['home', 'schoolNote:library']
```

如果你不想影响原数据，优先使用 `Object.merge()`、`Object.append()`、`Object.cover()`、`Array.merge()`、`Array.append()`、`Array.cover()`。

### 函数索引

| 方法                                                | 说明                                           |
| :-------------------------------------------------- | :--------------------------------------------- |
| `maplebirch.utils.clone(source, deep, proto)`       | 克隆值                                         |
| `maplebirch.utils.equal(a, b)`                      | 深度比较                                       |
| `maplebirch.utils.defaults(target, defaults)`       | 只补缺失字段，保留已有数组和显式的 `null`      |
| `maplebirch.utils.fill(target, defaults)`           | [只补缺失值](#fill)                            |
| `maplebirch.utils.merge(target, ...sources)`        | 递归合并，数组按下标合并                       |
| `maplebirch.utils.append(target, ...sources)`       | 递归合并，数组追加                             |
| `maplebirch.utils.cover(target, ...sources)`        | 递归合并，数组替换                             |
| `maplebirch.utils.mergefn(target, fn, ...sources)`  | 带过滤函数的 `merge`                           |
| `maplebirch.utils.appendfn(target, fn, ...sources)` | 带过滤函数的 `append`                          |
| `maplebirch.utils.coverfn(target, fn, ...sources)`  | 带过滤函数的 `cover`                           |
| `Object.merge(...sources)`                          | 创建新对象并 merge（静态方法）                 |
| `Object.append(...sources)`                         | 创建新对象并 append（静态方法）                |
| `Object.cover(...sources)`                          | 创建新对象并 cover（静态方法）                 |
| `Array.merge(...sources)`                           | 创建新数组并 merge（静态方法）                 |
| `Array.append(...sources)`                          | 创建新数组并 append（静态方法）                |
| `Array.cover(...sources)`                           | 创建新数组并 cover（静态方法）                 |
| `array.contains(value, mode, opt)`                  | 判断数组是否包含（数组实例方法）               |
| `array.either(weights, allowNull)`                  | 从数组随机取一个元素，可带权重（数组实例方法） |
| `string.convert(mode, opt)`                         | 字符串格式转换（字符串实例方法）               |
| `Math.random(max)`                                  | `0` 到 `max` 的整数                            |
| `Math.random(min, max, float)`                      | `min` 到 `max` 的随机数                        |
| `Math.clamp(value, min, max, fallback)`             | 限制数值范围                                   |
| `loadImage(src)`                                    | 检查或加载图片资源                             |

表中 `Object.*`/`Array.*` 是静态方法，`array.*`/`string.*` 是数组/字符串实例方法，均仍可用。`maplebirch.utils.*` 是函数式调用。

要判断普通对象是否包含某值，先取 `Object.values(obj)` 再用数组 `contains`。

### clone

```javascript
const source = { sidebar: { enabled: true } };

const deepCopy = maplebirch.utils.clone(source); // 嵌套对象也复制。
const shallowCopy = maplebirch.utils.clone(source, false); // 只复制顶层，sidebar 仍与 source 共用。
const plainCopy = maplebirch.utils.clone(source, true, false); // 深拷贝，同时不保留对象原型。

console.log(deepCopy.sidebar === source.sidebar); // false
console.log(shallowCopy.sidebar === source.sidebar); // true
```

参数：

| 参数    | 默认   | 说明           |
| :------ | :----- | :------------- |
| `deep`  | `true` | 是否深拷贝     |
| `proto` | `true` | 是否保留原型链 |

支持普通对象、数组、`Date`、`RegExp`、`Map`、`Set`、`ArrayBuffer`、`DataView` 和 TypedArray。

`clone()` 可以复制带循环引用的对象。需要保留的值请放在普通数据字段中，隐藏的不可枚举属性不会复制。

### equal

```javascript
const dataA = { trust: 25, tags: ['friend'] };
const dataB = { trust: 25, tags: ['friend'] };

console.log(dataA === dataB); // false
const same = maplebirch.utils.equal(dataA, dataB); // true
```

`equal()` 使用深度比较，适合比较对象、数组、嵌套结构。它比 `===` 更适合判断配置内容是否一致。

### fill

`maplebirch.utils.fill(target, defaults)` 原地补齐值为 `undefined` 的字段。嵌套普通对象继续向下补，已有数组、`null`、`false` 和 `0` 会保留。适合给存档补新选项。

```javascript
const prefs = { hints: false, count: 0, menu: { tabs: ['map'] } };
const result = maplebirch.utils.fill(prefs, {
  hints: true,
  count: 5,
  menu: { tabs: ['home'], compact: true }
});
console.log(result === prefs, prefs.menu);
```

结果是 `true` 和 `{ tabs: ['map'], compact: true }`。默认值对象中的新数组会被复制。

### merge / append / cover

这三个函数都会递归合并对象，区别主要在数组处理方式。

```javascript
maplebirch.utils.merge(
  {
    list: [1, 2]
  },
  {
    list: [3]
  }
); // { list: [3, 2] }
maplebirch.utils.append(
  {
    list: [1, 2]
  },
  {
    list: [3]
  }
); // { list: [1, 2, 3] }
maplebirch.utils.cover(
  {
    list: [1, 2]
  },
  {
    list: [3]
  }
); // { list: [3] }
```

对象会递归合并：

```javascript
const result = Object.merge(
  {
    npc: {
      enabled: true,
      count: 2
    }
  },
  {
    npc: {
      count: 4
    }
  }
);
// { npc: { enabled: true, count: 4 } }
```

多个来源会按顺序合并，后面的来源优先：

```javascript
const options = Object.merge(defaults, modDefaults, playerOptions);
```

#### mergefn / appendfn / coverfn

过滤版本会在每个字段合并前调用过滤函数。

```javascript
maplebirch.utils.mergefn(
  target,
  (key, value, depth, targetValue) => targetValue === undefined,
  source
);
```

过滤函数参数：

| 参数          | 说明                       |
| :------------ | :------------------------- |
| `key`         | 当前字段名                 |
| `value`       | 来源对象中的值             |
| `depth`       | 当前递归深度，第一层为 `1` |
| `targetValue` | 目标对象中已有的值         |

常见用法：

```javascript
// 只写入目标中没有的字段
maplebirch.utils.mergefn(
  target,
  (_key, _value, _depth, targetValue) => targetValue === undefined,
  source
);

// 只合并前两层
maplebirch.utils.mergefn(target, (_key, _value, depth) => depth <= 2, source);

// 跳过 null / undefined
maplebirch.utils.mergefn(target, (_key, value) => value != null, source);
```

### contains

数组：

```javascript
[1, 2, 3].contains(2); // true
[1, 2, 3].contains([1, 2], 'all'); // true
[1, 2, 3].contains([2, 4], 'any'); // true
[1, 2, 3].contains([4, 5], 'none'); // true
```

检查对象、`Set`、`Map` 的值时，先取出值数组，再调用数组实例方法 `contains`（普通对象、`Set`、`Map` 上没有 `contains` 实例方法）：

```javascript
Object.values({
  a: 1,
  b: 2
}).contains(2); // true
[...new Set(['a', 'b'])].contains('a'); // true
[...new Map([['key', 'value']]).values()].contains('value'); // true
```

字符串：

```javascript
'Hello World'.contains('World'); // true
'Hello World'.contains('hello', {
  case: false
}); // true
```

`mode` 可选：

| 模式   | 说明                         |
| :----- | :--------------------------- |
| `all`  | 传入数组时，所有值都必须存在 |
| `any`  | 任意一个值存在即可           |
| `none` | 所有值都不能存在             |

`options` 可选：

| 参数      | 默认    | 说明                     |
| :-------- | :------ | :----------------------- |
| `case`    | `true`  | 字符串比较是否区分大小写 |
| `deep`    | `false` | 是否使用深度比较         |
| `compare` | 无      | 自定义比较函数           |

示例：

```javascript
const list = [
  {
    id: 1
  },
  {
    id: 2
  }
];
list.contains(
  {
    id: 1
  },
  'any',
  {
    deep: true
  }
); // true
list.contains(2, 'any', {
  compare: (item, value) => item.id === value
}); // true
```

### random / either

`Math.random()` 保留原生无参数行为：

```javascript
Math.random(); // 0 到 1 的浮点数
```

带参数时使用框架扩展：

```javascript
Math.random(10); // 0 到 10 的整数
Math.random(5, 10); // 5 到 10 的整数
Math.random(5, 10, true); // 5 到 10 的浮点数
```

按权重选择：

```javascript
['rare', 'normal'].either([0.1, 0.9]);
```

允许返回 `null`：

```javascript
['a', 'b'].either(undefined, true);
```

需要可复现随机序列时，使用 [随机数系统](random.md)。

### convert

```javascript
'Hello World'.convert('snake'); // hello_world
'Hello World'.convert('kebab'); // hello-world
'hello world'.convert('pascal'); // HelloWorld
'hello world'.convert('camel'); // helloWorld
```

支持模式：

| 模式         | 示例          |
| :----------- | :------------ |
| `lower`      | `hello world` |
| `upper`      | `HELLO WORLD` |
| `capitalize` | `Hello world` |
| `title`      | `Hello World` |
| `camel`      | `helloWorld`  |
| `pascal`     | `HelloWorld`  |
| `snake`      | `hello_world` |
| `kebab`      | `hello-world` |
| `constant`   | `HELLO_WORLD` |

可选参数：

| 参数        | 默认   | 说明                             |
| :---------- | :----- | :------------------------------- |
| `delimiter` | 空格   | 拆分词语时优先使用的分隔符       |
| `acronym`   | `true` | `title` 模式下是否保留全大写缩写 |

```javascript
'NPC name'.convert('title'); // NPC Name
'NPC name'.convert('title', {
  acronym: false
}); // Npc Name
```

### Math.clamp

```javascript
Math.clamp('12.5', 0, 100); // 12.5
Math.clamp(120, 0, 100); // 100
Math.clamp(undefined, 0, 100, 10); // 10
```

`fallback` 只在输入无法转换成有限数字时使用。不传时使用较小边界值。

`min` 和 `max` 可以反过来传，框架会自动取正确区间：

```javascript
Math.clamp(5, 10, 0); // 5
```

### loadImage

```javascript
const result = await loadImage('img/myMod/icon.png');

if (result) {
  console.log('图片可用');
}
```

用 `await loadImage(src)` 取图片地址。模组里没有这张图时会尝试原路径。

结果为 `false` 时可以改用占位图。[替换图片后重新加载](../core/resources-and-diagnostics.md)。

> [!TIP]
> 重试已缓存的失败图片前，先调用 `maplebirch.host.modLoader.resources.clear(path)` 清除缓存。存在性查询、路径归一化见 [图片资源](../core/resources-and-diagnostics.md)。

### 字节与 Base64

这些函数适合云存档、导入导出、压缩数据、网络请求等场景。

```javascript
const bytes = textToBytes('hello');

const jsonBytes = jsonToBytes({
  ok: true
});
const data = bytesToJson(jsonBytes);

const base64 = bytesToBase64(bytes);
const bytesAgain = base64ToBytes(base64);
const buffer = base64ToArrayBuffer(base64);
```

| 函数                          | 说明                                     |
| :---------------------------- | :--------------------------------------- |
| `textToBytes(text)`           | 字符串转 `Uint8Array`                    |
| `jsonToBytes(value)`          | JSON 数据转字节                          |
| `bytesToJson(bytes)`          | 字节转 JSON 数据                         |
| `toArrayBuffer(bytes)`        | 从 `Uint8Array` 截取准确的 `ArrayBuffer` |
| `bytesToBase64(bytes)`        | 字节转 Base64                            |
| `base64ToBytes(base64)`       | Base64 转字节                            |
| `base64ToArrayBuffer(base64)` | Base64 转 `ArrayBuffer`                  |

### 文本与认证工具

```javascript
escapeHtmlText('<b>text</b>'); // &lt;b&gt;text&lt;/b&gt;
```

| 函数                            | 说明                               |
| :------------------------------ | :--------------------------------- |
| `basicAuth(username, password)` | 生成 Basic Auth 的 Base64 凭据部分 |
| `escapeHtmlText(value)`         | 转义 HTML 文本                     |

### widgets

`widgets()` 用于清理 `.twee` 文件导入后的外层 passage 声明。

```javascript
import Options from '@/twee/Options.twee';

const content = widgets(Options);
```

传入多个内容时返回数组：

```javascript
const list = widgets(Options, Cheats);
```

### SelectCase

`SelectCase` 适合把一组条件和结果写成链式结构。

```javascript
const result = new SelectCase()
  .case('wolf', '狼')
  .caseIn(['cat', 'dog'], '动物')
  .caseIncludes('NPC', '角色')
  .caseRegex(/^mod:/, '模组')
  .else('未知')
  .match(value);
```

> [!NOTE]
> 字符串和数值条件默认不能混用，需要混合判断时先使用 `casePredicate()`。数值范围要求有限且有序的边界。正则匹配不会改变传入表达式的 `lastIndex`。

TypeScript 可指定输入、结果和元数据类型：

```typescript
const rating = new SelectCase<number, string>().caseRange(0, 10, 'low').else('high');
const result: string | null = rating.match(5);
```

常用方法：

| 方法                             | 说明                       |
| :------------------------------- | :------------------------- |
| `case(value, result)`            | 精确匹配                   |
| `case(fn, result)`               | 使用函数判断               |
| `casePredicate(fn, result)`      | 使用函数判断，允许混合条件 |
| `caseRange(min, max, result)`    | 数值范围                   |
| `caseIn(values, result)`         | 值在数组中                 |
| `caseIncludes(text, result)`     | 字符串包含                 |
| `caseRegex(regex, result)`       | 正则匹配                   |
| `caseCompare(op, value, result)` | 比较运算                   |
| `else(result)`                   | 默认结果                   |
| `match(value, meta)`             | 执行匹配                   |

### 全局函数

常用工具也会挂到全局（与 `maplebirch.utils` 同名函数等价），适合旧脚本或简单场景：

```javascript
clone(source);
equal(a, b);
merge(target, source);
append(target, source);
cover(target, source);
contains(list, value);
random(1, 10);
either(list);
convert('Hello World', 'snake');
clamp(value, 0, 100);
loadImage(src);
```

新代码更推荐 `maplebirch.utils` 函数式写法或静态方法，因为阅读时更容易看出“谁是被操作的数据”。

## 配置与 API 速查

| 字段                     | 类型       | 必填 | 默认值 | 说明/示例    |
| ------------------------ | ---------- | ---- | ------ | ------------ |
| `clone(value)`           | 值         | —    | —      | 修改前复制   |
| `equal(a, b)`            | 值         | —    | —      | 按内容比较   |
| `merge / append / cover` | 目标、来源 | —    | —      | 修改目标对象 |

## 常见问题与排错

- 原对象被改了？先克隆再合并。
- 比较时不想判断引用？用 `equal` 比较内容。
- 需要可复现抽样？用带种子的生成器。
