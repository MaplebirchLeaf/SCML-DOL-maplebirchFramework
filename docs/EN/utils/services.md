# Cloud saves and mod access

[Guide index](../README.md) · [中文](../../CN/utils/services.md)

Configure cloud saves separately from encrypted mod access; local saves require neither. For game-data extensions, see [Data extensions](../data/overview.md).

## Quick example

Run in `cloudflare/` after configuring the Worker secret and private R2 binding.

```bash
bunx wrangler deploy
```

## Common configurations and scenarios

### Cloud saves

> [!NOTE]
> Clearing local framework data removes saved connection settings and credentials. Remote saves remain intact. See [local data removal](../core/lifecycle.md).

Cloud saves sync local DoL slots to your own Cloudflare Worker and R2 bucket. Verify upload and restore with a test slot first.

Keep the access token out of public examples.

#### Save codes and storage

```mermaid
flowchart LR
  G["In-game Cloud Save Panel<br/>(DoL IndexedDB slots)"] -->|"HTTPS + Bearer Token<br/>(15s timeout)"| W["Cloudflare Worker<br/>(cloudflare/worker.ts)"]
  W --> R["Private R2 Bucket<br/>slots/&lt;slot&gt;.json & save-code.json"]
```

The **Cloud Save** tab appears in the **Saves** window. The panel uploads local slots to the Worker as JSON records; after checking `Authorization: Bearer <token>`, the Worker stores them in R2:

- Slot saves: `slots/<slot>.json`
- Save code: `save-code.json`

> [!IMPORTANT]
> Uploaded records contain `slot`/`details`/`save`/`exportedAt`/`gameId` and are **plain JSON** — there is no application-level encryption. Use HTTPS, a strong random token, and keep the R2 bucket private; implement end-to-end encryption in the Worker yourself if needed.

#### Deploying the Worker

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

##### Worker endpoints

All endpoints except `/health` require the `Authorization: Bearer <MAPLEBIRCH_TOKEN>` header:

| Endpoint       | Methods            | Description                       |
| :------------- | :----------------- | :-------------------------------- |
| `/health`      | GET                | Health check                      |
| `/saves`       | GET                | List remote slots                 |
| `/saves/:slot` | PUT / GET / DELETE | Upload / download / delete a slot |
| `/save-code`   | GET / PUT          | Read / write the save code        |

#### In-game controls

Open **Saves** → **Cloud Save**. Enter your Worker's HTTPS address and the access token matching `MAPLEBIRCH_TOKEN`.

Select **Connect and Refresh** to list your cloud saves.

- **Upload** — Choose a saved game under **Local slot** and select **Upload** to write to the same slot in the cloud.
- **Restore** — Select **Restore** next to a cloud save. Restoring cloud slot 4 writes to local slot 4, regardless of the selection above. Slot 0 is the autosave.
- **Delete** — Select **Delete** next to a cloud save to delete only the cloud copy. The local save stays intact.

> [!NOTE]
> Empty slots need no confirmation. When overwriting a save, the framework asks once if the two `saveId` values differ or cannot be compared. Matching saves use the game's save confirmation setting. Deleting a cloud save uses the game's delete confirmation setting.

#### Text Import/Export

| Action           | Source and destination                                                                 |
| ---------------- | -------------------------------------------------------------------------------------- |
| Export Slot Data | Copy the selected local save into the text box                                         |
| Get Save Data    | Copy the current game into the text box                                                |
| Upload Data      | Replace the cloud copy with the text in the box. An empty box uploads the current game |
| Download Data    | Fill the text box from the cloud. The current game stays open                          |
| Load Save Data   | Load the text in the box. Unsaved progress will be lost                                |

Uploading and loading follow the game's save and load confirmation settings.

#### Save descriptions and Worker updates

The list shows the save name, description and save time. It uses `saveId` for unnamed saves and the upload time when the save time is unavailable.

**Save summaries are optional.** You can still download and use older cloud saves without a summary.

> [!WARNING]
> **Do not re-upload saves in bulk to add summaries.** Each upload replaces the entire save in the corresponding cloud slot. If you play on multiple devices, an older local save could overwrite newer progress in the cloud. Before uploading, check that the local save is the one you want to keep.

To generate summaries for future uploads, redeploy the supplied `cloudflare/worker.ts`. The Worker writes names, descriptions and saved times into R2 object `customMetadata`.

The `/saves` list reads these summaries without downloading full game states and handles pagination. See the [R2 Workers API](https://developers.cloudflare.com/r2/api/workers/workers-api-reference/).

No new bucket or access token is required.

#### Limitations

> [!WARNING]
> Deleting a remote slot **cannot be undone**. Checking "Remember token on this device" stores the token in browser `localStorage` — avoid enabling it on shared devices.

- By default, the framework persists only the Worker URL and keeps the token in memory. Keep your token safe — anyone who has it can read and write your cloud saves.
- The game accepts HTTPS Worker addresses only. Requests time out after 15 seconds.
- The example Worker accepts JSON request bodies up to 32 MiB and rejects malformed saves or payloads whose slot does not match the URL.

### Encrypted mod access

#### Player access

Add the `.modpack` to ModLoader and check that the framework is enabled and includes `CredentialVault`. If prompted, paste the complete credential supplied by the author.

It looks like `maplebirch-auth.<payload>.<signature>`. Cloud save tokens cannot unlock mods.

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

#### Author configuration

Use [DoL Mod Protection Tools](https://github.com/MaplebirchLeaf/Dol-Mod-Protection-Tools) 1.1.0. Run `bun install --frozen-lockfile` in the tools repository, then `bun start`.

In this example, the original ZIP contains a top-level `boot.json` with `name` set to `MyMod`. The terminal menu is in Chinese.

| Task          | Terminal menu           | Files to keep or distribute                                                                                                          |
| ------------- | ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------ |
| First release | 打包模组 → 首次打包     | Distribute `MyMod.modpack`. Give `MyMod.credential.txt` separately to authorized players.                                            |
| Update        | 打包模组 → 沿用作者密钥 | Select the updated source ZIP and the original `MyMod.keys.json`. Keep the mod identifier, authorization key and password unchanged. |
| Renew         | 签发凭证                | Select the original keys and keep the date on 自动. Send only the new credential.                                                    |

> [!CAUTION]
> `MyMod.keys.json` contains the private key and password. Back it up separately and keep it out of the source ZIP and release package. Choosing 无需凭证 includes the password in the package so anyone with a copy can open it.

#### Expiry and invalid credentials

To customize the prompt or validity period, generate a public `auth.json` with the tool. A minimal configuration contains the key identifier and public key.

```json
{
  "key": "main",
  "publicKey": "BASE64_SPKI_PUBLIC_KEY"
}
```

`subject` defaults to `boot.json.name`. Use `name` and `prompt` for the dialog text.

The framework reads the public key from the decrypted configuration and checks the signature, `subject` and `key` before loading the original mod.

If you configure `date`, issue credentials with the same `period` (`day` or `month`) and `timezone`. `graceDays` sets the tolerance in days on either side of the current date.

A credential with `expiresAt` also expires at that time.

## Configuration and API reference

| Field              | Type                | Required | Default        | Notes / example                              |
| ------------------ | ------------------- | -------- | -------------- | -------------------------------------------- |
| `Worker URL`       | HTTPS URL           | Yes      | —              | Cloud Save panel                             |
| `MAPLEBIRCH_TOKEN` | Worker secret       | Yes      | —              | Bearer authentication for the Worker         |
| `subject`          | string              | No       | boot.json.name | Encrypted mod credential scope               |
| `key`              | string              | Yes      | —              | Authorization key identifier                 |
| `publicKey`        | JsonWebKey / string | Yes      | —              | JWK object or Base64-encoded SPKI public key |

## Troubleshooting

- Can a cloud save token unlock a mod? No; the credentials are separate.
- Older slot has no summary? It still works; do not re-upload just for the summary.
- Debugging a connection? Check `/health`, then verify upload and restore with a test slot.
