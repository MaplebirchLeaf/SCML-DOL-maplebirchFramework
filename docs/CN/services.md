# 可选服务

[指南目录](README.md) · [English](../EN/services.md)

只在本机读写存档时，无需配置任何服务。默认构建提供以下三项服务，按需使用即可。

[云存档](#部署并试用云存档) · [修复助手](#修复助手) · [模组授权](#配置加密内容的授权)

## 部署并试用云存档

云存档把 DoL 的本地存档同步到你部署的 Cloudflare Worker 和 R2 桶。首次配置请用测试槽位验证上传和恢复，别把访问令牌写进公开示例。

### 工作原理

```mermaid
flowchart LR
  G["游戏内「云存档」面板<br/>(DoL IndexedDB 槽位)"] -->|"HTTPS + Bearer Token<br/>(15 秒超时)"| W["Cloudflare Worker<br/>(cloudflare/worker.ts)"]
  W --> R["R2 私有桶<br/>slots/&lt;slot&gt;.json & save-code.json"]
```

游戏内设置界面会新增一个「云存档」标签页。面板把本地槽位以 JSON 记录上传到 Worker。Worker 校验请求头 `Authorization: Bearer <token>` 通过后写入 R2：

- 槽位存档：`slots/<槽位>.json`
- 导出码：`save-code.json`

> [!IMPORTANT]
> 上传内容为导出记录（含 `slot`/`details`/`save`/`exportedAt`/`gameId`），是**明文 JSON**，框架不做业务层加密。请使用 HTTPS、足够随机的令牌并保持 R2 桶私有；需要端到端加密时请在 Worker 层自行实现。

### 部署自己的 Worker（一次性）

仓库根 `cloudflare/` 目录已提供可部署的 Worker（`worker.ts` + `wrangler.jsonc`）：

1. 安装并登录 wrangler：

   ```bash
   bunx wrangler login
   ```

2. 在 `cloudflare/` 目录创建 R2 桶（`wrangler.jsonc` 已声明绑定 `SAVE_BUCKET` → 桶名 `maplebirch-save`，可按需修改）：

   ```bash
   bunx wrangler r2 bucket create maplebirch-save
   ```

3. 设置访问令牌（必填 secret `MAPLEBIRCH_TOKEN`，请使用足够长的随机串）：

   ```bash
   bunx wrangler secret put MAPLEBIRCH_TOKEN
   ```

4. 部署：

   ```bash
   bunx wrangler deploy
   ```

部署完成后访问 `https://<worker名>.<你的子域>.workers.dev/health` 应返回 `{ "ok": true }`。

#### Worker 端点

除 `/health` 外均要求请求头 `Authorization: Bearer <MAPLEBIRCH_TOKEN>`：

| 端点           | 方法               | 说明                       |
| :------------- | :----------------- | :------------------------- |
| `/health`      | GET                | 健康检查                   |
| `/saves`       | GET                | 远端槽位列表               |
| `/saves/:slot` | PUT / GET / DELETE | 上传 / 下载 / 删除指定槽位 |
| `/save-code`   | GET / PUT          | 读取 / 写入导出码          |

### 游戏内使用

1. 打开游戏设置 → 「云存档」标签页。
2. 填写：
   - **地址**：你的 Worker 地址，例如 `https://maplebirch-cloud-save.<你的子域>.workers.dev`
   - **访问令牌**：与 `MAPLEBIRCH_TOKEN` 一致
3. 点「连接」验证（会自动刷新远端列表），之后可：
   - **槽位**：选择本地槽位后上传。对远端槽位下载 / 删除（槽位 0 为自动存档，1–200 为手动槽位，系统会自动识别本地已有存档并默认选中最近保存的槽位）
   - **导出码**：把当前存档或指定槽位生成一段导出码并上传到云端。也可下载云端导出码，或直接粘贴导入

### 存档描述与 Worker 更新

远端列表沿用原版存档布局：名称独立显示为 `gold`，右侧描述保持单行，超长内容省略，下方日期使用小号 `teal`。名称读取 `details.metadata.saveName`，未命名时显示 `saveId`，描述读取 `details.title`。日期优先显示存档时间，缺失时显示上传时间，悬停日期可查看时间来源及上传时间。删除确认显示完整摘要与两种时间。没有描述的旧记录仍可下载和删除。

此功能需要重新部署仓库中的 `cloudflare/worker.ts`。Worker 将名称、描述与存档时间写入 R2 对象的 `customMetadata`，`/saves` 列表只读取这些摘要，不下载完整游戏状态，并处理列表分页。参考 [R2 Workers API](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/)。

更新 Worker 后，已有云存档需要从原本的本地槽位重新上传一次，才能补齐列表摘要。如果本地没有对应记录，可先下载旧云存档，再重新上传。不需要创建新桶或更换访问令牌。

### 注意事项

> [!WARNING]
> 删除远端槽位**不可恢复**。若勾选「在此设备上记住访问令牌」，令牌会保存在当前浏览器的 `localStorage` 中，请勿在公共设备上勾选。

- 框架默认只在本地持久化 Worker 地址，不持久化令牌。请妥善保管令牌，泄漏等于任何人可读写你的云端存档。
- 游戏内仅接受 HTTPS Worker 地址。请求超过 15 秒会自动超时。
- 示例 Worker 接受的单次 JSON 请求最大为 32 MiB，并会拒绝格式错误或槽位不匹配的存档。

## 修复助手

假设昨天还能在孤儿院卧室看到模组添加的选项，今天更新后却找不到了。先用同一个存档，在相同时间、相同地点重现问题。记下选项原本的文字和出现条件，复测时就知道该检查什么。

在 ModLoader 中打开框架设置，开启「调试模式」，点击「修复助手」。默认构建包含这项服务。自定义构建如果移除了 `Repair`，这里就不会出现按钮。

> [!WARNING]
> 点击「分析」会向你配置的模型接口发送诊断、相关源码和选定的存档字段，可能产生费用。完整存档留在本地。只使用你信任的接口，操作前另存一个测试槽位。

### 从配置到复测

1. **配置**　选择 OpenAI Compatible、Anthropic / Claude 或 Google Gemini，填写 API URL 和 API Key。点击「获取模型」，也可以勾选「手动填写」。点击「测试」检查连接。连接配置和密钥保存在本机。
2. **分析**　切换到「分析」页，点击底部的「分析」。先读「结论」，展开「依据」，确认它指向出问题的段落或变量。
3. **修复预览**　对照「修改前」和「修改后」。如果只是卧室的选项消失，方案却要重置整段任务进度，先别保存。检查[补丁报告](tool/zones.md#补丁报告)里实际命中了几处。
4. **保存**　在「分析」页保存方案后，助手会切换到「记忆」。重载游戏，回到同一存档和段落。确认选项只出现一次、点击后能进入正确段落、返回后状态正常。
5. **确认修复**　在「记忆」里找到「待复测」的记录。复测通过再点「确认修复」。如果结果不对，点「停用」，重载游戏并读取修改前的测试存档。

> [!TIP]
> 「配置」页的「保存」记录连接信息。「分析」页的「保存」记录修复方案，只有生成可预览的修改后才会出现。重载时框架会在本地重新校验已保存的方案，无需再次调用模型。

### 看懂记忆里的状态

| 状态         | 接下来怎么做                                             |
| ------------ | -------------------------------------------------------- |
| 待重载       | 重新加载游戏。涉及存档字段时还需进入相应存档。           |
| 待复测       | 按原步骤重现问题，确认修复效果。                         |
| 已验证       | 你已确认这条修复。后续加载时框架仍会校验目标。           |
| 已停用       | 记录仍在。需要时可重新启用并重载。                       |
| 已失效、失败 | 查看错误信息，检查模组版本和加载顺序，再按当前情况分析。 |

停用记录无法撤回已经写入存档的游戏进度。框架保留原始模组 ZIP 和 ModLoader 安装包。模组作者可以查看[状态与源码权限](tool/zones.md#状态与源码权限)，了解哪些修改会被拒绝。

## 配置加密内容的授权

### 玩家侧流程

把 `.modpack` 加入 ModLoader，确保框架已启用且包含 `CredentialVault`。如果出现授权窗口，粘贴作者提供的完整凭证，格式为 `maplebirch-auth.<payload>.<signature>`。云存档访问令牌和模型 API Key 都不能用于模组授权。

```mermaid
flowchart TD
  A["加载需要凭证的模组"] --> B{"本机缓存的凭证有效吗？"}
  B -->|有效| C["交给 ModLoader 加载"]
  B -->|没有或已过期| D["粘贴作者签发的凭证"]
  D --> E{"解密和校验通过吗？"}
  E -->|通过| C
  E -->|失败| D
  D -->|关闭窗口| F["禁用该模组"]
```

- **输错了**　可以在弹窗中重试。关闭窗口会禁用该模组，下次请先在 ModLoader 中重新启用。
- **以前能用，现在又要求输入**　框架会清除失效的缓存。检查凭证周期和模组版本，需要时向作者索取新凭证。
- **没有出现弹窗**　有效凭证会加密缓存在本地 IndexedDB 的 `credentials` 存储区。作者选择「无需凭证」时，加载脚本会直接使用随包提供的密码。

### 作者侧流程

使用 [DoL Mod Protection Tools](https://github.com/MaplebirchLeaf/Dol-Mod-Protection-Tools) 1.1.0。在工具仓库运行 `bun install --frozen-lockfile`，再运行 `bun start`。以下示例假设原始 ZIP 根目录有 `boot.json`，其中 `name` 为 `MyMod`。

| 任务     | 终端菜单                | 保留或分发的文件                                                                 |
| -------- | ----------------------- | -------------------------------------------------------------------------------- |
| 首次发布 | 打包模组 → 首次打包     | 发布 `MyMod.modpack`，把 `MyMod.credential.txt` 单独交给获授权的玩家。           |
| 更新模组 | 打包模组 → 沿用作者密钥 | 选择新版原始 ZIP 和原来的 `MyMod.keys.json`。保持模组标识、授权 key 和密码一致。 |
| 续签     | 签发凭证                | 选择原密钥，日期保留「自动」。只需分发新的凭证。                                 |

> [!CAUTION]
> `MyMod.keys.json` 包含私钥和密码，请单独备份，切勿放进原始 ZIP 或发布包。「无需凭证」会把密码随包分发，任何持有者都能打开。

### 有效期与失效处理

需要自定义提示或凭证周期时，使用工具生成公开配置 `auth.json`。最小配置只需要授权标识和公钥。

```json
{
  "key": "main",
  "publicKey": "BASE64_SPKI_PUBLIC_KEY"
}
```

`subject` 默认取 `boot.json.name`。`name` 和 `prompt` 控制弹窗文字。框架从解密后的配置读取公钥，在加载真实模组前核对签名、`subject` 和 `key`。

如果配置了 `date`，签发时应使用相同的 `period`（`day` 或 `month`）与 `timezone`。`graceDays` 控制前后宽限天数。若凭证还带有 `expiresAt`，超过该时间也会失效。

---

[指南目录](README.md) · [English](../EN/services.md)
