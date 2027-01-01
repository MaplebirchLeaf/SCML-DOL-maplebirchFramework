# 音频播放

[指南目录](../README.md) · [English](../../EN/gameplay/audio.md)

`maplebirch.audio` 提供音乐播放列表、独立环境音和短音效。三者都受游戏主音量和静音设置影响。

| 方式     | 写法                                       | ZIP 路径                                                |
| -------- | ------------------------------------------ | ------------------------------------------------------- |
| 静态导入 | `params.audio`                             | 目录相对 ZIP 根；音频文件加入 `additionFile`            |
| JS 导入  | `maplebirch.audio.import(modName, folder)` | 从已加载模组导入相对目录；音频文件仍加入 `additionFile` |

[音频资源](#音频资源) · [音乐播放](#音乐播放) · [环境音](#环境音) · [音效与语音](#音效与语音) · [音乐事件](#音乐事件)

## 点击链接试播

使用自己的音频文件。以下示例假设 `boot.json` 的 `name` 是 `myMod`。

1. 把 `audio/music/battle_theme.ogg` 放进模组，在顶层 `additionFile` 里写入这条路径。
2. 在 `maplebirchAddon` 的 `params` 中加入 `"audio": ["audio"]`。保留已有的其他字段。
3. 在可见的 Twee 段落里放入下面的链接。重新加载模组，检查游戏音量并点击「试听」。

```twee
<<link "试听">>
  <<run maplebirch.audio.playFromMod('myMod', 'music/battle_theme')>>
<</link>>
```

下文含 `await` 的代码在浏览器控制台或 `async` 回调中运行。可参阅[异步脚本](../core/boot.md#异步脚本)。

## 资源与播放

### 音频资源

支持格式：`.mp3`、`.wav`、`.ogg`、`.m4a`、`.flac`、`.webm`。

```mermaid
flowchart LR
  M["music/ 背景音乐"] --> P["audio.playFromMod()<br/>播放列表、进度与循环"]
  A["ambience/ 环境音"] --> AL["audio.ambience.play()<br/>最多 4 层，可交叉淡化"]
  S["sfx/ 音效与 voice/ 语音"] --> EF["audio.effects.play()<br/>按频道播放，可设置冷却"]
```

> [!IMPORTANT]
> 音频文件都要列入 `boot.json` 的 `additionFile`。音乐目录写入 `params.audio` 后，点击播放时才会读取曲目。环境音和音效直接用 ZIP 内路径播放。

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

多个目录：

```json
{
  "params": {
    "audio": ["audio/bgm", "audio/se"]
  }
}
```

#### 导入与移除

要把音乐保存在当前浏览器里，用 `audio.import()` 导入模组目录，或用 `audio.addFile()` 保存玩家选择的文件。只想播放随模组分发的音乐，配置 `params.audio` 即可。

```javascript
await maplebirch.audio.import('myMod', 'audio');
await maplebirch.audio.import('myMod', 'audio/bgm');

await maplebirch.audio.addFile(file, 'customMod');
await maplebirch.audio.delete('myMod', 'music/battle_theme');
await maplebirch.audio.clearAudio('myMod');
```

### 音乐播放

```javascript
await maplebirch.audio.playFromMod('myMod', 'music/battle_theme');
await maplebirch.audio.playFromMod('myMod'); // 播放该模组播放列表第一首

maplebirch.audio.pause();
maplebirch.audio.resume();
maplebirch.audio.stop();
maplebirch.audio.togglePlayPause();

await maplebirch.audio.previous();
await maplebirch.audio.next();
```

跳转：

```javascript
maplebirch.audio.seek(50); // 按百分比跳转
maplebirch.audio.seekTo(30); // 跳到第 30 秒
```

#### 播放列表

导入目录决定曲目名。`audio/music/battle_theme.ogg` 从 `audio` 导入时叫 `music/battle_theme`，从 `audio/music` 导入时叫 `battle_theme`。保留子目录，去掉最后一个扩展名。层名与频道名只用于环境音和音效。

在点击事件里读取曲目，按索引播放。`playAt` 返回是否开始播放。`playFromMod` 成功返回模组名，失败返回 `false`。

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

| 设置                                                          | 效果                                                                                                                          |
| ------------------------------------------------------------- | ----------------------------------------------------------------------------------------------------------------------------- |
| `getPlaylist(modName)` / `playlist(modName)`                  | 前者等待曲目目录就绪，后者立即返回内存列表。`tracks` 每项有 `audioName`、`modName`、`title`、`artist`、`format` 和 `duration` |
| `select(index)`                                               | 从 0 开始，只选中曲目。`currentIndex` 未选中时为 `-1`。用 `playlist.playMode` 查询列表的播放模式                              |
| `add(track)` / `remove(name)` / `removeAt(index)` / `clear()` | 修改内存列表。删除已导入的文件记录用 `audio.delete(modName, audioName)`                                                       |
| `setModVolume(modName, value)`                                | 当前模组的音乐音量，范围 0～1，默认 1                                                                                         |
| `AutoNext`                                                    | 默认为 `true`。设为 `false` 后曲终停止，不自动进入下一首                                                                      |
| `PlayMode`                                                    | 作用于当前活动列表，默认 `loop_all`。播放前可用 `playlist.setMode(mode)`                                                      |

播放模式列表如下。

| 值           | 说明     |
| :----------- | :------- |
| `sequential` | 顺序播放 |
| `loop_all`   | 列表循环 |
| `loop_one`   | 单曲循环 |
| `shuffle`    | 随机播放 |

```javascript
maplebirch.audio.PlayMode = 'loop_all';
maplebirch.audio.cyclePlayMode();
```

### 环境音

把雨声文件加入 `boot.json` 的 `additionFile`。用 `maplebirch.audio.ambience` 播放时，原来的音乐会继续。

换一段环境音时，新旧声音会交叉淡化。

```javascript
const rain = maplebirch.audio.ambience;
await rain.play('myAudioPack', 'audio/ambience/rain.ogg', 0.4, 1200, 'myMod:rain');
// 进图书馆后压低雨声，离开雨区时再停掉。
rain.setVolume(0.15, 500, 'myMod:rain');
rain.stop(1200, 'myMod:rain');
```

把这三次调用分别放到开始下雨、进入室内、离开雨区的剧情里。`0.4` 表示 40% 音量，`1200` 表示淡入或淡出用时 1.2 秒。

同一层重复播放同一文件只会调整音量。

最后一个参数可指定层名。例如海浪和雨声可以同时播放，层名建议加上模组前缀，避免覆盖其他模组。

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
> 不传层名的 `play()` 和 `setVolume()` 操作 `default` 层；`stop()` 不传层名会停止**全部**层。模组退出场景时务必指定自己的层名（如 `'myMod:weather'`），避免误停其他模组的环境音。最多同时保留 4 层和 4 个交叉淡出的尾音。

### 音效与语音

`maplebirch.audio.effects` 直接读取 ZIP 音频，不打断音乐或环境音。每个模组可按 `channel` 区分动作、衣物和人物声音，同一模组的相同频道会替换旧音效。

不同模组的相同频道互不覆盖。

```javascript
await maplebirch.audio.effects.play('myAudioPack', 'audio/sfx/bell.ogg', {
  volume: 0.5,
  channel: 'action',
  cooldownMs: 300
});
maplebirch.audio.effects.stop('myAudioPack', 'voice');
maplebirch.audio.effects.stop('myAudioPack');
```

音效默认在 `default` 频道以音量 `1` 播放，冷却时间为 150 毫秒。上例把铃声的冷却设为 300 毫秒，玩家快速连点时只响一次。

> [!WARNING]
> 切页或读档时用 `maplebirch.audio.effects.stop('myAudioPack')` 停止自己模组的音效。省略模组名会连其他模组的音效一起停掉。

导入音频目录时，名称以 `ambience/`、`sfx/`、`voice/` 开头的文件不会加入音乐播放列表。将循环环境音、短音效与人物声音分别放在这些目录中，音乐可放在 `music/`。

## 配置与 API 速查

### 播放状态与进度

```javascript
const track = maplebirch.audio.CurrentTrack;
const state = maplebirch.audio.State;
const progress = maplebirch.audio.progress;
const snapshot = maplebirch.audio.snapshot;

maplebirch.audio.formatTime(progress.currentTime);
```

常用属性：

| 属性             | 说明                                              |
| :--------------- | :------------------------------------------------ |
| `Volume`         | 音量，范围 `0` 到 `1`                             |
| `Mute`           | 是否静音                                          |
| `PlayMode`       | 当前播放模式                                      |
| `State`          | `idle`、`loading`、`playing`、`paused`、`stopped` |
| `CurrentTrack`   | 当前音轨                                          |
| `ActivePlaylist` | 当前播放列表                                      |
| `currentTime`    | 当前播放时间，单位秒                              |
| `duration`       | 当前音轨长度，单位秒                              |
| `progress`       | `{ currentTime, duration, percent }`              |
| `snapshot`       | 播放器当前状态快照                                |

#### 绑定进度条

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

在进度条插入页面后执行绑定，第三个参数是刷新间隔，默认 250 毫秒。上例在下一段落开始时解除绑定。

### 音乐事件

`:audio` 回调收到 `{ type, data }`。读一次状态可用 `audio.snapshot`，其中有 `state`、`track`、`playlist`、`index`、`length`、`mode`、`volume`、`muted` 和 `progress`。

| `type`                                              | `data` 按顺序排列                  |
| --------------------------------------------------- | ---------------------------------- |
| `loading`、`play`、`pause`、`resume`、`end`、`stop` | 曲目                               |
| `error`                                             | 错误、曲目                         |
| `timeupdate`、`seek`                                | 当前秒数、总秒数、百分比（0～100） |
| `modechange`、`volumechange`、`mutechange`          | 对应的新值                         |
| `modvolumechange`                                   | 模组名、音量                       |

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
> `clearCache()` 会停止当前音乐并释放音乐播放缓存，保留已导入记录。普通切歌直接播放下一首即可。

## 常见问题与排错

### 播放问题排查

| 听到的现象             | 先试这一步                                                                   |
| ---------------------- | ---------------------------------------------------------------------------- |
| 第一次打开游戏没有声音 | 点击游戏内的链接后再播放一次，检查静音、游戏主音量和当前频道音量。           |
| 雨声盖过了音乐         | 只调低 `myMod:rain` 这一层的音量，保留主音量。                               |
| 进屋后仍有两段雨声     | 检查进出场景时是否用了同一个层名。不同层可以同时播放同一文件。               |
| 翻书声打断了对白       | 给翻书声和对白分别指定 `page`、`voice` 频道。                                |
| 播放列表里没有歌曲     | 核对 `additionFile` 和 `params.audio`，把歌曲放进 `music/`，检查路径大小写。 |

`effects.play()` 返回 `false` 表示这次音效已跳过。若文件存在且音量正常，检查冷却时间和同时播放的数量。

超过 1.5 秒的请求不会补播。若加载或解码报错，先单独打开同一个文件确认浏览器能播放。
