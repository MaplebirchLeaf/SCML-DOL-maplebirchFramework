# Audio

[Guide index](README.md) · [中文](../CN/audio.md)

Enter the school library. The rain gets quieter while the music continues. Put rain on the ambient channel and play a page turn as a short effect. Enter and leave twice to check for overlapping loops.

> [!TIP]
> Try one short clip first. Verify the mod name, path casing and playback result before adding fades or looping.

[Independent Ambience Layers](#independent-ambience-layers) · [Short Effects and Voices](#short-effects-and-voices) · [Importing From boot.json](#importing-from-bootjson) · [Playback](#playback) · [Importing And Removing](#importing-and-removing) · [Playlists](#playlists) · [State And Progress](#state-and-progress) · [Troubleshooting playback](#troubleshooting-playback)

Put music on a playlist, fade rain in or out as the player changes location, and play a page turn on click. The game’s master volume and mute settings affect all three.

Supported formats: **`.mp3`**, **`.wav`**, **`.ogg`**, **`.m4a`**, **`.flac`**, **`.webm`**.

```mermaid
flowchart LR
  M["music/ Soundtrack"] --> P["audio.playFromMod()<br/>Playlists, progress and looping"]
  A["ambience/ Background sounds"] --> AL["audio.ambience.play()<br/>Up to 4 layers with crossfades"]
  S["sfx/ Effects and voice/ Voices"] --> EF["audio.effects.play()<br/>Channels and cooldowns"]
```

## Independent Ambience Layers

List the rain file in `additionFile` in `boot.json`. Play it through `maplebirch.audio.ambience` to keep the current music playing. Changing sounds on a layer crossfades between them.

```javascript
const rain = maplebirch.audio.ambience;
await rain.play('myAudioPack', 'audio/ambience/rain.ogg', 0.4, 1200, 'myMod:rain');
// Lower the rain in the library, then stop it when the player leaves the rain.
rain.setVolume(0.15, 500, 'myMod:rain');
rain.stop(1200, 'myMod:rain');
```

Use those calls at three different points in the story. Start the rain, lower it indoors, then stop it when the player leaves. `0.4` sets the volume to 40% and `1200` fades over 1.2 seconds. Replaying the same file on the same layer adjusts its volume.

The final argument can name a layer. For example, sea and rain can play together. Prefix layer names with the mod name to avoid replacing another mod's ambience.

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

## Short Effects and Voices

`maplebirch.audio.effects` reads audio directly from a mod ZIP without interrupting music or ambience. Use `channel` to separate actions, clothing, and character voices. A new effect replaces the previous effect on the same mod's channel. Channels with the same name in different mods remain independent.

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

## Importing From boot.json

> [!IMPORTANT]
> Audio files must be listed in **`additionFile`** so ModLoader can provide them, then declare the folders to import in `maplebirchAddon` params.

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

## Playback

```javascript
await maplebirch.audio.playFromMod('myMod', 'battle_theme');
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

## Importing And Removing

```javascript
await maplebirch.audio.import('myMod', 'audio');
await maplebirch.audio.import('myMod', 'audio/bgm');

await maplebirch.audio.addFile(file, 'customMod');
await maplebirch.audio.delete('myMod', 'battle_theme');
await maplebirch.audio.clearAudio('myMod');
```

## Playlists

```javascript
const playlist = await maplebirch.audio.getPlaylist('myMod');
const cached = maplebirch.audio.playlist('myMod');

playlist.clear();
playlist.remove('battle_theme');
playlist.setMode('shuffle');
```

Play modes:

| Value        | Meaning                |
| :----------- | :--------------------- |
| `sequential` | Play in order          |
| `loop_all`   | Loop the playlist      |
| `loop_one`   | Loop the current track |
| `shuffle`    | Shuffle playback       |

```javascript
maplebirch.audio.PlayMode = 'loop_all';
maplebirch.audio.cyclePlayMode();
```

## State And Progress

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

### Binding A Progress Bar

```html
<input id="music-progress" type="range" min="0" max="100" step="0.1" />
<span id="music-time"></span>
```

```javascript
maplebirch.audio.bindProgress('music-progress', 'music-time');
maplebirch.audio.unbindProgress('music-progress', 'music-time');
```

## Troubleshooting playback

| Symptom                             | Try this                                                                                               |
| ----------------------------------- | ------------------------------------------------------------------------------------------------------ |
| No sound on startup                 | Click an in-game link, then play again. Check mute, master volume and the channel volume.              |
| Rain drowns out the music           | Turn down only `myMod:rain` and leave the master volume alone.                                         |
| Two rain tracks play indoors        | Use the same layer name on entry and exit. Different layers can play the same file simultaneously.     |
| Turning a page cuts off dialogue    | Assign `page` and `voice` to separate channels.                                                        |
| A song is missing from the playlist | Check `additionFile` and `params.audio`, put songs under `music/` and check the path’s capitalisation. |

When `effects.play()` returns `false`, the effect was skipped. If the path and volume are correct, check the cooldown and how many sounds are playing. Requests older than 1.5 seconds do not play later. If loading or decoding fails, open the audio file separately to check that the browser can play it.

---

[Guide index](README.md) · [中文](../CN/audio.md)
