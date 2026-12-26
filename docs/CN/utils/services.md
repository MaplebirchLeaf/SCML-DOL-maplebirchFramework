# 云存档与模组授权

[指南目录](../README.md) · [English](../../EN/utils/services.md)

云存档和模组加密分别配置，本地存档不依赖任何一项。要扩展游戏数据请看[数据扩展](../data/overview.md)。

| 想做什么                     | 从这里开始                                            |
| ---------------------------- | ----------------------------------------------------- |
| 连接已部署的云存档           | [游戏内操作](#游戏内操作) · [存档码](#存档码导入导出) |
| 搭建自己的云存档服务         | [部署 Worker](#部署-worker) · [使用限制](#使用限制)   |
| 使用加密模组或为模组配置授权 | [玩家授权](#玩家授权) · [作者配置](#作者配置)         |

## 云存档

> [!NOTE]
> 清除框架本地数据会移除保存的云端连接信息和凭证，保留云端存档。详见[本地数据清理](../core/resources-and-diagnostics.md#清除框架本地数据)。

云存档把 DoL 的本地存档同步到你部署的 Cloudflare Worker 和 R2 桶。首次配置请用测试槽位验证上传和恢复，别把访问令牌写进公开示例。

### 存档码与数据存储

```mermaid
flowchart LR
  G["游戏内「云存档」面板<br/>(DoL IndexedDB 槽位)"] -->|"HTTPS + Bearer Token<br/>(15 秒超时)"| W["Cloudflare Worker<br/>(cloudflare/worker.ts)"]
  W --> R["R2 私有桶<br/>slots/&lt;slot&gt;.json & save-code.json"]
```

游戏存档窗口会新增「云存档」标签页。面板把本地槽位以 JSON 记录上传到 Worker。

Worker 校验请求头 `Authorization: Bearer <token>` 通过后写入 R2：

- 槽位存档：`slots/<槽位>.json`
- 存档码：`save-code.json`

> [!IMPORTANT]
> 上传内容为导出记录（含 `slot`/`details`/`save`/`exportedAt`/`gameId`），是**明文 JSON**，框架不做业务层加密。请使用 HTTPS、足够随机的令牌并保持 R2 桶私有；需要端到端加密时请在 Worker 层自行实现。

### 部署 Worker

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
| `/save-code`   | GET / PUT          | 读取 / 写入存档码          |

### 游戏内操作

打开「存档」→「云存档」，填写 Worker 的 HTTPS 地址和与 `MAPLEBIRCH_TOKEN` 一致的访问令牌。点击「连接并刷新」查看云端列表。

- **上传**　在「本地槽位」选择已有存档，点击「上传至云端」。上传会写入云端同一槽位。
- **恢复**　在云端列表点击「恢复到本地」。例如恢复云端的存档 4 时，写入的是本地存档 4，无论上方选了哪个槽位。槽位 0 是自动存档。
- **删除**　点击云端存档旁的「删除」，只删除云端的这一份，保留本地存档。

> [!NOTE]
> 空槽位直接写入。覆盖已有存档时，如果两边的 `saveId` 不同或无法核对，框架会询问一次。相同存档按原版「保存时确认」设置处理。删除云端存档沿用「删除时确认」。

### 存档码导入/导出

| 操作       | 数据来源与去向                                     |
| ---------- | -------------------------------------------------- |
| 导出存档码 | 从所选本地槽位读取进度，填入文本框                 |
| 获取存档码 | 将当前游戏进度填入文本框                           |
| 上传存档码 | 用文本框中的内容覆盖云端存档码。留空时上传当前进度 |
| 下载存档码 | 将云端存档码填入文本框，当前进度保持不变           |
| 加载存档码 | 读取文本框中的存档码，当前未保存的进度会丢失       |

上传和加载分别沿用原版的保存和读档确认设置。

### 存档描述与 Worker 更新

云端列表显示存档名、描述和时间。未命名时显示 `saveId`。

缺少存档时间时显示上传时间。

**列表摘要可选。** 旧云存档即使没有摘要，也能正常下载和使用。

> [!WARNING]
> **不要为了补齐摘要而批量重传。** 每次上传都会覆盖对应云端槽位的全部内容。多台设备进度不一致时，较旧的本地存档可能覆盖较新的云端进度。上传前，请先确认本地进度是你想保留的版本。

如需在后续上传时生成摘要，请重新部署仓库中的 `cloudflare/worker.ts`。Worker 将名称、描述与存档时间写入 R2 对象的 `customMetadata`，`/saves` 列表只读取这些摘要，不下载完整游戏状态，并处理列表分页。

参考 [R2 Workers API](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/)。不需要创建新桶或更换访问令牌。

### 使用限制

> [!WARNING]
> 删除远端槽位**不可恢复**。若勾选「在此设备上记住令牌」，令牌会保存在当前浏览器的 `localStorage` 中，请勿在公共设备上勾选。

- 框架默认只在本地持久化 Worker 地址，不持久化令牌。请妥善保管令牌，泄漏等于任何人可读写你的云端存档。
- 游戏内仅接受 HTTPS Worker 地址。请求超过 15 秒会自动超时。
- 示例 Worker 接受的单次 JSON 请求最大为 32 MiB，并会拒绝格式错误或槽位不匹配的存档。

### 脚本查询云端槽位

开发自己的存档面板时，可由玩家提供地址和令牌。下例只读取槽位清单，不下载存档正文。`configure` 会更改本次运行使用的连接，调用前使用玩家选定的服务器。

```javascript
async function listCloudSlots(endpoint, token) {
  const cloud = maplebirch.services.cloudSave;
  cloud.configure({ endpoint, token, remember: false });
  const slots = await cloud.listRemote();
  return slots.map(({ slot, updatedAt, details }) => ({ slot, updatedAt, details }));
}
```

| 配置或操作                                                  | 行为                                                                                          |
| ----------------------------------------------------------- | --------------------------------------------------------------------------------------------- |
| `endpoint` / `token`                                        | 必填。HTTPS 服务根地址，不能带用户名、密码、查询参数或片段。令牌单独传入，省略 `Bearer ` 前缀 |
| `remember`                                                  | 默认 `false`。控制面板保存设置时是否保留令牌。调用 `configure` 本身不会写入本地存储           |
| `connect()` / `listRemote()`                                | 都会读取远端列表。需要返回数据时使用后者，允许旧槽位没有 `details`                            |
| `exportSlot(slot)` / `exportSlotCode(slot)`                 | 从本机读取一个槽位，分别返回存档记录或存档码。`exportCode()` 导出当前进度                     |
| `upload(slot)` / `download(slot, targetSlot?)`              | 整槽上传或下载。下载默认写入同号本地槽，第二个参数可指定其他槽位                              |
| `importSlot(record, targetSlot?)` / `deleteRemote(slot)`    | 将记录写入本地，默认使用 `record.slot`。后者删除服务器上的槽位                                |
| `uploadCode(code?)` / `downloadCode()` / `importCode(code)` | 上传独立存档码（省略时取当前进度）、只取回文本、把存档码载入当前游戏                          |

> [!WARNING]
> 直接调用写入接口会跳过面板确认。只查进度使用 `listRemote()`。不要把令牌写进发布包，也不要为补摘要批量上传存档。

## 模组加密

### 玩家授权

把 `.modpack` 加入 ModLoader，确保框架已启用且包含 `CredentialVault`。如果出现授权窗口，粘贴作者提供的完整凭证，格式为 `maplebirch-auth.<payload>.<signature>`。

云存档访问令牌不能用于模组授权。

```mermaid
flowchart TD
  A["加载需要凭证的模组"] --> B{"本机缓存的凭证有效吗？"}
  B -->|有效| C["交给 ModLoader 加载"]
  B -->|没有或已过期| D["粘贴作者签发的凭证"]
  D --> E{"解密和校验通过吗？"}
  E -->|通过| C
  E -->|失败| D
  D -->|关闭窗口| F["仅跳过本次加载"]
```

- **输错了**　可以在弹窗中重试。点击「本次跳过」、关闭弹窗或按 Esc 都只跳过本次加载。模组仍保持启用，下次启动时可以重新输入凭证。
- **以前能用，现在又要求输入**　框架会清除失效的缓存。检查凭证周期和模组版本，需要时向作者索取新凭证。
- **没有出现弹窗**　有效凭证会加密缓存在本地 IndexedDB 的 `credentials` 存储区。作者选择「无需凭证」时，加载脚本会直接使用随包提供的密码。

### 作者配置

使用 [DoL Mod Protection Tools](https://github.com/MaplebirchLeaf/Dol-Mod-Protection-Tools) 1.1.0。在工具仓库运行 `bun install --frozen-lockfile`，再运行 `bun start`。

以下示例假设原始 ZIP 根目录有 `boot.json`，其中 `name` 为 `MyMod`。

| 任务     | 终端菜单                | 保留或分发的文件                                                                 |
| -------- | ----------------------- | -------------------------------------------------------------------------------- |
| 首次发布 | 打包模组 → 首次打包     | 发布 `MyMod.modpack`，把 `MyMod.credential.txt` 单独交给获授权的玩家。           |
| 更新模组 | 打包模组 → 沿用作者密钥 | 选择新版原始 ZIP 和原来的 `MyMod.keys.json`。保持模组标识、授权 key 和密码一致。 |
| 续签     | 签发凭证                | 选择原密钥，日期保留「自动」。只需分发新的凭证。                                 |

> [!CAUTION]
> `MyMod.keys.json` 包含私钥和密码，请单独备份，切勿放进原始 ZIP 或发布包。「无需凭证」会把密码随包分发，任何持有者都能打开。

### 自定义加载脚本

打包工具已经生成加载脚本时，无需再次调用。自行维护加载器时，可以把已有的解密函数传给框架，返回值为 `Promise<boolean>`。

```javascript
function loadProtectedMod(modName, key, decrypt) {
  return maplebirch.services.addonPlugin.loadCrypt({
    modName,
    cache: { subject: modName, key },
    prompt: { name: modName },
    decrypt
  });
}
```

| 字段                         | 填写方式                                                                                                                                     |
| ---------------------------- | -------------------------------------------------------------------------------------------------------------------------------------------- |
| `modName`                    | 省略时读取正在执行的模组名，延后调用时显式传入                                                                                               |
| `cache`                      | 可选。`subject` 与 `key` 都有值才会查找凭证缓存，须与打包端约定一致                                                                          |
| `prompt`                     | 可选。`name`、`title`、`label`、`placeholder`、`hint` 分别控制模组名、标题、说明、输入提示和帮助                                             |
| `decrypt(password, context)` | 必填异步函数。上下文含 `modName`，使用凭证时还有 `credential` 和 `payload`。凭证模式返回 `{ data, auth }`，分别为可加载的 ZIP 和包内授权配置 |
| `auth`                       | 包内配置包含 `key` 和 `publicKey`。可选 `subject`、`name`、`prompt`，以及 `date.period`、`date.timezone`、`date.graceDays`                   |
| `password` / `lazyOptions`   | 可选。前者是随包提供的密码，后者传给 ModLoader 的延迟加载接口                                                                                |

### 有效期与失效处理

需要自定义提示或凭证周期时，使用工具生成公开配置 `auth.json`。最小配置只需要授权标识和公钥。

```json
{
  "key": "main",
  "publicKey": "BASE64_SPKI_PUBLIC_KEY"
}
```

`subject` 默认取 `boot.json.name`。`name` 和 `prompt` 控制弹窗文字。

框架从解密后的配置读取公钥，在加载真实模组前核对签名、`subject` 和 `key`。

如果配置了 `date`，签发时应使用相同的 `period`（`day` 或 `month`）与 `timezone`。`graceDays` 控制前后宽限天数。

若凭证还带有 `expiresAt`，超过该时间也会失效。

## 配置与 API 速查

| 字段               | 类型                | 必填 | 默认值         | 说明/示例                          |
| ------------------ | ------------------- | ---- | -------------- | ---------------------------------- |
| `Worker URL`       | HTTPS 地址          | 是   | —              | 在云存档面板填写                   |
| `MAPLEBIRCH_TOKEN` | Worker 密钥         | 是   | —              | Worker 的 Bearer 认证              |
| `subject`          | 字符串              | 否   | boot.json.name | 加密模组凭证范围                   |
| `key`              | 字符串              | 是   | —              | 授权密钥标识                       |
| `publicKey`        | JsonWebKey / string | 是   | —              | JWK 对象或 Base64 编码的 SPKI 公钥 |

## 常见问题与排错

- 能用云存档令牌解锁模组吗？不能，两套凭证独立。
- 旧档没有摘要？不用重传，旧档仍然可用。
- 调试连接？先看 `/health`，再用测试槽位核对上传和恢复。
