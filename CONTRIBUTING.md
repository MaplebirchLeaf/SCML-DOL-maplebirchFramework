# 参与秋枫白桦框架开发

修改框架源码、接入其他 SugarCube 故事或维护发行包，从这里开始。只想给 DoL 写模组，请用[中文制作指南](docs/CN/README.md)或 [English guide](docs/EN/README.md)，无需构建框架。

[选择贡献](#1-选择贡献) · [准备环境](#2-准备本地环境) · [修改与验证](#3-修改与验证) · [提交](#4-提交反馈或-pr) · [维护者发布](#5-维护者发布) · [接入其他故事](#附录接入其他-sugarcube-故事)

## 1. 选择贡献

提交前请确认你有权按[项目许可](README.md#许可)提供相应内容。引用第三方代码或素材时，请注明来源并保留原许可。

| 我要做什么   | 从哪里开始                                                                          |
| ------------ | ----------------------------------------------------------------------------------- |
| 报告问题     | [反馈与讨论](README.md#反馈与讨论)，注明游戏版本和分支                              |
| 改作者指南   | 在 `docs/CN/` 和 `docs/EN/` 同步改同一路径；从[中文目录](docs/CN/README.md)找到专题 |
| 改框架代码   | 按下面的层级表找到实现，再按[验证表](#验证改动)测试                                 |
| 接入其他故事 | 先看[附录](#附录接入其他-sugarcube-故事)，不要把故事专属数据写进通用层              |

## 2. 准备本地环境

在仓库根运行；[CI](.github/workflows/ci.yml) 使用 Bun `1.4.5`。

```sh
bun install --frozen-lockfile
bun run verify
bun run build
```

`dist/inject_early.js` 由 SugarCube 2 ModLoader 早期注入。进游戏验证时，使用本地打包的 ZIP 替换测试环境中的框架，别同时加载两个版本。

## 3. 修改与验证

### 选对代码层

先问：**换成另一个 SugarCube 故事，这段代码还能用吗？** 段落事件、模组设置可以复用；具名 NPC、原版服装和天气挂钩属于游戏接入层。

| 入口                                                             | 负责什么                                                     |
| ---------------------------------------------------------------- | ------------------------------------------------------------ |
| [src/index.ts](src/index.ts)                                     | 装配通用实例、可选服务和游戏模块；最后锁定服务表与加载器对象 |
| [src/main.ts](src/main.ts) 与 [src/core.ts](src/core.ts)         | 创建和导出通用框架，挂接宿主、事件、诊断、加载器和基础服务   |
| [src/modules/DoL/index.ts](src/modules/DoL/index.ts)             | 装配 DoL 业务模块；游戏依赖、加载顺序和兼容分支留在此层      |
| [src/modules/DoL/Integration.ts](src/modules/DoL/Integration.ts) | 接入原版脚本、存档与资源                                     |
| [src/utils/](src/utils/)                                         | 可复用算法；`maplebirch.numpy` 由 core 提供，不经过模块注册  |

DoL 依赖链是 `dynamic → tool → var → char → npc → combat`，音频从 `tool` 分支。用 `define` 的依赖参数维护先后顺序，用 `meta.core` 声明受保护模块；两者不是同一份清单。

### 从一个改动找到文件

在 [src/modules/](src/modules) 里，先找模块的同名文件，再进同名目录。`ToolCollection.ts` 组装工具，`ToolCollection/Macros.ts` 实现宏工具。只有 DoL 才用得到的扩展放在 `DoL/ToolCollection/`。下表中的 `DoL/` 指 `src/modules/DoL/`。

> [!TIP]
> 要改 `tool.macro.after` 的执行顺序，去通用层的 `ToolCollection/Macros.ts`。要改 `<<lanButton>>` 的点击行为，去 `DoL/ToolCollection/Macros/lanButton.ts`。宏处理函数沿用宏名，类和模块文件使用 `PascalCase`。

| 想做的事                        | 先读这里                                                                                                                            | 重点检查                                     |
| ------------------------------- | ----------------------------------------------------------------------------------------------------------------------------------- | -------------------------------------------- |
| 改变模块加载顺序                | `DoL/index.ts` → [Modules](src/services/Modules.ts)                                                                                 | 声明依赖、检查循环和禁用后的连带影响         |
| 增加原版宏的前后处理            | [宏工具](src/modules/ToolCollection/Macros.ts) → `DoL/ToolCollection/Macros.ts`                                                     | 宏何时定义，回调是否保留原来的上下文和返回值 |
| 调整音轨和播放列表              | [Audio.ts](src/modules/Audio.ts) → [Audio/Track.ts](src/modules/Audio/Track.ts)、[Audio/Playlist.ts](src/modules/Audio/Playlist.ts) | 切换音轨、循环、卸载后是否仍有播放回调       |
| 修改存档迁移工具                | [ToolCollection.ts](src/modules/ToolCollection.ts) → [Migration.ts](src/modules/ToolCollection/Migration.ts)                        | 只处理模组主动传入的数据                     |
| 修改 NPC 的记忆、日程或场景注入 | `DoL/NPC.ts` → `DoL/NPC/Memory.ts`、`DoL/NPC/Schedule.ts`、`DoL/NPC/Roster.ts`                                                      | 新开局、同一事件再次触发、读档后第一次查询   |
| 调整 NPC 侧栏图层               | `DoL/NPC/Sidebar/Layers.ts` → `DoL/NPC/Sidebar/Layers/Face.ts` 等                                                                   | 同时检查当前人物和上一位人物的图层           |
| 给角色加衣物或画布处理          | `DoL/Character.ts` → `DoL/Character/Clothes.ts`                                                                                     | 配置读取、渲染时机和图层排序                 |
| 调整战斗操作或同伴回合          | `DoL/Combat.ts` → `DoL/Combat/Actions.ts`、`DoL/Combat/Companions.ts`                                                               | 操作提示、执行顺序、同伴回合是否只结算一次   |
| 修改游戏脚本接入                | `DoL/Integration.ts` → [AddonPlugin](src/services/AddonPlugin.ts)                                                                   | 变量作用域、执行阶段、原版与汉化版的命中次数 |

### 改接口或时机时

- 从实现处定义类型，只通过业务模块和适用入口导出公开接口。例：在 [Schedule.ts](src/modules/DoL/NPC/Schedule.ts) 定义、由 [NPC.ts](src/modules/DoL/NPC.ts) 汇总，并经 DoL 入口导出。
- 通用全局类型在 [src/types/global.d.ts](src/types/global.d.ts)。DoL 独有模块、事件及脚本作用域在 [DoL/global.d.ts](src/modules/DoL/global.d.ts)，故事数据模型在 [DoL/Story.ts](src/modules/DoL/Story.ts)。
- 可选服务在自身 `global.d.ts` 扩展 `MaplebirchServices`；加载器接口如 `loadCrypt` 扩展 `MaplebirchAddon`。
- 事件参数看 [Emitter](src/infra/Emitter.ts) 和声明，时机以触发点为准。完整启动及存读档顺序只维护在[生命周期](docs/CN/core/lifecycle.md)，存档字段和迁移见[存档专题](docs/CN/core/storage.md)。
- 即使事件允许异步，调用点写 `void core.trigger(...)` 时也不会等待。模块的 `loadInit()` 由 [AddonPlugin](src/services/AddonPlugin.ts) 在 `save.use` 内处理待载入的变量。
- 往界面插入内容时优先用[区域](docs/CN/ui/zones.md)与[宏](docs/CN/ui/macros.md)。确需[源码补丁](docs/CN/ui/source-patch.md)时，用稳定的最小匹配范围，并按实际命中数设置 `expected`。

类型包只含声明，不是运行模组。DoL 作者用 `@scml-dol-maplebirch/types`；通用故事用 `@scml-dol-maplebirch/types/core`，并选支持子路径的模块解析（如 `bundler`），同时移除 `compilerOptions.types` 中的 DoL 根包。两个入口同时加载会合并全局声明。

### 验证改动

| 改动范围         | 运行                                            | 手工核对                                                                       |
| ---------------- | ----------------------------------------------- | ------------------------------------------------------------------------------ |
| 文档和示例       | `bun run docs:check`、`bunx oxfmt --check`      | 双语目录、锚点、示例调用与源码一致；涉及交互时再从游戏入口跑一遍               |
| 普通源码         | `bun run verify`、`bun run build`               | 对应行为与原版分支；`verify` 覆盖类型、检查和许可清单                          |
| 公开导出与声明   | `bun run types:pack`                            | 两个独立 TS 项目分别导入根包和 `/core`；DoL 类型不应进入通用包                 |
| 装配、存档或补丁 | `bun run package:zip`、`bun run package:verify` | 用独立测试档验证冷启动、新开局和读档后的首次调用；分支适配同时测目标分支与原版 |

`bun run fix` 会修改整个工作树的格式和可自动修复项，运行后检查差异。需要生成并检验完整产物时用 `bun run build:all`。

## 4. 提交反馈或 PR

- 问题报告附游戏、框架、加载器和模组的版本、加载顺序、复现步骤、预期与实际结果。可从设置复制诊断；公开前删掉隐私数据，不要附原始私人存档。
- PR 说明涉及模块、公开接口变化、已验证的游戏分支和未测试项。把独立改动拆开，避免混入全仓格式改动。
- 类名用 `PascalCase`，方法与成员用 `camelCase`，保留既有存档与 Twee 字段。事件以 `:` 开头，动态任务 ID 用 `模组名:动作`。

## 5. 维护者发布

贡献者不需要发布，也不要为了验证推送发布标签。游戏运行包与 npm 声明包分别由不同工作流发布。

| 路径                                              | 触发与验证                                                                                                                                         |
| ------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------------- |
| [GitHub 运行包](.github/workflows/release.yml)    | 推送 `maplebirch-release-v*` 标签；标签必须为 `MAJOR.MINOR.PATCH` 且与该提交的 `package.json` 一致。检查 Release 附件及支持的游戏版本。            |
| [npm 类型包](.github/workflows/publish-types.yml) | 同一标签触发独立的 Trusted Publishing；需要重试时可手动填原 `release_tag`。工作流用 `id-token: write` 与 npm 11 发布 `dist/`，已存在的版本会跳过。 |
| 本地检查                                          | `bun run types:pack` 只做 dry run，不能证明发布鉴权。不要用 `bun run types:publish` 代替 CI 验证；它会尝试真实发布。                               |

`bun run bump` 不推送；`bun run release` 会推送并触发上述流程。发布后分别验证 ZIP 下载与 npm 上的精确版本，不要用一个渠道的成功代替另一个。

## 附录：接入其他 SugarCube 故事

### 裁剪可选服务

例如，只使用本地存档时，删除 `src/services/CloudSave/` 目录和 [src/index.ts](src/index.ts) 里的 `export * from './services/CloudSave';`，即可保留模组授权功能。DoL 的本地存档仍走原版流程。

| 删除目录                        | 同时删除的入口行                              | 裁剪后的变化                                             |
| ------------------------------- | --------------------------------------------- | -------------------------------------------------------- |
| `src/services/CredentialVault/` | `export * from './services/CredentialVault';` | 加载器不再提供 `loadCrypt`，需要该接口的加密模组无法加载 |
| `src/services/CloudSave/`       | `export * from './services/CloudSave';`       | 存档页移除云存档标签和面板，保留本地槽位                 |

> [!IMPORTANT]
> 服务入口在游戏之前执行。保持这个顺序，让 DoL 装配时就能找到已选择的服务。最后由入口锁定服务表和加载器对象。裁剪服务不会删除浏览器已存的数据。

> [!TIP]
> 服务的界面、样式、翻译、事件和类型放在同一目录。装配时可以添加设置面板，读取存档时再通过宿主取当前数据。`preInit` 发生在 SugarCube 交付运行时之前，模组可先登记默认值，等 `:variable` 再操作 `dol.variables`。

### 移植到其他 SugarCube 故事

在仓库副本里做两处改动，先得到不含 DoL 的版本。两项可选服务可以独立保留或移除。

1. 删除 `src/modules/DoL/`。这个目录包含原版脚本接入、角色、NPC、战斗、时间与天气、兼容代码、游戏资源和全局声明。
2. 从 [src/index.ts](src/index.ts) 删除 `export * from './modules/DoL';`，保留通用入口和末尾的锁定操作。已有游戏模块时，直接把这一行改成它的入口。

```sh
bun run verify
bun run types
bun run package:zip
bun run package:verify
```

检查 `dist/modules/` 和 ZIP 里的 `boot.json`。通用包没有 `DoL/` 声明、`Simple Frameworks` 别名或 DoL 游戏版本要求。`main.ts` 负责创建框架，具体挂载哪些模块由新入口决定。

> [!IMPORTANT]
> 目标故事需要兼容的 SugarCube 2 ModLoader、ModLoaderGui、ConflictChecker 和 ModSubUiAngularJs。请先加载 ConflictChecker，ModSubUiAngularJs 依赖它。通用依赖写在 [package.json](package.json) 的 `scml` 中。打包时会合并 `src/modules/*/boot.json` 里的 `alias` 和 `dependenceInfo`。只改导出行仍会保留旧目录的声明和打包配置。

> [!TIP]
> 新故事有专属变量时，把变量类型和 `global.d.ts` 放到同一个游戏目录。需要自定义样式时，把 CSS 文本加入 `maplebirch.services.addonPlugin.styles`。需要云存档槽位时，在游戏入口提供数据库与压缩接口。

### 最小接入示例：Notebook

在上面的通用版本中，给故事挂载工具和笔记两个模块。打开故事后，笔记模块会记录它是否收到了 `:storyready`。

**第一步，在 `src/modules/Notebook/index.ts` 装配模块。**

```ts
import maplebirch, { ToolCollection } from '../../main';
export type * from './global';

export class Notebook {
  opened = false;

  Init(): void {
    // storyready 可能已经触发过。框架会向晚到的监听者回放一次。
    maplebirch.once(':storyready', () => {
      this.opened = true;
    });
  }
}

maplebirch.meta.core = ['tool', 'notes'];
maplebirch.define('tool', new ToolCollection(maplebirch));
maplebirch.define('notes', new Notebook(), ['tool']);
```

**第二步，在 `src/modules/Notebook/global.d.ts` 声明挂载结果。**

```ts
import type { ToolCollection } from '../../main';
import type { Notebook } from './index';

declare global {
  interface MaplebirchExtensions {
    readonly tool: ToolCollection;
    readonly notes: Notebook;
  }
}
```

**第三步，在副本的 `src/index.ts` 选择这个故事。**

```ts
// 只替换游戏入口，通用入口、已选服务和末尾的锁定操作保持原样。
export * from './modules/Notebook';
```

重新构建后，打开故事，在控制台检查 `Object.keys(maplebirch.dependencyGraph)`。应当只有 `tool` 和 `notes`。故事就绪后，`maplebirch.notes.opened` 应为 `true`。

> [!NOTE]
> 要给 DoL 增删单个模块，请同步调整 `DoL/index.ts` 中的依赖关系和 `CoreModules`。例如 `combat` 依赖 `npc`，直接删除 `NPC.ts` 会让战斗模块失去依赖。学校、社交等专属区域见 `DoL/ToolCollection/Zones.ts`。
