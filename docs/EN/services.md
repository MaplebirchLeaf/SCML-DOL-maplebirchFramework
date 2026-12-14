# Cloud saves and mod access

[Guide index](README.md) · [中文](../CN/services.md)

Local save slots require no service. Deploy a Worker for sync between devices. Encrypted mod credentials are separate from the token used for cloud saves.

> [!WARNING]
> Verify upload and restore with a test save. Replace sample addresses and credentials locally. Keep secrets out of published examples.

[Deploy and try cloud saves](#deploy-and-try-cloud-saves) · [Configure access to encrypted content](#configure-access-to-encrypted-content)

## Deploy and try cloud saves

Cloud save syncs **DoL's native local saves** (IndexedDB slots) to **your own cloud storage**. The server side is not hosted by the framework: bring your own Cloudflare Worker + R2 bucket, protected by an access token.

### How it works

```mermaid
flowchart LR
  G["In-game Cloud Save Panel<br/>(DoL IndexedDB slots)"] -->|"HTTPS + Bearer Token<br/>(15s timeout)"| W["Cloudflare Worker<br/>(cloudflare/worker.ts)"]
  W --> R["Private R2 Bucket<br/>slots/&lt;slot&gt;.json & save-code.json"]
```

An extra **"Cloud Save"** tab is added to the in-game settings. The panel uploads local slots to the Worker as JSON records; after checking `Authorization: Bearer <token>`, the Worker stores them in R2:

- Slot saves: `slots/<slot>.json`
- Export code: `save-code.json`

> [!IMPORTANT]
> Uploaded records contain `slot`/`details`/`save`/`exportedAt`/`gameId` and are **plain JSON** — there is no application-level encryption. Use HTTPS, a strong random token, and keep the R2 bucket private; implement end-to-end encryption in the Worker yourself if needed.

### Deploying your own Worker (once)

The `cloudflare/` directory at the repo root ships a deployable Worker (`worker.ts` + `wrangler.jsonc`):

1. Install and log in to wrangler:

   ```bash
   bunx wrangler login
   ```

2. Inside `cloudflare/`, create the R2 bucket (`wrangler.jsonc` already declares the `SAVE_BUCKET` binding → bucket name `maplebirch-save`; edit if needed):

   ```bash
   bunx wrangler r2 bucket create maplebirch-save
   ```

3. Set the access token (required secret `MAPLEBIRCH_TOKEN`; use a long random string):

   ```bash
   bunx wrangler secret put MAPLEBIRCH_TOKEN
   ```

4. Deploy:

   ```bash
   bunx wrangler deploy
   ```

After deployment, `https://<worker-name>.<your-subdomain>.workers.dev/health` should return `{ "ok": true }`.

#### Worker endpoints

All endpoints except `/health` require the `Authorization: Bearer <MAPLEBIRCH_TOKEN>` header:

| Endpoint       | Methods            | Description                       |
| :------------- | :----------------- | :-------------------------------- |
| `/health`      | GET                | Health check                      |
| `/saves`       | GET                | List remote slots                 |
| `/saves/:slot` | PUT / GET / DELETE | Upload / download / delete a slot |
| `/save-code`   | GET / PUT          | Read / write the export code      |

### Using it in-game

1. Open the in-game settings → the **Cloud Save** tab.
2. Fill in:
   - **Address**: your Worker URL, e.g. `https://maplebirch-cloud-save.<your-subdomain>.workers.dev`
   - **Access token**: must match `MAPLEBIRCH_TOKEN`
3. Click **Connect** to verify (the remote list refreshes), then you can:
   - **Slots**: pick a local slot and upload; download / delete remote slots (slot 0 is Autosave, 1–200 are manual slots; automatically detects existing local saves and selects the most recent save by default)
   - **Export code**: generate an export code for the current save or a chosen slot and upload it; or download the cloud code and import it by pasting

### Save descriptions and Worker updates

The remote list follows the native save layout: a separate gold name, a single-line description with overflow truncated, and a small teal date below. Names come from `details.metadata.saveName`, with `saveId` used for unnamed saves; descriptions come from `details.title`. The date shows the saved time when available, otherwise the upload time. Hover over it to see its source and upload time. Deletion confirmation shows the full summary and both dates. Older records without descriptions can still be downloaded and deleted.

Redeploy the supplied `cloudflare/worker.ts` to enable this feature. The Worker writes names, descriptions and saved times into R2 object `customMetadata`. The `/saves` list reads these summaries without downloading full game states and handles pagination. See the [R2 Workers API](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/).

After updating the Worker, upload each existing cloud save again from its original local slot to populate its summary. If the local copy is missing, download the old cloud save first, then upload it again. No new bucket or access token is required.

### Notes

> [!WARNING]
> Deleting a remote slot **cannot be undone**. Checking "Remember access token on this device" stores the token in browser `localStorage` — avoid enabling it on shared devices.

- By default, the framework persists only the Worker URL and keeps the token in memory. Keep your token safe — anyone who has it can read and write your cloud saves.
- The game accepts HTTPS Worker addresses only. Requests time out after 15 seconds.
- The example Worker accepts JSON request bodies up to 32 MiB and rejects malformed saves or payloads whose slot does not match the URL.

## Configure access to encrypted content

> [!NOTE]
> The framework itself is not encrypted. This capability exists for **encrypted distribution of other mods that depend on maplebirch**: the real mod is packed into an encrypted shell `.modpack`, which asks the framework for authorization during ModLoader's `earlyload` phase and only then decrypts and lazy-loads the real mod.

### Player-side flow

```mermaid
flowchart LR
  S["Shell .modpack<br/>(earlyload)"] --> C{"Check IndexedDB<br/>credentials store"}
  C -->|valid cache| D["Decrypt real mod<br/>& lazy-load via ModLoader"]
  C -->|missing or expired| P["Show auth prompt<br/>Paste credential or password"]
  P --> V{"Verify signature &<br/>date window"}
  V -->|valid| K["Store encrypted credential"] --> D
  V -->|failed or cancelled| X["Disable encrypted mod"]
```

1. Load the `.modpack` into ModLoader in-game. The shell exposes only the shell `boot.json`, the earlyload decryptor, and `.crypt` shards; the original `boot.json`, `auth.json`, scripts, and assets all live inside the encrypted payload.
2. On first load the framework shows an authorization prompt: paste an authorization credential issued by the companion tool (shape `maplebirch-auth.<payload>.<signature>`), or the matching authorization password.
3. The framework verifies the signature against the public key embedded in the shell and checks that `subject`/`key` match, then validates the issuance window configured in `auth.json`.
4. On success → it decrypts the real mod and hands it to ModLoader for lazy loading; the credential is stored encrypted (keyed by `subject:key` in the local IndexedDB `credentials` store), so later loads do not ask again.
5. Closing the prompt or failing verification → the framework **disables that encrypted mod** (to avoid half-loaded state); stale remembered credentials are cleared automatically and the prompt is shown again.

### Author-side: generating the shell and credentials

The encrypted shell and authorization credentials are produced by the **companion tool**:

- [DOL Mod Protection Tools](https://github.com/MaplebirchLeaf/dol-mod-protection-tools) (its README is authoritative for full configuration)

Minimal `auth.json`:

```json
{
  "key": "main",
  "publicKey": "BASE64_SPKI_PUBLIC_KEY"
}
```

Optional fields: `subject`, `name`, `prompt` (dialog copy) and `date`. `date` supports validation by `period: "day" | "month"`, `timezone`, and `graceDays`. After conversion, `auth.json` is not kept in plain text in the shell package.

### Validity and invalidation

> [!CAUTION]
> Failing verification or closing the prompt immediately **disables the encrypted mod** to avoid half-loaded state, and stale remembered credentials are cleared automatically.

- The framework validates the credential issuance time against the window declared by `date` in `auth.json` (day/month, timezone, grace days); credentials outside the window are treated as invalid.
- When a credential expires or is replaced, the framework clears the locally remembered one and returns to the prompt flow.
- Re-verifying successfully restores normal loading.

---

[Guide index](README.md) · [中文](../CN/services.md)
