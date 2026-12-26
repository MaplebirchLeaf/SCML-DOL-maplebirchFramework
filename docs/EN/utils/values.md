# Utility functions

[Guide index](../README.md) · [中文](../../CN/utils/values.md)

`maplebirch.utils` provides copying, comparison, merging, lookup and conversion functions. Merge operations modify their target.

[Function index](#function-index) · [clone](#clone) · [fill](#fill) · [loadImage](#loadimage) · [SelectCase](#selectcase) · [Global functions](#global-functions)

## Edit a copy of a list

Run this in the game console. Only the copy gains a second location.

```javascript
const template = { labels: ['forest'] };
const copy = maplebirch.utils.clone(template);
copy.labels.push('beach');
console.log(template.labels.length, copy.labels.length); // 1 2
```

## Functions by task

### Calling conventions

Use `maplebirch.utils` functions when operating on an existing value; array and string instance methods (`contains`/`convert`, etc.) are still available:

```javascript
const source = {
  sidebar: { enabled: true },
  labels: ['beast', 'forest']
};

// Keep the original defaults; editing the copy does not change them.
const copy = maplebirch.utils.clone(source);
copy.sidebar.enabled = false;
console.log(source.sidebar.enabled); // true

// Compare contents; separate objects can still be equal.
const same = maplebirch.utils.equal(source, copy); // false

// Array and string instance helpers remain available.
const labels = ['beast', 'forest'];
const ok = labels.contains('beast'); // true
const key = 'My Text'.convert('snake'); // 'my_text'
```

Use static methods when creating a new object or array:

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

Number helpers live on `Math`:

```javascript
const input = 145;
const value = Math.clamp(input, 0, 100); // 100
```

#### Instance and static methods

> [!WARNING]
> `maplebirch.utils.merge`, `append`, and `cover` all **modify and return their first argument**. Prefer `Object.merge()`, `Object.append()`, `Object.cover()`, `Array.merge()`, `Array.append()`, and `Array.cover()` when you do not want to mutate existing data.

First decide whether the original data should change. They differ in how they combine arrays:

```javascript
const source = { list: [3] };

// Use separate targets to compare the three results.
const merged = maplebirch.utils.merge({ list: [1, 2] }, source); // Merge by index: [3, 2].
const appended = maplebirch.utils.append({ list: [1, 2] }, source); // Append items: [1, 2, 3].
const covered = maplebirch.utils.cover({ list: [1, 2] }, source); // Replace the array: [3].
```

Plain objects do not have instance `merge()`, `append()`, `cover()`, `clone()` or `equal()` methods. The array instance methods `contains`/`either` and string instance methods `contains`/`convert` remain available.

Static methods create a new object or array:

```javascript
const defaults = { sidebar: { enabled: true, width: 240 } };
const current = { sidebar: { width: 320 } };
const next = Object.merge(defaults, current); // { sidebar: { enabled: true, width: 320 } }

const base = ['home'];
const extra = ['schoolNote:library'];
const list = Array.append(base, extra); // ['home', 'schoolNote:library']
```

Prefer `Object.merge()`, `Object.append()`, `Object.cover()`, `Array.merge()`, `Array.append()`, and `Array.cover()` when you do not want to mutate existing data.

### Function index

| Method                                              | Description                                              |
| :-------------------------------------------------- | :------------------------------------------------------- |
| `maplebirch.utils.clone(source, deep, proto)`       | Clone a value                                            |
| `maplebirch.utils.equal(a, b)`                      | Deep equality check                                      |
| `maplebirch.utils.defaults(target, defaults)`       | Fill missing fields, preserving arrays and `null`        |
| `maplebirch.utils.fill(target, defaults)`           | [Fill missing values](#fill)                             |
| `maplebirch.utils.merge(target, ...sources)`        | Recursive merge; arrays merge by index                   |
| `maplebirch.utils.append(target, ...sources)`       | Recursive merge; arrays append                           |
| `maplebirch.utils.cover(target, ...sources)`        | Recursive merge; arrays replace                          |
| `maplebirch.utils.mergefn(target, fn, ...sources)`  | Filtered `merge`                                         |
| `maplebirch.utils.appendfn(target, fn, ...sources)` | Filtered `append`                                        |
| `maplebirch.utils.coverfn(target, fn, ...sources)`  | Filtered `cover`                                         |
| `Object.merge(...sources)`                          | Create a new object and merge (static)                   |
| `Object.append(...sources)`                         | Create a new object and append (static)                  |
| `Object.cover(...sources)`                          | Create a new object and cover (static)                   |
| `Array.merge(...sources)`                           | Create a new array and merge (static)                    |
| `Array.append(...sources)`                          | Create a new array and append (static)                   |
| `Array.cover(...sources)`                           | Create a new array and cover (static)                    |
| `array.contains(value, mode, opt)`                  | Containment check (array instance)                       |
| `array.either(weights, allowNull)`                  | Pick a random item, optionally weighted (array instance) |
| `string.convert(mode, opt)`                         | Convert string case (string instance)                    |
| `Math.random(max)`                                  | Integer from `0` to `max`                                |
| `Math.random(min, max, float)`                      | Random number between `min` and `max`                    |
| `Math.clamp(value, min, max, fallback)`             | Clamp a number                                           |
| `loadImage(src)`                                    | Check or load an image resource                          |

In the table, `Object.*`/`Array.*` are static methods and `array.*`/`string.*` are array/string instance methods; all remain available. `maplebirch.utils.*` are functional calls.

To check whether a plain object contains a value, collect `Object.values(obj)` first and then use the array `contains`.

### clone

```javascript
const source = { sidebar: { enabled: true } };

const deepCopy = maplebirch.utils.clone(source); // Copy nested objects too.
const shallowCopy = maplebirch.utils.clone(source, false); // Copy the top level; sidebar is still shared.
const plainCopy = maplebirch.utils.clone(source, true, false); // Deep clone without retaining object prototypes.

console.log(deepCopy.sidebar === source.sidebar); // false
console.log(shallowCopy.sidebar === source.sidebar); // true
```

Arguments:

| Argument | Default | Description         |
| :------- | :------ | :------------------ |
| `deep`   | `true`  | Deep clone          |
| `proto`  | `true`  | Preserve prototypes |

Supports plain objects, arrays, `Date`, `RegExp`, `Map`, `Set`, `ArrayBuffer`, `DataView`, and TypedArray values.

`clone()` handles circular references. Put values you want to keep in regular data fields.

Hidden, non-enumerable properties are skipped.

### equal

```javascript
const dataA = { trust: 25, tags: ['friend'] };
const dataB = { trust: 25, tags: ['friend'] };

console.log(dataA === dataB); // false
const same = maplebirch.utils.equal(dataA, dataB); // true
```

`equal()` performs deep comparison, which is useful for objects, arrays, and nested structures.

### fill

`maplebirch.utils.fill(target, defaults)` fills `undefined` properties in place. It descends into plain objects and retains existing arrays, `null`, `false` and `0`. Use it to add new settings to a save.

```javascript
const prefs = { hints: false, count: 0, menu: { tabs: ['map'] } };
const result = maplebirch.utils.fill(prefs, {
  hints: true,
  count: 5,
  menu: { tabs: ['home'], compact: true }
});
console.log(result === prefs, prefs.menu);
```

Expect `true` and `{ tabs: ['map'], compact: true }`. New arrays from the defaults are copied.

### merge / append / cover

These functions recursively merge objects. Their main difference is array handling.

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

Objects are merged recursively:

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

Multiple sources are applied in order; later sources win:

```javascript
const options = Object.merge(defaults, modDefaults, playerOptions);
```

#### mergefn / appendfn / coverfn

Filtered variants call a filter before each field is merged.

```javascript
maplebirch.utils.mergefn(
  target,
  (key, value, depth, targetValue) => targetValue === undefined,
  source
);
```

Filter arguments:

| Argument      | Description                      |
| :------------ | :------------------------------- |
| `key`         | Current field name               |
| `value`       | Source value                     |
| `depth`       | Recursion depth, starting at `1` |
| `targetValue` | Existing target value            |

Examples:

```javascript
maplebirch.utils.mergefn(
  target,
  (_key, _value, _depth, targetValue) => targetValue === undefined,
  source
);
maplebirch.utils.mergefn(target, (_key, _value, depth) => depth <= 2, source);
maplebirch.utils.mergefn(target, (_key, value) => value != null, source);
```

### contains

Arrays:

```javascript
[1, 2, 3].contains(2); // true
[1, 2, 3].contains([1, 2], 'all'); // true
[1, 2, 3].contains([2, 4], 'any'); // true
[1, 2, 3].contains([4, 5], 'none'); // true
```

Objects, `Set`, and `Map` have no `contains` instance method. Collect their values into an array first, then call the array `contains`:

```javascript
Object.values({
  a: 1,
  b: 2
}).contains(2); // true
[...new Set(['a', 'b'])].contains('a'); // true
[...new Map([['key', 'value']]).values()].contains('value'); // true
```

Strings:

```javascript
'Hello World'.contains('World'); // true
'Hello World'.contains('hello', {
  case: false
}); // true
```

Modes:

| Mode   | Description                     |
| :----- | :------------------------------ |
| `all`  | Every provided value must exist |
| `any`  | At least one value must exist   |
| `none` | No provided value may exist     |

Options:

| Option    | Default | Description                      |
| :-------- | :------ | :------------------------------- |
| `case`    | `true`  | Case-sensitive string comparison |
| `deep`    | `false` | Use deep equality                |
| `compare` | None    | Custom comparison function       |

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

`Math.random()` keeps native behavior when called without arguments:

```javascript
Math.random(); // Float from 0 to 1
```

With arguments, framework overloads apply:

```javascript
Math.random(10); // Integer from 0 to 10
Math.random(5, 10); // Integer from 5 to 10
Math.random(5, 10, true); // Float from 5 to 10
```

Weighted choice:

```javascript
['rare', 'normal'].either([0.1, 0.9]);
```

Allow `null`:

```javascript
['a', 'b'].either(undefined, true);
```

For reproducible random sequences, use [`maplebirch.tool.rand`](random.md).

### convert

```javascript
'Hello World'.convert('snake'); // hello_world
'Hello World'.convert('kebab'); // hello-world
'hello world'.convert('pascal'); // HelloWorld
'hello world'.convert('camel'); // helloWorld
```

Supported modes:

| Mode         | Example       |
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

Options:

| Option      | Default | Description                                |
| :---------- | :------ | :----------------------------------------- |
| `delimiter` | Space   | Preferred word delimiter                   |
| `acronym`   | `true`  | Preserve all-caps acronyms in `title` mode |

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

`fallback` is used only when the input cannot become a finite number. If omitted, the lower bound is used.

`min` and `max` may be passed in reverse order:

```javascript
Math.clamp(5, 10, 0); // 5
```

### loadImage

```javascript
const result = await loadImage('img/myMod/icon.png');

if (result) {
  console.log('Image is available');
}
```

Use `await loadImage(src)` to get the URL. If no mod supplies the image, the original path is tried.

Show a placeholder if the result is `false`. [Retry after replacing a file](../core/resources-and-diagnostics.md).

> [!TIP]
> Call `maplebirch.host.modLoader.resources.clear(path)` before retrying a cached failure. See [image resources](../core/resources-and-diagnostics.md) for existence checks and normalization.

### Bytes and Base64

These helpers are useful for cloud saves, import/export, compression, and network requests.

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

| Function                      | Description                                    |
| :---------------------------- | :--------------------------------------------- |
| `textToBytes(text)`           | Convert string to `Uint8Array`                 |
| `jsonToBytes(value)`          | Convert JSON data to bytes                     |
| `bytesToJson(bytes)`          | Convert bytes to JSON data                     |
| `toArrayBuffer(bytes)`        | Slice an exact `ArrayBuffer` from `Uint8Array` |
| `bytesToBase64(bytes)`        | Convert bytes to Base64                        |
| `base64ToBytes(base64)`       | Convert Base64 to bytes                        |
| `base64ToArrayBuffer(base64)` | Convert Base64 to `ArrayBuffer`                |

### Text and authentication helpers

```javascript
escapeHtmlText('<b>text</b>'); // &lt;b&gt;text&lt;/b&gt;
```

| Function                        | Description                                        |
| :------------------------------ | :------------------------------------------------- |
| `basicAuth(username, password)` | Generate the Base64 credential part for Basic Auth |
| `escapeHtmlText(value)`         | Escape HTML text                                   |

### widgets

`widgets()` cleans a `.twee` import by removing the outer passage declaration.

```javascript
import Options from '@/twee/Options.twee';

const content = widgets(Options);
```

Passing multiple contents returns an array:

```javascript
const list = widgets(Options, Cheats);
```

### SelectCase

`SelectCase` is useful for writing chained condition/result tables.

```javascript
const result = new SelectCase()
  .case('wolf', 'Wolf')
  .caseIn(['cat', 'dog'], 'Animal')
  .caseIncludes('NPC', 'Character')
  .caseRegex(/^mod:/, 'Mod')
  .else('Unknown')
  .match(value);
```

> [!NOTE]
> String and numeric conditions cannot be mixed by default; start with `casePredicate()` when mixed conditions are needed. Numeric ranges require finite, ordered bounds. Regex matching preserves the supplied expression's `lastIndex`.

TypeScript callers can specify input, result, and metadata types:

```typescript
const rating = new SelectCase<number, string>().caseRange(0, 10, 'low').else('high');
const result: string | null = rating.match(5);
```

Common methods:

| Method                           | Description                         |
| :------------------------------- | :---------------------------------- |
| `case(value, result)`            | Exact match                         |
| `case(fn, result)`               | Predicate function                  |
| `casePredicate(fn, result)`      | Predicate; permits mixed conditions |
| `caseRange(min, max, result)`    | Numeric range                       |
| `caseIn(values, result)`         | Value exists in an array            |
| `caseIncludes(text, result)`     | String contains text                |
| `caseRegex(regex, result)`       | Regex match                         |
| `caseCompare(op, value, result)` | Numeric comparison                  |
| `else(result)`                   | Default result                      |
| `match(value, meta)`             | Execute matching                    |

### Global functions

Common helpers are also available globally (equivalent to the `maplebirch.utils` functions):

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

New code should prefer `maplebirch.utils` functions or static methods because they make it clearer which value is being operated on.

## Configuration and API reference

| Field                    | Type           | Required | Default | Notes / example      |
| ------------------------ | -------------- | -------- | ------- | -------------------- |
| `clone(value)`           | value          | —        | —       | Copy before mutating |
| `equal(a, b)`            | values         | —        | —       | Compare contents     |
| `merge / append / cover` | target, source | —        | —       | Mutate the target    |

## Troubleshooting

- Original object changed? Clone it before merging.
- Need content rather than reference comparison? Use `equal`.
- Need reproducible draws? Use the seeded generator.
