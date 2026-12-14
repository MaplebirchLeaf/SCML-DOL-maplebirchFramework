# 贡献指南

感谢你关注并参与 **`SCML-DOL-maplebirchFramework`** 的开发。无论是修复 Bug、补全兼容适配，还是完善文档与示例，都欢迎提交 Issue 或 Pull Request。

> [!TIP]
> 如果你只是想使用框架制作模组，请先阅读[模组制作者文档（中文）](docs/CN/README.md)或[English Documentation](docs/EN/README.md)。本文面向直接修改框架源码与文档的开发者。

---

## 环境准备与常用命令

仓库使用 **Bun**（CI 环境为 `1.4.2`）管理依赖与构建脚本。在仓库根目录执行：

```sh
bun install --frozen-lockfile
bun run fix
bun run verify
bun run build
```

常用调试与校验脚本：

- `bun run fix`：自动修复 `oxlint` 问题并格式化全部文件。
- `bun run verify`：依次运行类型检查（主工程与 Worker）、代码风格检查、`docs:check` 与第三方许可检查。
- `bun run docs:check`：单独校验 `docs/CN/` 与 `docs/EN/` 中的代码示例。
- `bun run package:zip` / `bun run package:verify`：生成供 DoL + SugarCube 2 ModLoader 实机测试的 ZIP 包并校验包内结构。
- `bun run types:pack`：打包并试检对外发布的 TypeScript 类型包。
- `bun run build:all`：一次执行许可生成、类型构建、全量打包与包体校验。

---

## 仓库目录概览

- **启动与导出**：`src/index.ts`（接入 DoL）、`src/core.ts`（组装运行时）、`src/main.ts`（公共导出）。
- **宿主与基础服务**：`src/host/`（DoL、SugarCube 与 ModLoader 封装）、`src/infra/`（事件、生命周期与诊断）、`src/services/`（模组加载、配置与存储）。
- **功能模块与兼容层**：
  - `src/modules/Frameworks/`：通用框架能力。
  - `src/modules/DoL/`：DoL 专用接入（`index.ts` 按依赖挂载，`Integration.ts` 对接运行时，`SourcePatches.ts` 处理阶段补丁，`Patches/` 暴露 `tool.patch` 接口）。
  - `src/compat/`：DoL 分支及第三方模组适配（图包与美化选择器适配位于 `src/compat/ImagePacks.ts`）。
- **宏、界面、迁移与文档**：`src/macros/`、`src/twee/`、`src/styles/`、`src/assets/`、`src/migrations/`、`docs/{CN,EN}/`、`scripts/`、`cloudflare/`。

---

## 开发与代码约定

- **能追加就不覆盖**：接入原版优先使用现有区域、事件与宏；确需修改原版源码时，只覆盖最小范围，选用跨语言稳定的结构锚点并核对匹配次数。参考[区域挂点](docs/CN/tool/zones.md) · [源码补丁](docs/CN/patch/catalog.md)
- **接口、类型与双语文档同步**：修改公开接口、默认行为或宏签名时，同步检查调用方与类型声明，并更新 `docs/CN/` 和 `docs/EN/` 文档及示例。参考[SugarCube 宏](docs/CN/tool/macros.md)
- **存档归属**　框架按 DoL 0.5.14.x 初始化当前字段。模组作者可以主动使用 [`tool.migration`](docs/CN/tool/migration.md) 处理自己的存档。框架自身不读取、搬运或删除历史字段。
- **事件命名**　动态任务用 `模组名:动作`，例如 `maplebirch:decayFluids`。框架通知沿用 `:variable` 等名称。方法名借助所在类表达上下文，单次转发直接调用所属对象。
- **命名与注释**：TypeScript 类使用 `PascalCase`，方法与成员使用 `camelCase`，存档内部字段与 Twee 临时变量使用 `snake_case`。注释尽量写在关键逻辑旁，说明为什么选择该锚点、时序或结算顺序。

---

## 提交前验证

1. **自动化检查**：确保 `bun run verify` 与 `bun run build` 通过；涉及发包脚本或对外类型时，额外执行 `bun run types:pack`、`bun run package:zip` 与 `bun run package:verify`（与 [CI 工作流](.github/workflows/ci.yml) 一致）。
2. **实机验证**：
   - 改动启动顺序或模块注册时，在实际调用该功能的模组中测一次冷启动与读档后首次调用。
   - 改动源码补丁时，确认补丁全部命中并从原版入口走到受影响分支。
   - 改动存档或结算时，同时测试新档与旧档；改动分支适配时，在对应分支与原版中分别复测。

---

## 反馈问题与提交 PR

- **提交 Issue**：请附上 DoL、ModLoader、框架及相关模组的版本、加载顺序与复现步骤，建议在框架设置中使用「复制诊断」导出加载与补丁记录。[反馈与讨论](README.md#反馈与讨论)
- **提交 PR**：说明改动解决的问题、涉及的接口或加载阶段，以及已完成测试的范围；可独立验证的改动建议拆分为单独提交。
