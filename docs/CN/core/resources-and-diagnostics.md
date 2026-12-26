# 资源与诊断

[指南目录](../README.md) · [English](../../EN/core/resources-and-diagnostics.md)

查询打包资源与补丁报告。注册源码修改请看[源码补丁](../ui/source-patch.md)。

[图片资源](#图片资源) · [冲突信息](#冲突信息) · [补丁报告](#补丁报告) · [加载诊断](#加载诊断) · [清除框架本地数据](#清除框架本地数据)

## 查看本次加载结果

等开局页出现后，在浏览器控制台运行。`framework.js` 执行时，框架还没有应用本轮补丁。

```javascript
console.table(maplebirch.infra.diagnostics.patches);
console.table(maplebirch.infra.diagnostics.conflicts);
```

## 资源、冲突与补丁

### 修改原版内容

> [!NOTE]
> 框架不再提供 `maplebirch.wikify()` 渲染拦截：当前宿主虽接受回调注册，却不在 SugarCube 解析时触发。

修改 widget 内容应使用 [源码适配](../ui/source-patch.md) 并设置 `expected`。修改已经显示的页面节点可监听 [`:passagedisplay`](lifecycle.md#事件监听)。

文本工具 Builder 的 `wikify(content)` 只负责解析提供的文本，与渲染拦截无关。

### 图片资源

```javascript
const resources = maplebirch.host.modLoader.resources;
const image = await resources.load('img/myMod/icon.png');
if (image !== false) document.querySelector('#myModIcon').src = image;
```

| 方法              | 返回值及行为                                                              |
| ----------------- | ------------------------------------------------------------------------- |
| `normalize(path)` | 归一化 Mod 相对路径，保留协议 URL                                         |
| `has(path)`       | `true` 存在、`false` 不存在、`undefined` 上游无法判断。不发起图片请求     |
| `load(path)`      | 用 `await` 取得图片地址。模组里找不到时会尝试原路径，都失败时返回 `false` |
| `clear(path?)`    | 指定路径只清除该图片的缓存。省略路径会清空所有缓存                        |

图片刚换过，仍显示旧图或加载失败？先清掉这一张的记录再试。

即使 `has()` 查不到，浏览器也可能打开原路径。

```javascript
const resources = maplebirch.host.modLoader.resources;
const path = 'img/myMod/icon.png';
resources.clear(path);
const url = await resources.load(path);
if (url !== false) document.querySelector('#myModIcon').src = url;
```

只需读取一张图时，也可以用 [loadImage](../utils/values.md#loadimage)。

### 冲突信息

```javascript
const diagnostics = maplebirch.infra.diagnostics;
console.table(diagnostics.conflicts);
```

`conflicts` 是上游合并冲突的快照，包含 `source`、`dataSource` 和重名的 `passages`、`scripts`、`styles` 数组。`undefined` 表示上游还没有结果。

它表示同名资源冲突，不等同于补丁执行失败，也不表示已经定位冲突双方的具体源码。

### 日志出现 `cannot find findString`

`[TweeReplacer] … [MyMod] … in:[Flats]` 表示 `MyMod` 有一条规则未命中 `Flats`。保留第一条红字和[加载诊断](#加载诊断)。如果游戏已内置该模组，先停用额外导入的同名 ZIP。

```mermaid
flowchart TD
    A["保留目标模组和必需依赖"] --> B{"重新加载后仍报错？"}
    B -->|"是"| C["核对原版、模组分支和匹配串"]
    B -->|"否"| D["分批恢复其他模组并重载"]
    D --> E["比较首次出错前后的段落"]
```

在游戏控制台查看加载后的段落。`JSON.stringify` 会把制表符和换行显示为 `\t` 和 `\n`。

```javascript
const text = modUtils.getPassageData('Flats').content;
const pos = text.indexOf('|Barb Street]]');
if (pos >= 0) console.log(JSON.stringify(text.slice(Math.max(0, pos - 55), pos + 36)));
```

> [!IMPORTANT]
> 这里看到的是加载完成后的文本。确认冲突需要比较两次加载的结果。第三方 `TweeReplacer` 的失败记录在加载器日志里，清除框架本地数据不会修复匹配串。

### 补丁报告

```javascript
const failures = maplebirch.infra.diagnostics.patches.filter(item => item.status !== 'applied');
console.table(failures);
```

框架的 zone 源码适配、`maplebirch.host.modLoader.replace()` 和已有 Twine 脚本/样式替换会记录报告。每条包含 `kind`、`target`、`index`、`pattern`、`matches`、`applied`、`status`，必要时带 `expected`、`error`。

`index` 是从 1 开始的补丁序号。整体资产或目标检查使用 0。

| 状态        | 含义                                 |
| ----------- | ------------------------------------ |
| `applied`   | 已执行替换                           |
| `unmatched` | 目标存在，源码未匹配                 |
| `missing`   | passage、资产或容器不存在            |
| `invalid`   | 配置无效，或 passage 放错 patch 分组 |
| `mismatch`  | 匹配数量与 `expected` 不符，未替换   |
| `error`     | 执行失败，原因见 error               |

同一 kind、target、index 保留最近结果。读取返回副本。

`clearPatches()` 清空报告。此记录不涵盖第三方直接执行的补丁，也不是完整游戏行为验收。

## 游戏内检查与清理

| 字段                     | 类型                     | 必填 | 默认值   | 说明/示例                |
| ------------------------ | ------------------------ | ---- | -------- | ------------------------ |
| `resources.load(path)`   | Promise<string \| false> | 是   | —        | 解析 URL；失败返回 false |
| `resources.clear(path?)` | string                   | 否   | 所有路径 | 清除缓存                 |
| `diagnostics.patches`    | array                    | 否   | —        | 报告副本                 |
| `diagnostics.conflicts`  | 对象或 undefined         | 否   | —        | 上游合并快照             |

### 加载诊断

打开 ModLoader 的框架面板，选择「复制诊断信息」，可复制游戏版本、语言、模组加载顺序、停用模块和失败补丁，方便反馈问题。

> [!NOTE]
> 「恢复默认设置」只重置当前选项。「载入已存设置」可以恢复此前保存在本机的选项。

开发时可在控制台读取包含详细日志的 `maplebirch.export`。

```javascript
console.log(maplebirch.export);
```

> [!TIP]
> 模块生命周期方法内可直接调用 `this.log(message, level)`，日志会带模块作用域。普通脚本使用 `maplebirch.log(message, level)`。

### 在游戏中检查脚本和宏

进入游戏段落后运行。JavaScript 需要显式 `return` 才能拿到返回值。Twine 的 `parsedContent` 是渲染后的 HTML。

```javascript
const panel = maplebirch.tool.console;
const clock = panel.execute('javascript', 'return Time.hour;');
const passage = panel.execute('twine', '<<print passage()>>');
console.log(clock.success ? clock.result : clock.error);
console.log(passage.success ? passage.parsedContent : passage.error);
```

只执行自己检查过的代码。赋值会影响当前游戏，跳转宏可能切换段落。

### 清除框架本地数据

用于在本机移除框架数据，并将当前进度带回原版。

1. 在原版可以存档的段落先保留一份备份。若正在进行模组专属剧情，先回到原版地点。
2. 打开 ModLoader 的框架面板，启用调试模式，选择「清除框架本地数据」并确认。
3. 清除成功后，打开「存档」→「导出/载入」。选择「导出存档」保存文件，或选择「获取存档码」并复制完整内容。导出前不要切换段落、读档或刷新。
4. 在未加载框架的原版游戏中导入这份副本，检查人物、物品和当前位置。

| 范围         | 清理内容                                                                                                       |
| ------------ | -------------------------------------------------------------------------------------------------------------- |
| 当前进度     | 清除 `V.maplebirch`、`V.options.maplebirch` 和段落历史中对应的数据，移除框架附加的人物外观、注册条目和装备部位 |
| IndexedDB    | 删除 `maplebirch` 数据库，包括设置、导入资源、缓存凭证和存放在此数据库中的模组数据                             |
| localStorage | 删除已存设置、框架提示记录、玩家与 NPC 桌宠位置、云存档连接信息及记住的令牌                                    |

> [!IMPORTANT]
> 清理不会代替玩家导出，也不会改写已有存档槽、自动存档或云端存档。重新载入原存档时，其中的框架字段仍在。其他模组单独写入的变量和已发生的剧情变化可能继续保留。

## 常见问题与排错

- 补丁成功不代表游戏内验证通过。
- 没有报告？直接执行的第三方补丁不会记录。
- 替换图片后，清理该路径的缓存。
