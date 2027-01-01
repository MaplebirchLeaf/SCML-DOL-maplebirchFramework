# Audio playback

[Guide index](../README.md) · [中文](../../CN/gameplay/audio.md)

`maplebirch.audio` provides music playlists, independent ambience layers and short effects. All three respect the game's master volume and mute settings.

| Mode          | Entry point                                | ZIP paths                                                                            |
| ------------- | ------------------------------------------ | ------------------------------------------------------------------------------------ |
| Static import | `params.audio`                             | Folder relative to ZIP root; list audio files in `additionFile`                      |
| JS import     | `maplebirch.audio.import(modName, folder)` | Import a relative folder from a loaded mod; still list audio files in `additionFile` |

[Audio assets](#audio-assets) · [Music playback](#music-playback) · [Ambience](#ambience) · [Effects and voices](#effects-and-voices) · [Music events](#music-events)

## Play a track on click

Use your own audio file. The example assumes the `name` in `boot.json` is `myMod`.

1. Include `audio/music/battle_theme.ogg` in the mod and list that path in the top-level `additionFile` array.
2. Add `"audio": ["audio"]` to the existing `params` for `maplebirchAddon`.
3. Place this link in a visible Twee passage. Reload the mod, check the game volume and click **Preview**.

```twee
<<link "Preview">>
  <<run maplebirch.audio.playFromMod('myMod', 'music/battle_theme')>>
<</link>>
```

Run the `await` examples below in the browser console or an `async` callback. See [asynchronous scripts](../core/boot.md#async-scripts).

## Assets and playback

### Audio assets

Supported formats: `.mp3`, `.wav`, `.ogg`, `.m4a`, `.flac`, `.webm`.

```mermaid
flowchart LR
  M["music/ Soundtrack"] --> P["audio.playFromMod()<br/>Playlists, progress and looping"]
  A["ambience/ Background sounds"] --> AL["audio.ambience.play()<br/>Up to 4 layers with crossfades"]
  S["sfx/ Effects and voice/ Voices"] --> EF["audio.effects.play()<br/>Channels and cooldowns"]
```

> [!IMPORTANT]
> List audio files in `additionFile` in `boot.json`. Music in folders listed under `params.audio` loads on demand. Play ambience and effects directly by their ZIP paths.

```json
{
  "modName": "maplebirch",
  "addonName": "maplebirchAddon",
  "modVersion": ">=5.7.0",
  "params": {
    "audio": ["audio"]
  }
}
```

Multiple folders:

```json
{
  "params": {
    "audio": ["audio/bgm", "audio/se"]
  }
}
```

#### Import and removal

Use `audio.import()` to save music from a mod folder in the current browser, or `audio.addFile()` to save a file the player selects. For playback directly from the mod, `params.audio` is enough.

```javascript
await maplebirch.audio.import('myMod', 'audio');
await maplebirch.audio.import('myMod', 'audio/bgm');

await maplebirch.audio.addFile(file, 'customMod');
await maplebirch.audio.delete('myMod', 'music/battle_theme');
await maplebirch.audio.clearAudio('myMod');
```

### Music playback

```javascript
await maplebirch.audio.playFromMod('myMod', 'music/battle_theme');
await maplebirch.audio.playFromMod('myMod'); // Play the first track in the mod playlist

maplebirch.audio.pause();
maplebirch.audio.resume();
maplebirch.audio.stop();
maplebirch.audio.togglePlayPause();

await maplebirch.audio.previous();
await maplebirch.audio.next();
```

Seeking:

```javascript
maplebirch.audio.seek(50); // Percent
maplebirch.audio.seekTo(30); // Seconds
```

#### Playlists

The import folder determines the track name. Importing `audio/music/battle_theme.ogg` from `audio` gives `music/battle_theme`. Importing it from `audio/music` gives `battle_theme`. Keep subfolders and drop the final extension. Layers and channels apply to ambience and effects respectively.

In a click handler, look up a track and play it by index. `playAt` returns a boolean. `playFromMod` returns the mod name on success or `false` on failure.

```javascript
const audio = maplebirch.audio;
const playlist = await audio.getPlaylist('myMod');
const index = playlist.tracks.findIndex(track => track.audioName === 'music/battle_theme');
if (index >= 0) {
  audio.setModVolume('myMod', 0.6);
  playlist.setMode('loop_one');
  await audio.playAt('myMod', index);
}
```

| Setting                                                       | Effect                                                                                                                                                                               |
| ------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| `getPlaylist(modName)` / `playlist(modName)`                  | The first waits for the track list. The second immediately returns the in-memory list. Each entry in `tracks` has `audioName`, `modName`, `title`, `artist`, `format` and `duration` |
| `select(index)`                                               | Select a zero-based entry without starting playback. `currentIndex` starts at `-1`. Read the list’s mode from `playlist.playMode`                                                    |
| `add(track)` / `remove(name)` / `removeAt(index)` / `clear()` | Edit the in-memory list. Use `audio.delete(modName, audioName)` to delete an imported record                                                                                         |
| `setModVolume(modName, value)`                                | Music volume for this mod, 0–1, default 1                                                                                                                                            |
| `AutoNext`                                                    | Defaults to `true`. Set to `false` to stop at the end of the current track                                                                                                           |
| `PlayMode`                                                    | Applies to the active playlist and defaults to `loop_all`. Use `playlist.setMode(mode)` before playback                                                                              |

| Value        | Behavior               |
| ------------ | ---------------------- |
| `sequential` | Play in order          |
| `loop_all`   | Loop the playlist      |
| `loop_one`   | Loop the current track |
| `shuffle`    | Shuffle playback       |

```javascript
maplebirch.audio.PlayMode = 'loop_all';
maplebirch.audio.cyclePlayMode();
```

### Ambience

List the rain file in `additionFile` in `boot.json`. Play it through `maplebirch.audio.ambience` to keep the current music playing.

Changing sounds on a layer crossfades between them.

```javascript
const rain = maplebirch.audio.ambience;
await rain.play('myAudioPack', 'audio/ambience/rain.ogg', 0.4, 1200, 'myMod:rain');
// Lower the rain in the library, then stop it when the player leaves the rain.
rain.setVolume(0.15, 500, 'myMod:rain');
rain.stop(1200, 'myMod:rain');
```

Use those calls at three different points in the story. Start the rain, lower it indoors, then stop it when the player leaves.

`0.4` sets the volume to 40% and `1200` fades over 1.2 seconds. Replaying the same file on the same layer adjusts its volume.

The final argument can name a layer. For example, sea and rain can play together.

Prefix layer names with the mod name to avoid replacing another mod's ambience.

```javascript
await maplebirch.audio.ambience.play(
  'myAudioPack',
  'audio/ambience/sea.ogg',
  0.25,
  1000,
  'myMod:place'
);
await maplebirch.audio.ambience.play(
  'myAudioPack',
  'audio/ambience/rain.ogg',
  0.4,
  1000,
  'myMod:weather'
);
maplebirch.audio.ambience.setVolume(0.2, 100, 'myMod:weather');
maplebirch.audio.ambience.stop(500, 'myMod:weather');
```

> [!TIP]
> Without a layer name, `play()` and `setVolume()` target `default`, while `stop()` without arguments stops **all** layers. Always pass your mod-prefixed layer name when leaving a scene so other mods' ambience stays intact. Up to 4 layers and 4 crossfading tails are retained at once.

### Effects and voices

`maplebirch.audio.effects` reads audio directly from a mod ZIP without interrupting music or ambience. Use `channel` to separate actions, clothing, and character voices.

A new effect replaces the previous effect on the same mod's channel. Channels with the same name in different mods remain independent.

```javascript
await maplebirch.audio.effects.play('myAudioPack', 'audio/sfx/bell.ogg', {
  volume: 0.5,
  channel: 'action',
  cooldownMs: 300
});
maplebirch.audio.effects.stop('myAudioPack', 'voice');
maplebirch.audio.effects.stop('myAudioPack');
```

Effects start on the `default` channel at volume `1` with a 150 ms cooldown. The bell above uses a 300 ms cooldown so a quick double click rings it once.

> [!WARNING]
> On a passage change or load, use `maplebirch.audio.effects.stop('myAudioPack')` to stop your mod’s sounds. Omitting the mod name stops other mods’ effects too.

When importing an audio folder, files whose audio names start with `ambience/`, `sfx/`, or `voice/` stay out of the music playlist. Place ambience loops, short effects, and voices in these folders, and music in `music/`.

## Configuration and API reference

### Playback state and progress

```javascript
const track = maplebirch.audio.CurrentTrack;
const state = maplebirch.audio.State;
const progress = maplebirch.audio.progress;
const snapshot = maplebirch.audio.snapshot;

maplebirch.audio.formatTime(progress.currentTime);
```

Common properties:

| Property         | Description                                          |
| :--------------- | :--------------------------------------------------- |
| `Volume`         | Volume from `0` to `1`                               |
| `Mute`           | Whether playback is muted                            |
| `PlayMode`       | Current play mode                                    |
| `State`          | `idle`, `loading`, `playing`, `paused`, or `stopped` |
| `CurrentTrack`   | Current track                                        |
| `ActivePlaylist` | Current playlist                                     |
| `currentTime`    | Current playback position in seconds                 |
| `duration`       | Current track duration in seconds                    |
| `progress`       | `{ currentTime, duration, percent }`                 |
| `snapshot`       | Current player state snapshot                        |

#### Progress bars

```html
<input id="music-progress" type="range" min="0" max="100" step="0.1" />
<span id="music-time"></span>
```

```javascript
maplebirch.audio.bindProgress('music-progress', 'music-time', 250);
maplebirch.once(':passageinit', () =>
  maplebirch.audio.unbindProgress('music-progress', 'music-time')
);
```

Bind after inserting the controls. The third argument is the refresh interval in milliseconds, default 250. The example unbinds when the next passage begins.

### Music events

`:audio` delivers `{ type, data }`. For a single reading, `audio.snapshot` contains `state`, `track`, `playlist`, `index`, `length`, `mode`, `volume`, `muted` and `progress`.

| `type`                                              | Ordered `data` values                           |
| --------------------------------------------------- | ----------------------------------------------- |
| `loading`, `play`, `pause`, `resume`, `end`, `stop` | Track                                           |
| `error`                                             | Error, track                                    |
| `timeupdate`, `seek`                                | Current seconds, total seconds, percent (0–100) |
| `modechange`, `volumechange`, `mutechange`          | New value for that setting                      |
| `modvolumechange`                                   | Mod name, volume                                |

```javascript
maplebirch.on(
  ':audio',
  ({ type, data }) => {
    if (type === 'play' && data[0].modName === 'myMod') console.log(data[0].title);
  },
  'myMod:music'
);
```

> [!NOTE]
> `clearCache()` stops the current track and clears the music playback cache. Imported records remain available. For ordinary track changes, simply play the next track.

## Troubleshooting

### Playback troubleshooting

| Symptom                             | Try this                                                                                               |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------ |
| No sound on startup                 | Click an in-game link, then play again. Check mute, master volume and the channel volume.              |
| Rain drowns out the music           | Turn down only `myMod:rain` and leave the master volume alone.                                         |
| Two rain tracks play indoors        | Use the same layer name on entry and exit. Different layers can play the same file simultaneously.     |
| Turning a page cuts off dialogue    | Assign `page` and `voice` to separate channels.                                                        |
| A song is missing from the playlist | Check `additionFile` and `params.audio`, put songs under `music/` and check the path’s capitalisation. |

When `effects.play()` returns `false`, the effect was skipped. If the path and volume are correct, check the cooldown and how many sounds are playing.

Requests older than 1.5 seconds do not play later. If loading or decoding fails, open the audio file separately to check that the browser can play it.
