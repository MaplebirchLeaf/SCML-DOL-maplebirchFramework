# Optional services

[Guide index](README.md) · [中文](../CN/services.md)

Local saves work without any setup. The default build includes three optional services. Configure only the ones you need.

[Cloud saves](#deploy-and-try-cloud-saves) · [Repair assistant](#repair-assistant) · [Mod access](#configure-access-to-encrypted-content)

## Deploy and try cloud saves

Cloud saves sync local DoL slots to your own Cloudflare Worker and R2 bucket. Verify upload and restore with a test slot first. Keep the access token out of public examples.

### How it works

```mermaid
flowchart LR
  G["In-game Cloud Save Panel<br/>(DoL IndexedDB slots)"] -->|"HTTPS + Bearer Token<br/>(15s timeout)"| W["Cloudflare Worker<br/>(cloudflare/worker.ts)"]
  W --> R["Private R2 Bucket<br/>slots/&lt;slot&gt;.json & save-code.json"]
```

The **Cloud Save** tab appears in the **Saves** window. The panel uploads local slots to the Worker as JSON records; after checking `Authorization: Bearer <token>`, the Worker stores them in R2:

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

Open **Saves** → **Cloud Save**. Enter your Worker's HTTPS address and the access token matching `MAPLEBIRCH_TOKEN`. Select **Connect and Refresh** to list your cloud saves.

- **Upload** — Choose a saved game under **Local slot** and select **Upload** to write to the same slot in the cloud.
- **Restore** — Select **Restore** next to a cloud save. Restoring cloud slot 4 writes to local slot 4, regardless of the selection above. Slot 0 is the autosave.
- **Delete** — Select **Delete** next to a cloud save to delete only the cloud copy. The local save stays intact.

> [!NOTE]
> Empty slots need no confirmation. When overwriting a save, the framework asks once if the two `saveId` values differ or cannot be compared. Matching saves use the game's save confirmation setting. Deleting a cloud save uses the game's delete confirmation setting.

You can also transfer a **save code**. Use **Create Code** for your current progress or **Export Code** for a saved slot. **Upload Code** replaces the cloud code. An empty box uses your current progress. **Download Code** only fills the box. **Load Code** discards unsaved progress. Uploading and loading codes follow the game's save and load confirmation settings respectively.

### Save descriptions and Worker updates

The remote list follows the native save layout: a separate gold name, a single-line description with overflow truncated, and a small teal date below. Names come from `details.metadata.saveName`, with `saveId` used for unnamed saves; descriptions come from `details.title`. The date shows the saved time when available, otherwise the upload time. Hover over it to see its source and upload time. Older records without descriptions can still be downloaded and deleted.

Redeploy the supplied `cloudflare/worker.ts` to enable this feature. The Worker writes names, descriptions and saved times into R2 object `customMetadata`. The `/saves` list reads these summaries without downloading full game states and handles pagination. See the [R2 Workers API](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/).

After updating the Worker, upload each existing cloud save again from its original local slot to populate its summary. If the local copy is missing, download the old cloud save first, then upload it again. No new bucket or access token is required.

### Notes

> [!WARNING]
> Deleting a remote slot **cannot be undone**. Checking "Remember token on this device" stores the token in browser `localStorage` — avoid enabling it on shared devices.

- By default, the framework persists only the Worker URL and keeps the token in memory. Keep your token safe — anyone who has it can read and write your cloud saves.
- The game accepts HTTPS Worker addresses only. Requests time out after 15 seconds.
- The example Worker accepts JSON request bodies up to 32 MiB and rejects malformed saves or payloads whose slot does not match the URL.

## Repair assistant

A mod added an option to the orphanage bedroom yesterday. After an update it disappeared. Load the same save and revisit the bedroom at the same time of day. Write down the option text and the conditions that used to make it appear. These are your checks after reloading.

Open the framework settings in ModLoader, select **Enable debug mode**, then **Repair assistant**. The default build includes the service. Custom builds that omit `Repair` also omit this button.

> [!WARNING]
> **Analyze** sends diagnostics, relevant source code and selected save fields to the model API you configure. Fees may apply. Your full save stays local. Choose a provider you trust and keep a separate test save before applying changes.

### From setup to retesting

1. **Settings**

   Choose **OpenAI Compatible**, **Anthropic / Claude** or **Google Gemini**, then enter your **API URL** and **API key**. Use **Fetch models** or **Manual entry** to select a model. Select **Test** to check the connection. The settings and key are stored locally.

2. **Analyze**

   Open the **Analyze** tab and select **Analyze** at the bottom. Read **Summary** and expand **Evidence**. Check that the proposal addresses the passage or variable involved.

3. **Repair preview**

   Compare **Before** and **After**. If a missing bedroom option leads to a proposal to reset an entire quest, hold off on saving. Check the match count in the [patch report](tool/zones.md#patch-reports).

4. **Save**

   Saving the proposal on the **Analyze** tab opens **Repair history**. Reload the game and revisit the same passage with the same save. Check that the option appears once, leads to the right passage and leaves the expected state when you return.

5. **Confirm fix**

   Find the **Unverified** entry in **Repair history**. Select **Confirm fix** only after retesting it. If the result is wrong, select **Disable**, reload and open your earlier test save.

> [!TIP]
> **Save** in **Settings** stores the connection. **Save** in **Analyze** stores the proposal and appears only when there are changes to preview. On reload the framework validates saved proposals locally without calling the model again.

### Reading the repair history

| Status             | Next step                                                                                  |
| ------------------ | ------------------------------------------------------------------------------------------ |
| Pending reload     | Reload the game. For save fields, load the relevant save as well.                          |
| Unverified         | Repeat the original steps and check the result.                                            |
| Verified           | You have confirmed the fix. The framework still checks its targets on later loads.         |
| Disabled           | The entry is still available. Enable it and reload to try again.                           |
| Outdated or Failed | Read the error, check mod versions and load order, then analyze the current problem again. |

Disabling a record cannot undo changes already persisted in a save. The framework leaves the original ZIP and the installed ModLoader package intact. See [State and source permissions](tool/zones.md#state-and-source-permissions) for the limits on proposed changes.

## Configure access to encrypted content

### Player-side flow

Add the `.modpack` to ModLoader and check that the framework is enabled and includes `CredentialVault`. If prompted, paste the complete credential supplied by the author. It looks like `maplebirch-auth.<payload>.<signature>`. Cloud save tokens and model API keys cannot unlock mods.

```mermaid
flowchart TD
  A["Load a mod that requires a credential"] --> B{"Valid local credential?"}
  B -->|Yes| C["Load through ModLoader"]
  B -->|Missing or expired| D["Paste the credential from the author"]
  D --> E{"Decryption and verification successful?"}
  E -->|Yes| C
  E -->|No| D
  D -->|Close prompt| F["Skip this launch only"]
```

- **Typo in the credential?** Try again in the prompt. Select **Skip this time**, close the prompt or press Esc to skip this launch. The mod stays enabled. You can enter a credential next time.
- **Prompted again after a previous success?** The framework clears invalid cached credentials. Check the validity period and mod version, then ask the author for a new credential if needed.
- **No prompt?** The framework caches valid credentials in encrypted form in the local IndexedDB `credentials` store. For packages that skip the prompt, the loader uses the password included in the package.

### Author workflow

Use [DoL Mod Protection Tools](https://github.com/MaplebirchLeaf/Dol-Mod-Protection-Tools) 1.1.0. Run `bun install --frozen-lockfile` in the tools repository, then `bun start`. In this example, the original ZIP contains a top-level `boot.json` with `name` set to `MyMod`. The terminal menu is in Chinese.

| Task          | Terminal menu           | Files to keep or distribute                                                                                                          |
| ------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| First release | 打包模组 → 首次打包     | Distribute `MyMod.modpack`. Give `MyMod.credential.txt` separately to authorized players.                                            |
| Update        | 打包模组 → 沿用作者密钥 | Select the updated source ZIP and the original `MyMod.keys.json`. Keep the mod identifier, authorization key and password unchanged. |
| Renew         | 签发凭证                | Select the original keys and keep the date on 自动. Send only the new credential.                                                    |

> [!CAUTION]
> `MyMod.keys.json` contains the private key and password. Back it up separately and keep it out of the source ZIP and release package. Choosing 无需凭证 includes the password in the package so anyone with a copy can open it.

### Validity and invalidation

To customize the prompt or validity period, generate a public `auth.json` with the tool. A minimal configuration contains the key identifier and public key.

```json
{
  "key": "main",
  "publicKey": "BASE64_SPKI_PUBLIC_KEY"
}
```

`subject` defaults to `boot.json.name`. Use `name` and `prompt` for the dialog text. The framework reads the public key from the decrypted configuration and checks the signature, `subject` and `key` before loading the original mod.

If you configure `date`, issue credentials with the same `period` (`day` or `month`) and `timezone`. `graceDays` sets the tolerance in days on either side of the current date. A credential with `expiresAt` also expires at that time.

---

[Guide index](README.md) · [中文](../CN/services.md)
