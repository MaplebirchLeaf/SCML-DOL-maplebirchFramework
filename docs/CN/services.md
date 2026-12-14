# 云存档与模组授权

[指南目录](README.md) · [English](../EN/services.md)

在原版存档页使用本地槽位不需要配置服务。想在设备间同步时，再部署自己的 Worker。发布加密模组的凭证和云存档的访问令牌各自独立。

> [!WARNING]
> 用测试存档验证上传与恢复。示例中的地址和凭证请替换为自己的配置，不要把密钥写入公开示例。

[部署并试用云存档](#部署并试用云存档) · [配置加密内容的授权](#配置加密内容的授权)

## 部署并试用云存档

云存档用于把 **DoL 原版本地存档**（IndexedDB 槽位）同步到 **你自己的云端**。服务端不由框架托管：你只需要部署一个自己的 Cloudflare Worker + R2 桶，并配一个访问令牌即可使用。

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

## 配置加密内容的授权

> [!NOTE]
> 框架本体不加密。该能力用于**依赖 maplebirch 的其它模组**的加密发行：把真实模组打包成加密壳 `.modpack`，壳在 ModLoader 的 `earlyload` 阶段向框架请求授权，验证通过后再解密并懒加载真实模组。

### 玩家侧流程

```mermaid
flowchart LR
  S["壳包 .modpack<br/>(earlyload)"] --> C{"检查 IndexedDB<br/>credentials 缓存"}
  C -->|命中且有效| D["解密真实模组<br/>并交给 ModLoader 懒加载"]
  C -->|缺失或过期| P["弹出授权输入框<br/>粘贴凭证或密码"]
  P --> V{"公钥验签与<br/>日期窗口校验"}
  V -->|通过| K["加密保存凭证"] --> D
  V -->|失败或取消| X["禁用该加密模组"]
```

1. 在游戏中把 `.modpack` 载入 ModLoader。壳包只暴露壳 `boot.json`、earlyload 解密器和 `.crypt` 分片。原始 `boot.json`、`auth.json`、脚本与资源都进入加密 payload。
2. 首次加载时框架弹出授权输入框，请粘贴配套工具签发的授权凭证（形如 `maplebirch-auth.<payload>.<signature>`），或对应授权密码。
3. 框架用壳内嵌的公钥验证签名与 `subject`/`key` 匹配，并按 `auth.json` 的日期配置校验有效期。
4. 验证通过 → 解密真实模组并交给 ModLoader 懒加载。框架会把凭证加密记住（按 `subject:key` 存于本地 IndexedDB 的 `credentials` 库），之后不再重复询问。
5. 关闭输入框或验证失败 → 框架**禁用该加密模组**（避免半加载状态）。已记住的凭证在失效时会自动清除并要求重新输入。

### 作者侧：生成加密壳与授权凭证

加密壳与授权凭证由**配套工具**签发：

- [DOL Mod Protection Tools](https://github.com/MaplebirchLeaf/dol-mod-protection-tools)（完整配置说明以其仓库 README 为准）

`auth.json` 最小配置：

```json
{
  "key": "main",
  "publicKey": "BASE64_SPKI_PUBLIC_KEY"
}
```

可选字段：`subject`、`name`、`prompt`（弹窗文案）与 `date`。`date` 支持按 `period: "day" | "month"` 校验、`timezone`（时区）与 `graceDays`（宽限天数）。转换后 `auth.json` 不会明文留在壳包中。

### 有效期与失效处理

> [!CAUTION]
> 校验失败或关闭授权弹窗会直接**禁用该加密模组**，避免出现半加载状态；本地记住的失效凭证也会被自动清除。

- 框架按 `auth.json` 中 `date` 声明的窗口（日/月、时区、宽限天数）校验凭证签发时间，不在窗口内视为无效。
- 凭证失效或更换授权时，框架会清除本地记住的旧凭证，回到弹窗输入流程。
- 如需恢复已禁用的模组，重新验证成功后即可正常加载。

---

[指南目录](README.md) · [English](../EN/services.md)
