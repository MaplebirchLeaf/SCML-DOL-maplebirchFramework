# SugarCube 宏与文本输出

[指南目录](../README.md) · [English](../../EN/ui/macros.md)

显示文本优先用内置宏，有需要时再自定义。向页面挂载界面请看[页面区域](zones.md)。

[内置宏](#内置宏) · [maplebirchReplace](#maplebirchreplace) · [自定义宏](#自定义宏) · [包装已有宏](#包装已有宏) · [文本构建与输出](#文本构建与输出)

## 快速示例

`twee/my-room.twee`

```twee
:: My Room
<<lanButton ['Return', '返回']>>
  <<goto "Start">>
<</lanButton>>
```

## 宏与文本输出

### 内置宏

单语言正文直接写文本，按钮和链接也可使用 SugarCube 原有的 `<<button>>`、`<<link>>`。需要按语言切换内容或标签时，再使用下列多语言宏。

| 宏                         | 用途                        |
| :------------------------- | :-------------------------- |
| `<<language>>`             | 按当前语言显示不同内容块    |
| `<<lanSwitch>>`            | 输出当前语言对应文本        |
| `<<lanButton>>`            | 多语言按钮                  |
| `<<lanLink>>`              | 多语言链接                  |
| `<<lanListbox>>`           | 多语言下拉框                |
| `<<radiobuttonsfrom>>`     | 从数组/对象生成单选按钮     |
| `<<maplebirchTextOutput>>` | 输出文本工具注册的内容      |
| `<<maplebirchReplace>>`    | 在原版弹窗中显示指定 widget |

#### language

按当前 `maplebirch.Language` 显示对应内容。语言代码写在 `option` 子标签上，不写在 `language` 的参数中。

`option` 不需要结束标签；没有匹配项时不输出正文。

```twee
<<language>>
  <<option "CN">>中文内容
  <<option "EN">>English content
<</language>>
```

内容块中可以继续写 SugarCube 代码：

```twee
<<language>>
  <<option "CN">>
    <<link "继续">><<goto "Next">><</link>>
  <<option "EN">>
    <<link "Continue">><<goto "Next">><</link>>
<</language>>
```

> [!WARNING]
> 切换语言会重新解析所选内容块。正文中只放显示内容；赋值、扣除资源等操作放在链接的点击内容或实际结算逻辑中。

#### lanSwitch

输出当前语言对应文本。

```twee
<<lanSwitch "Hello" "你好">>
```

如果已经在翻译表中写好 `myMod.shop.open`，传一个带点的键就能复用同一句话。切换语言时，页面上的文字也会更新。

```twee
<<lanSwitch "myMod.shop.open">>
```

对象数据可先存入变量，再传入宏：

```twee
<<set _greeting to { EN: "Hello", CN: "你好" }>>
<<lanSwitch _greeting>>
```

也可以在表达式中使用：

```twee
<<= lanSwitch("Save", "保存")>>
```

#### lanButton

创建按钮，文本会随语言切换刷新。按钮内容在点击时执行，跳转需要在内容中使用 `goto`。

##### 双语文本

第一项固定为英文，第二项固定为中文。直接写数组，不需要反引号。

两项必须都是字符串，每种语言写完整文本，不使用分段拼接数组。当前语言文本为空时，回退到另一项。

```twee
<<lanButton ['Open guide', '打开指南'] 'class:teal'>>
  <<set $guideOpen to true>>
<</lanButton>>
```

这类文本直接保存在 Twee 中，不需要注册翻译键，也不会写入翻译表。

##### 翻译键与变量

复用的公共文本可以继续使用翻译键。变量可以保存翻译键或双语数组：

```twee
<<lanButton "myMod:start">>
  <<goto "StartPassage">>
<</lanButton>>

<<set _label to ['Close guide', '关闭指南']>>
<<lanButton _label>>
  <<set $guideOpen to false>>
<</lanButton>>
```

##### 样式参数

下表同样适用于 `lanLink`。样式参数独立于文本和目标 passage：

| 参数                                       | 说明                             |
| :----------------------------------------- | :------------------------------- |
| `title`、`upper`、`lower`、`capitalize` 等 | 文本格式转换                     |
| `class:teal`                               | 添加 CSS 类，多个类以空格分隔    |
| `style:font-weight:bold`                   | 添加内联样式                     |
| `icon:mirror.png`                          | 在文本前添加图标                 |
| `icon-only`                                | 只显示图标，文本仍用作无障碍标签 |

```twee
<<lanButton ['Open guide', '打开指南'] 'title' 'class:teal'>>
  <<set $guideOpen to true>>
<</lanButton>>
```

#### lanLink

创建链接，文本会随语言切换刷新。第二个非样式字符串指定目标 passage，内容在点击时执行，然后跳转。

##### 段落跳转

```twee
<<lanLink ['Go to town (0:02)', '前往城镇 (0:02)'] 'Town'>>
  <<pass 2>>
<</lanLink>>
```

时间文本只负责显示，推进时间仍需在内容中调用 `pass`。数组文本、翻译键、变量及样式参数的规则与 `lanButton` 一致。

##### 点击操作

不指定目标 passage 时，链接执行内容，不自动跳转。只有链接需要强调时，直接给链接添加颜色类：

```twee
<<lanSwitch 'Reload required.' '需要重载。'>>
<<lanLink ['Reload now', '立即重载'] 'class:teal'>>
  <<run window.location.reload()>>
<</lanLink>>
```

##### 链接语法

翻译键、变量、反引号表达式与 SugarCube 链接标记继续支持：

```twee
<<lanLink "myMod:goTown" "Town">><</lanLink>>
<<lanLink [[myMod:goTown|Town]]>><</lanLink>>

<<set _label to ['Go to town', '前往城镇']>>
<<lanLink _label 'Town'>><</lanLink>>
<<lanLink `['Go to town', '前往城镇']` 'Town'>><</lanLink>>
```

> [!NOTE]
> 只有 `lanLink`、`lanButton` 接管开头的双语数组解析，其它参数继续使用原版解析器，全局 SugarCube 语法不变。变量和表达式在生成控件时求值，之后修改变量需要重新绘制控件；语言切换会刷新现有控件的文本。

##### 标签中的显示宏

`lanLink` 和 `lanButton` 的标签可以直接写 `<<him>>`、`<<nnpc_him "Robin">>`、`<<print _name>>` 等显示宏，无需先拼接临时变量：

```twee
<<lanLink ['Ask <<him>> to stay', '请<<him>>留下'] 'My Mod Stay'>><</lanLink>>
```

> [!IMPORTANT]
> 标签在创建控件时通过原版解析器转成文字，双语数组与已加载字典译文会保留当时的代词和变量值，切换语言不会重新执行这些显示宏。标签只放显示内容，赋值、时间推进和其它动作仍写在点击内容中；循环或 widget 的点击内容若依赖局部变量，仍需保留 `capture`。

大小写转换在解析后执行，图标与样式仍使用对应参数。纯文本标签沿用原来的显示方式。

#### lanListbox

创建多语言下拉框。第一个参数是带引号的变量名，选项值与显示文本分开。

```twee
<<lanListbox "$myMod.mode" autoselect>>
  <<option "myMod:mode.easy" "easy">>
  <<option "myMod:mode.normal" "normal">>
  <<option "myMod:mode.hard" "hard">>
<</lanListbox>>
```

##### 静态双语选项

`option` 使用原版参数解析，数组需要反引号或变量。不要照搬 `lanLink` 的裸数组写法：

```twee
<<lanListbox "$myMod.mode" autoselect>>
  <<option `['Easy', '简单']` 'easy'>>
  <<option `['Hard', '困难']` 'hard'>>
<</lanListbox>>
```

省略选项值时，使用英文标签作为稳定值，与当前语言无关。需要稳定的数据标识时，建议明确填写选项值。

##### 从数据生成选项

`optionsfrom` 支持数组、对象、Map、Set。数组和 Set 的每项同时作为标签与值，对象和 Map 使用键作为标签、对应值作为选项值：

```twee
<<set _options to new Map([
  ['myMod:mode.easy', 'easy'],
  ['myMod:mode.hard', 'hard']
])>>
<<lanListbox "$myMod.mode" autoselect>>
  <<optionsfrom _options>>
<</lanListbox>>
```

#### radiobuttonsfrom

从数组或字符串生成一组单选按钮。

```twee
<<radiobuttonsfrom "$myMod.mode" "easy|normal|hard">>
<</radiobuttonsfrom>>
```

方括号里填翻译键。下面的按钮显示「前置」和「后置」，选中后写入 `front` 或 `back`。

切换语言只会改变显示文字。

```twee
<<radiobuttonsfrom "$myMod.layer" "front[npc.layer.front]|back[npc.layer.back]">>
<</radiobuttonsfrom>>
```

选项来自脚本时，每项按「存档值、显示文字」排列。文字也可以用自己的翻译键。

```twee
<<set _options = [["easy", "myMod.mode.easy"], ["normal", "myMod.mode.normal"]]>>
<<radiobuttonsfrom "$myMod.mode" _options>>
<</radiobuttonsfrom>>
```

第三个参数可指定分隔符：

```twee
<<radiobuttonsfrom "$myMod.mode" "easy|normal|hard" " / ">>
<</radiobuttonsfrom>>
```

#### maplebirchTextOutput

输出由文本工具注册的内容。

```twee
<<maplebirchTextOutput "myTextKey">>
```

相关功能见 [文本工具](#文本构建与输出)。

### 属性变化提示

在段落显示后运行下面的脚本。两个方法都返回可插入页面的 `DocumentFragment`，实际数值要由剧情另行结算。

```javascript
const macro = maplebirch.tool.macro;
const hint = macro.statChange('Trust', 2, 'green', () => V.myMod?.showHints !== false);
document.getElementById('passage-content').append(hint, macro.grace(1, 'monk'));
```

| 方法                                            | 显示规则                                                                                                       |
| ----------------------------------------------- | -------------------------------------------------------------------------------------------------------------- |
| `statChange(label, amount, colour, condition?)` | `label` 是显示文字，`colour` 是颜色类名。数值去掉小数后，每一点对应一个加号或减号。省略 `condition` 时默认显示 |
| `grace(amount, expectedRank?)`                  | 显示 `Grace`，增加用绿色，减少用红色。角色须有神殿身份。填写 `monk`、`priest` 或 `bishop` 时，达到该等级后隐藏 |

隐藏数值、条件不满足、数值无效或取整为零时，返回空片段。

### maplebirchReplace

让原版 `<<overlayReplace>>` 负责开关浮窗，再用指定宏替换 `#customOverlayContent`。再次打开同名浮窗会关闭它。

请使用模组自己的宏名，避免与原版面板重名。

```twee
/* 沿用原版大小和自定义标题。 */
<<maplebirchReplace 'my-mod-hint' 'title'>>

/* 无标题小窗。只给宽度，高度随内容调整。 */
<<maplebirchReplace 'my-mod-hint' `{width: '22rem'}`>>
```

```javascript
// 也可以从点击回调中打开。超出视口时限制尺寸，长内容在正文区滚动。
maplebirch.tool.overlay.replace('my-mod-hint', {
  title: true,
  width: '32rem',
  height: '24rem'
});

// 已经有 DOM 内容时，直接传入节点，无需再定义宏。这里的键只用于切换浮窗。
const hint = document.createElement('p');
hint.textContent = '明天再来。';
maplebirch.tool.overlay.replace('my-mod-note', { content: hint, width: '18rem' });
```

`width` 和 `height` 使用 CSS 长度。完全省略时沿用原版尺寸。

`title: true` 和原有的 `'title'` 都先查找 `titleMyModHint`，再查找 `title-my-mod-hint`。自定义标题宏负责放置关闭按钮。

省略标题时保留原版顶栏，使用 `<<closeButton>>` 和 `<<closeButtonMobile>>` 显示对应的关闭按钮。

### 自定义宏

可以通过 `maplebirch.tool.defineS()` 定义返回文本或节点的 SugarCube 宏。

```javascript
maplebirch.tool.defineS('myModHello', name => {
  // 下方的 <<myModHello "Robin">> 会把第一个参数 "Robin" 传给 name。
  // defineS 会把返回的字符串作为 Twee 渲染到宏所在的位置。
  return `你好，${name}`;
});
```

在 passage 中使用：

```twee
<<myModHello "Robin">>
```

如果需要直接操作宏上下文，可用 `define()`：

```javascript
// 这里用普通函数，让 SugarCube 把本次宏调用的上下文绑定到 this。
maplebirch.tool.define('myModRaw', function () {
  // this.output 是本次调用的输出位置，.wiki() 可以解析其中的 Twee。
  $(this.output).wiki('自定义输出');
});
```

> [!WARNING]
> 新宏默认在 `:sugarcube` 安装。这时原版 Twee widget 还没注册。需要替换原版 widget 时选 `:storyinit` 或更晚的事件，避免抢占原版宏名。

#### 安装时机

`define()`、`defineS()`、`wrap()`、`before()`、`after()` 的最后一个参数都接受[框架事件](../core/lifecycle.md#事件监听)或自定义事件名。下面是常用时机。

| 事件          | 何时安装                                                                      |
| ------------- | ----------------------------------------------------------------------------- |
| `:sugarcube`  | 游戏脚本已执行，适合新增宏和包装 JS 宏。这是 `define` 和 `defineS` 的默认值。 |
| `:storyinit`  | 原版 widget 已注册，存档恢复和首段显示之前。开局就要调用的宏选这里。          |
| `:storyready` | 首段显示后。这是 `wrap`、`before` 和 `after` 的默认值。                       |
| `:variable`   | 下一次原版完成变量初始化时。只安装一次，后续读档不会重复叠加。                |

安装跟随 `once()`。可回放事件已发生时立即安装，普通事件等下一次触发。

早于 SugarCube 的事件会等到宏系统就绪。旧写法 `'sugarcube'`、`'storyinit'`、`'storyready'` 仍可用。

```javascript
// myModHello 已在前面用 defineS 定义。此时只登记包装，原宏仍照常运行。
maplebirch.tool.macro.before(
  'myModHello',
  function () {
    // 安装后，每次调用宏时才会读取当前存档的名字。
    if (!this.args.length) this.args.push(V.myMod?.name ?? 'Sydney');
  },
  'myMod:ready'
);

// 在当前存档可用后设置默认值。新档的第二次触发和以后读档都不会重复安装包装。
maplebirch.on(':variable', () => {
  V.myMod ??= {};
  V.myMod.name ??= 'Sydney';
  void maplebirch.trigger('myMod:ready');
});
```

### 包装已有宏

`maplebirch.tool.wrap(name, wrapper, phase)` 也可写成 `maplebirch.tool.macro.wrap(...)`。同一事件中排队的定义先安装，包装随后按登记顺序叠加。

`wrapper` 保留原版宏的上下文和定义属性。调用 `next()` 执行上一层处理器，通过 `this.args`、`this.payload` 和 `this.output` 读取参数与输出。

传入包含 `when` 和 `fallback` 的对象，可给同一个原宏内的 `switch` 或 `if` 添加缺省内容。`when` 接收分支宏的上下文。

实际走到缺省分支时，`fallback` 在原宏上下文中返回 Twee，可以引用原宏的 `_args`。已有 `<<default>>` 或 `<<else>>` 时，用 `default` 指定要匹配的原版分支内容。

同一个缺省分支可以有多个包装。框架从外层开始尝试，采用第一个返回的字符串。

返回 `undefined` 会继续尝试下一层，返回空字符串会结束查找。宏调用其它 widget 时，内层 widget 使用自己的回退规则。

#### 原版宏的前后处理

把下面的代码放进模组的 `framework.js` 或模块的 `preInit()`。**第三个参数决定何时安装钩子，回调则在游戏每次调用目标宏时执行。

** 对同步宏，`before` 和 `after` 都会自动调用原宏并保留它的返回值。

##### 开局默认值

```javascript
// Start 页面会调用 <<gameStartOnly>>。选择 after，等原版建好 $options 再写入。
maplebirch.tool.macro.after(
  'gameStartOnly',
  function () {
    // JS 的 V.options 就是 Twee 的 $options。把 myMod 换成自己的模组名。
    V.options.myMod ??= {};

    // 只有缺少设置或值为 null 时才默认开启。已有的 false 会保留。
    V.options.myMod.showGreetings ??= true;
  },
  // 在 StoryInit 末尾安装。默认的 storyready 要等首屏显示后，赶不上这次调用。
  'storyinit'
);
```

在开局页的控制台查看 `V.options.myMod.showGreetings`，首次应为 `true`。直接恢复存档时可能跳过 `Start`。

要给已有存档补字段，参见 [`:variable` 和 `:onLoad`](../core/storage.md)。

##### 参数默认值

```javascript
// 先定义前面的 myModHello，再安装这个钩子。
maplebirch.tool.macro.before(
  'myModHello',
  function () {
    // <<myModHello>> 使用默认名字，<<myModHello "Alex">> 保留传入的名字。
    if (this.args.length === 0) this.args.push('Robin');
  },
  // myModHello 由 defineS 创建，可以在新增宏安装后立刻包装。
  'sugarcube'
);
```

##### 条件执行

```javascript
maplebirch.tool.macro.wrap(
  'myModHello',
  function (next) {
    // 只有明确关闭问候时才跳过。缺少设置的旧存档照常显示。
    if (V.options.myMod?.showGreetings === false) return;

    // 调用下一层并传回结果。重复调用会让问候显示两遍。
    return next();
  },
  'storyinit'
);
```

同一个宏后安装的包装在外层。上例关闭问候时，内层的 `before` 和原宏都会跳过。

安装时找不到目标宏，框架会记录警告。

#### 宏使用说明

- 多语言宏会在语言切换后尽量刷新自身文本。
- 翻译键建议带模组名前缀。
- `lanButton` 和 `lanLink` 内部可以写 SugarCube 动作。
- 需要生成复杂文本时，可把逻辑放到 [文本工具](#文本构建与输出) 中。

## 配置与 API 速查

| 字段                           | 类型  | 必填 | 默认值 | 说明/示例        |
| ------------------------------ | ----- | ---- | ------ | ---------------- |
| `<<language>>`                 | macro | 否   | —      | 显示对应语言文本 |
| `<<lanButton>>`, `<<lanLink>>` | macro | 否   | —      | 多语言控件       |
| `<<maplebirchTextOutput>>`     | macro | 否   | —      | 渲染已注册文本   |

### 文本构建与输出

通过 `maplebirch.tool.text` 注册内容、构建片段或修改现有节点。操作现有页面时传入事件提供的根节点。

省略替换方法的根节点才会查找当前页面的 `#passage-content`。

#### 文本工具接口

静态方法直接通过 `maplebirch.tool.text` 调用。需要分开收集提示时，每组创建自己的 `Store`。

按插入顺序去重，`play` 返回拼接结果。刷新页面后重新创建。

```javascript
const hints = new maplebirch.tool.text.Store();
hints.push('带上雨伞。', '图书馆即将闭馆。', '带上雨伞。');
console.log(hints.play); // 带上雨伞。图书馆即将闭馆。
```

#### 文本示例

```typescript
const text = maplebirch.tool.text;
text.add(
  'myMod:relationship',
  tools => {
    tools.text('关系详情', 'gold');
  },
  'myMod:label'
);

maplebirch.tool.inject({
  widgetPassage: {
    'Widgets Named Npcs': [
      {
        src: '<<relationshiptext>>',
        applyafter: '<<maplebirchTextOutput "myMod:relationship">>',
        expected: 1
      }
    ]
  }
});
```

> [!IMPORTANT]
> `expected` 要与目标版本实际匹配次数一致。不匹配时不会修改 passage，失败记录见 [补丁报告](../core/resources-and-diagnostics.md#补丁报告)。实际 Mod 应按目标 passage、NPC 或显示条件缩小范围。

#### 注册与渲染

| 方法                               | 行为                                                                       |
| ---------------------------------- | -------------------------------------------------------------------------- |
| `add(key, handler, id?)`           | 注册处理器，返回 ID。同一 key 下相同 ID 替换原处理器，无效参数返回 `false` |
| `delete(key, idOrHandler?)`        | 删除指定处理器。省略第二参数时删除整个 key，返回是否删除                   |
| `clear()`                          | 清空所有文本处理器                                                         |
| `renderFragment(keys, context?)`   | 创建并返回新片段                                                           |
| `renderInto(root, keys, context?)` | 在指定 `Element` 或 `DocumentFragment` 中追加内容                          |
| `render(macro, keys)`              | 写入 SugarCube 宏的输出，并提供宏上下文                                    |

标题与详情可以分别登记，按显示顺序输出。以下示例只在学校图书馆追加信息。

```typescript
const text = maplebirch.tool.text;

text.add('myMod:header', tools => {
  tools.line(maplebirch.auto('Sydney'), 'gold');
});

text.add('myMod:details', tools => {
  // 自定义上下文中的值是 unknown，检查后再使用。
  const love = tools.context.love;
  if (typeof love !== 'number' || !Number.isFinite(love)) return;
  tools.line(`当前好感：${love}`);
});

maplebirch.on(':passagedisplay', (passage, root) => {
  if (passage.title !== 'School Library') return;

  text.renderInto(root, ['myMod:header', 'myMod:details'], {
    love: C.npc.Sydney?.love ?? 0 // 查询当前档案，不在显示回调中增加数值。
  });
});
```

数组里的 key 按顺序输出，因此标题在详情之前。某个处理器报错会记入日志，其余继续执行。

处理器还可以读取以下上下文：

| 字段                                 | 用法                                            |
| :----------------------------------- | :---------------------------------------------- |
| `args`                               | 只读参数数组，每项为 `unknown`，使用前检查类型  |
| `name`、`widgetName`、`passageTitle` | 可选名称，使用前考虑缺省情况                    |
| `macro`                              | 从宏入口渲染时提供完整的 SugarCube MacroContext |
| 自定义字段，如示例的 `love`          | 由本次渲染传入，读取前检查类型                  |

宏入口支持字符串、字符串数组和逗号分隔的键名：

```twee
<<maplebirchTextOutput "myMod:header,myMod:details">>
```

`makeTextOutput({ CSV: false })` 可创建关闭逗号拆分的宏处理器。非法参数会报告宏错误。

#### Builder

处理器接收的 `tools.fragment` 就是当前写入目标，`tools.context` 是本次上下文。以下方法返回 Builder，支持链式调用。

| 方法                         | 行为                                      |
| ---------------------------- | ----------------------------------------- |
| `text(content, className?)`  | 创建 span，自动翻译文本，末尾添加一个空格 |
| `line(content?, className?)` | 添加换行，可接着添加文本                  |
| `wikify(content)`            | 在当前目标中执行 Wiki 语法                |
| `raw(content)`               | 添加 Node 或原样文本，不翻译、不解析 HTML |
| `box(content, className?)`   | 创建 div。字符串自动翻译，Node 直接插入   |

> [!NOTE]
> `text`、`line`、`wikify` 接受字符串、数字、布尔值，空值（`null` / `undefined`）不输出文本。需要翻译原样文本时显式调用 `tools.raw(tools.auto(value))`。`Node` 会移动到目标中，复用时应自行克隆。

#### 修改已有内容

```typescript
maplebirch.on(':passagedisplay', (_passage, root) => {
  const link = root.querySelector('a[data-passage="Town"]');
  if (link) maplebirch.tool.text.renameLink(link, '前往城镇');
});
```

| 方法                                     | 行为                                                                                       |
| ---------------------------------------- | ------------------------------------------------------------------------------------------ |
| `replaceText(oldText, newText, root?)`   | 替换根节点内各文本节点中的匹配文字，返回替换次数。不跨节点匹配，跳过 script/style/textarea |
| `renameLink(target, label, root?)`       | 修改链接标签，保留链接元素、属性、目的地及其监听器，返回是否找到链接                       |
| `replaceLink(target, wikiSource, root?)` | 将整个链接替换为新解析的 Wiki 内容，原监听器不会保留，返回是否完成替换                     |

> [!TIP]
> 链接 `target` 优先传入已经定位的元素，按元素或 `data-passage` 定位可避免依赖显示语言。传入字符串时，在 `root` 内查找第一个显示文字包含该字符串的 `.macro-link` 或 `.link-internal`，文字参数沿用 `lanSwitch` 翻译。

> [!WARNING]
> `renameLink` 会重建标签内容，原链接内的子节点不会保留。`replaceLink` 先解析再替换，解析抛错或生成 `.error` 时保留原链接，但解析过程中执行的 Wiki 副作用不会回滚。

[翻译](i18n.md) · [页面接入](zones.md)

## 常见问题与排错

- 简单双语控件优先使用现有宏。
- 文本构建器解析传入文本，不拦截段落渲染。
- 包装宏后检查原有子标签与返回行为。
