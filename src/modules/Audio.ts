import type { MaplebirchCore } from '../core';
import type { ScopedLog } from '../infra/Diagnostics';
import { Howler, type Howl, type HowlOptions } from 'howler';
import TrackCache from './Audio/TrackCache';
import Playlist, { PlayMode, type PlayModeType } from './Audio/Playlist';
import Track, { type AudioFormat } from './Audio/Track';
import Ambience from './Audio/Ambience';
import Effects from './Audio/Effects';
import Sound from './Audio/Sound';

const PlayState = {
  IDLE: 'idle',
  LOADING: 'loading',
  PLAYING: 'playing',
  PAUSED: 'paused',
  STOPPED: 'stopped'
} as const;

type PlayStateType = (typeof PlayState)[keyof typeof PlayState];
type AudioConfig = string[];

const NON_MUSIC = /^(?:ambience|sfx|voice)\//i;
const PROGRESS_INTERVAL = 250;
const modes = Object.values(PlayMode);

export interface AudioEventData {
  type: string;
  data?: unknown[];
  [key: string]: unknown;
}

type AudioEventHandler = (eventData: AudioEventData) => void;

interface AudioRecord {
  modName: string;
  audioName: string;
  value: { arrayBuffer: ArrayBuffer; format: AudioFormat };
}

interface ProgressBinding {
  update?(progress: AudioProgress): void;
  dispose(): void;
}

interface AudioProgress {
  currentTime: number;
  duration: number;
  percent: number;
}

interface AudioSnapshot {
  state: PlayStateType;
  track: Track | null;
  playlist: string;
  index: number;
  length: number;
  mode: PlayModeType;
  volume: number;
  muted: boolean;
  progress: AudioProgress;
}

class Audio {
  public readonly log!: ScopedLog;
  public readonly ambience: Ambience;
  public readonly effects: Effects;

  private readonly STORE = 'audio';

  private readonly playlists = new Map<string, Playlist>();
  private catalog?: Promise<void>;
  private readonly eventListeners = new Map<string, Set<AudioEventHandler>>();
  private readonly cache = new TrackCache();
  private readonly modVolumes = new Map<string, number>();

  private activePlaylist: Playlist | null = null;
  private currentTrack: Track | null = null;
  private loadingTrack: Track | null = null;
  private currentHowl: Howl | null = null;
  private currentSoundId: number | null = null;
  private state: PlayStateType = PlayState.IDLE;
  private volume = 1;
  private muted = false;
  private autoNext = true;

  private pendingSelection: symbol | null = null;
  private playRequestId = 0;
  private progressTimer: ReturnType<typeof setInterval> | null = null;
  private readonly progressBindings = new Map<string, ProgressBinding>();

  public constructor(readonly core: MaplebirchCore) {
    this.ambience = Object.seal(new Ambience(core.host.modLoader));
    this.effects = Object.seal(new Effects(core.host.modLoader, () => !this.muted && this.volume > 0));
    Howler.mute(this.muted);
    Howler.volume(this.volume);
    this.core.once(':indexedDB', () => {
      this.core.idb(this.STORE, { keyPath: ['modName', 'audioName'] }, [{ name: 'track', keyPath: ['modName', 'audioName', 'value.format'] }]);
    });
    this.core.services.addonPlugin.hook<AudioConfig>('audio', async ({ modName, config }) => {
      for (const folder of config) await this.importFolder(modName, folder, false);
    });
  }

  protected on(event: string, handler: AudioEventHandler): void {
    if (!this.eventListeners.size) this.core.on(':audio', this.dispatch, 'audio manager');
    if (!this.eventListeners.has(event)) this.eventListeners.set(event, new Set());
    this.eventListeners.get(event)!.add(handler);
  }

  protected off(event: string, handler: AudioEventHandler): boolean {
    return this.eventListeners.get(event)?.delete(handler) || false;
  }

  protected once(event: string, handler: AudioEventHandler): void {
    const wrapper: AudioEventHandler = eventData => {
      this.off(event, wrapper);
      handler(eventData);
    };
    this.on(event, wrapper);
  }

  protected create(options: HowlOptions): Howl {
    if (!Howler.usingWebAudio) throw new Error('WebAudio is not available');
    return new Sound(options);
  }

  public async play(track: Track): Promise<boolean> {
    this.pendingSelection = null;
    const requestId = ++this.playRequestId;
    this.stopCurrent();
    this.state = PlayState.LOADING;
    this.loadingTrack = track;
    this.emit('loading', track);
    if (requestId !== this.playRequestId) return false;
    try {
      const entry = await this.cache.load(track, signal => this.decode(track, signal));
      if (requestId !== this.playRequestId) return false;
      const { howl, format } = entry;
      track.format = format;
      track.duration = howl.duration();
      this.currentTrack = track;
      this.loadingTrack = null;
      this.currentHowl = howl;
      howl.volume(this.trackVolume);
      this.syncLoop();
      this.currentSoundId = howl.play();
      this.state = PlayState.PLAYING;
      this.startProgressTimer();
      this.emit('play', track);
      return true;
    } catch (error) {
      if (requestId === this.playRequestId) this.handlePlaybackError(track, error);
      return false;
    }
  }

  public pause(): boolean {
    if (!this.currentHowl || !this.currentTrack || this.state !== PlayState.PLAYING) return false;
    this.pendingSelection = null;
    if (this.currentStarted) this.currentHowl.pause();
    else {
      this.currentHowl = null;
      this.currentSoundId = null;
      this.cache.remove(this.currentTrack);
    }
    this.state = PlayState.PAUSED;
    if (!this.progressBindings.size) this.stopProgressTimer();
    this.emit('pause', this.currentTrack);
    return true;
  }

  public resume(): boolean {
    if (!this.currentTrack || this.state !== PlayState.PAUSED) return false;
    if (!this.currentHowl || this.currentSoundId === null) {
      void this.play(this.currentTrack);
      return true;
    }
    this.pendingSelection = null;
    try {
      this.syncLoop();
      // Howler signals end without returning an ID when resuming at the endpoint.
      this.currentHowl.play(this.currentSoundId);
    } catch (error) {
      this.handlePlaybackError(this.currentTrack, error);
      return false;
    }
    this.state = PlayState.PLAYING;
    this.startProgressTimer();
    this.emit('resume', this.currentTrack);
    return true;
  }

  public stop(): boolean {
    const selecting = this.pendingSelection !== null;
    this.pendingSelection = null;
    return this.finishPlayback() || selecting;
  }

  public togglePlayPause(): void {
    if (this.state === PlayState.PLAYING) {
      this.pause();
      return;
    }
    if (this.state === PlayState.PAUSED) this.resume();
  }

  public async next(): Promise<boolean> {
    const track = this.activePlaylist?.next();
    return track ? await this.play(track) : false;
  }

  public async previous(): Promise<boolean> {
    const track = this.activePlaylist?.previous();
    return track ? await this.play(track) : false;
  }

  public playAt(modName: string, index: number): Promise<boolean> {
    return this.playSelection(modName, index);
  }

  public async playFromMod(modName: string, audioName?: string): Promise<boolean | string> {
    return (await this.playSelection(modName, audioName || 0)) ? modName : false;
  }

  private async playSelection(modName: string, selection: number | string): Promise<boolean> {
    const request = Symbol();
    this.pendingSelection = request;
    const playlist = await this.getPlaylist(modName);
    if (request !== this.pendingSelection) return false;
    this.pendingSelection = null;
    if (this.playlists.get(modName) !== playlist) return false;
    const index = typeof selection === 'number' ? selection : playlist.tracks.findIndex(track => track.audioName === selection);
    const track = playlist.select(index);
    if (!track) {
      if (typeof selection === 'string') this.log(`播放失败，模组 ${modName} 中没有音频: ${selection}`, 'WARN');
      return false;
    }
    this.activePlaylist = playlist;
    return this.play(track);
  }

  public seek(percent: number): boolean {
    return this.seekTo((Math.clamp(percent, 0, 100) / 100) * this.duration);
  }

  public seekTo(seconds: number): boolean {
    const duration = this.duration;
    if (!this.currentHowl || this.currentSoundId === null || !Number.isFinite(seconds) || duration <= 0) return false;
    const targetTime = seconds >= duration && this.currentHowl.loop() ? 0 : Math.clamp(seconds, 0, duration);
    this.currentHowl.seek(targetTime, this.currentSoundId);
    this.emit('seek', targetTime, duration, this.progress.percent);
    return true;
  }

  public async getPlaylist(modName: string): Promise<Playlist> {
    await this.preInit();
    return this.playlist(modName);
  }

  public import(modName: string, folder = 'audio'): Promise<boolean> {
    return this.importFolder(modName, folder, true);
  }

  private async importFolder(modName: string, folder: string, persist: boolean): Promise<boolean> {
    const dir = folder
      .trim()
      .replace(/\\/g, '/')
      .replace(/^\/+|\/+$/g, '');
    const mod = this.core.host.modLoader.modLoader?.getModZip(modName);
    if (!dir || !mod?.modInfo?.bootJson.additionFile) return false;
    const playlist = await this.getPlaylist(modName);
    const tracks: Track[] = [];
    const prefix = dir + '/';
    for (const path of mod.modInfo.bootJson.additionFile) {
      if (!path.startsWith(prefix)) continue;
      const name = path.slice(prefix.length);
      // 环境音和音效按路径直接播放，不进入音乐库。
      if (NON_MUSIC.test(name)) continue;
      const track = Track.fromFile(name, modName);
      if (!track) continue;
      const file = mod.zip.file(path);
      if (!file) continue;
      if (persist) {
        try {
          const bytes = await file.async('uint8array');
          if (this.playlists.get(modName) !== playlist) return false;
          const buffer = bytes.buffer instanceof ArrayBuffer && !bytes.byteOffset && bytes.byteLength === bytes.buffer.byteLength ? bytes.buffer : Uint8Array.from(bytes).buffer;
          if (!(await this.save(track, buffer))) continue;
        } catch (error) {
          this.log(`加载失败: ${modName}/${path}`, 'WARN', error);
          continue;
        }
      } else {
        track.path = path;
        this.invalidate(modName, track.audioName);
      }
      tracks.push(track);
    }
    if (!tracks.length || this.playlists.get(modName) !== playlist) return false;
    playlist.add(tracks, true);
    return true;
  }

  public async addFile(file: File, modName = 'custom'): Promise<boolean | string> {
    const track = file && Track.fromFile(file.name, modName);
    if (!track) return false;
    const playlist = await this.getPlaylist(modName);
    const buffer = await file.arrayBuffer();
    if (this.playlists.get(modName) !== playlist || !(await this.save(track, buffer))) return false;
    playlist.add(track);
    return modName;
  }

  public async delete(modName: string, audioName: string): Promise<boolean> {
    try {
      await this.core.with(this.STORE, 'readwrite', tx => tx.objectStore(this.STORE).delete([modName, audioName]));
      this.playlists.get(modName)?.remove(audioName);
      this.invalidate(modName, audioName);
      return true;
    } catch (error) {
      this.log(`删除音频失败: ${modName}/${audioName}`, 'ERROR', error);
      return false;
    }
  }

  public async clearAudio(modName: string): Promise<boolean | string> {
    try {
      const range = IDBKeyRange.bound([modName], [modName, []]);
      await this.core.with(this.STORE, 'readwrite', tx => tx.objectStore(this.STORE).delete(range));
      this.playlists.get(modName)?.clear();
      this.playlists.delete(modName);
      if (this.activePlaylist?.name === modName) this.activePlaylist = null;
      this.invalidate(modName);
      return modName;
    } catch (error) {
      this.log(`清空模组音频失败: ${modName}`, 'ERROR', error);
      return false;
    }
  }

  private invalidate(modName: string, audioName?: string): void {
    const track = this.currentTrack ?? this.loadingTrack;
    const release = () => this.cache.remove({ modName, audioName });
    if (track?.modName === modName && (audioName === undefined || track.audioName === audioName)) this.finishPlayback(release);
    else release();
  }

  public clearCache(): void {
    this.pendingSelection = null;
    this.finishPlayback(() => this.cache.clear());
  }

  private finishPlayback(release?: () => void): boolean {
    this.playRequestId++;
    this.cache.cancel();
    const track = this.stopCurrent();
    this.clearProgressBindings();
    release?.();
    if (track) this.emit('stop', track);
    return !!track;
  }

  public destroy(): void {
    this.ambience.stop(0);
    this.effects.destroy();
    this.clearCache();
    this.core.off(':audio', this.dispatch);
    this.eventListeners.clear();
    this.catalog = undefined;
    this.playlists.clear();
    this.activePlaylist = null;
  }

  public playlist(modName: string): Playlist {
    let playlist = this.playlists.get(modName);
    if (!playlist) {
      playlist = new Playlist(modName);
      this.playlists.set(modName, playlist);
    }
    return playlist;
  }

  public get Mute(): boolean {
    return this.muted;
  }

  public set Mute(value: boolean) {
    if (this.muted === value) return;
    this.muted = value;
    if (value) this.effects.stop();
    Howler.mute(value);
    this.emit('mutechange', value);
  }

  public get Volume(): number {
    return this.volume;
  }

  public set Volume(value: number) {
    const volume = Number.isFinite(value) ? Math.clamp(value, 0, 1) : 0;
    if (this.volume === volume) return;
    this.volume = volume;
    if (!volume) this.effects.stop();
    Howler.volume(volume);
    this.emit('volumechange', volume);
  }

  public setModVolume(modName: string, value: number): void {
    const volume = Number.isFinite(value) ? Math.clamp(value, 0, 1) : 0;
    if ((this.modVolumes.get(modName) ?? 1) === volume) return;
    if (volume === 1) this.modVolumes.delete(modName);
    else this.modVolumes.set(modName, volume);
    if (this.currentTrack?.modName === modName) this.currentHowl?.volume(this.trackVolume);
    this.emit('modvolumechange', modName, volume);
  }

  public get PlayMode(): PlayModeType {
    return this.activePlaylist?.playMode || PlayMode.LOOP_ALL;
  }

  public set PlayMode(mode: PlayModeType) {
    if (!this.activePlaylist) return;
    this.activePlaylist.setMode(mode);
    this.syncLoop();
    this.emit('modechange', mode);
  }

  public cyclePlayMode(): PlayModeType {
    const nextMode = modes[(modes.indexOf(this.PlayMode) + 1) % modes.length];
    this.PlayMode = nextMode;
    return nextMode;
  }

  public get AutoNext(): boolean {
    return this.autoNext;
  }

  public set AutoNext(value: boolean) {
    this.autoNext = value;
    this.syncLoop();
  }

  public get State(): PlayStateType {
    return this.state;
  }

  public get CurrentTrack(): Track | null {
    return this.currentTrack;
  }

  public get ActivePlaylist(): Playlist | null {
    return this.activePlaylist;
  }

  public get currentTime(): number {
    if (!this.currentHowl) return 0;
    const value = this.currentHowl.seek();
    return typeof value === 'number' ? value : 0;
  }

  public get duration(): number {
    if (!this.currentHowl) return 0;
    const value = this.currentHowl.duration();
    return typeof value === 'number' ? value : 0;
  }

  public get progress(): AudioProgress {
    const currentTime = this.currentTime;
    const duration = this.duration;
    return {
      currentTime,
      duration,
      percent: duration > 0 ? Math.clamp((currentTime / duration) * 100, 0, 100) : 0
    };
  }

  public get snapshot(): AudioSnapshot {
    return {
      state: this.state,
      track: this.currentTrack,
      playlist: this.activePlaylist?.name || '',
      index: this.activePlaylist?.currentIndex ?? -1,
      length: this.activePlaylist?.length ?? 0,
      mode: this.PlayMode,
      volume: this.volume,
      muted: this.muted,
      progress: this.progress
    };
  }

  public formatTime(seconds: number): string {
    const safe = Number.isFinite(seconds) ? Math.max(0, seconds) : 0;
    const mins = Math.floor(safe / 60);
    const secs = Math.floor(safe % 60);
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  }

  public bindProgress(sliderId: string, timeId: string, interval = PROGRESS_INTERVAL): void {
    const key = JSON.stringify([sliderId, timeId]);
    this.unbindProgress(sliderId, timeId);
    const unbind = () => this.unbindProgress(sliderId, timeId);
    const pending = setTimeout(() => {
      const slider = document.getElementById(sliderId) as HTMLInputElement | null;
      const time = document.getElementById(timeId);
      if (!slider || !time || !this.currentTrack || this.state === PlayState.STOPPED) return unbind();
      const update = ({ currentTime, duration, percent }: AudioProgress) => {
        if (!slider.isConnected || !time.isConnected) return unbind();
        if (document.activeElement !== slider) slider.value = String(percent);
        const label = `${this.formatTime(currentTime)} / ${this.formatTime(duration)}`;
        if (time.textContent !== label) time.textContent = label;
      };
      const seek = () => {
        this.seek(Number(slider.value));
        update(this.progress);
      };
      slider.addEventListener('input', seek);
      const timer = interval === PROGRESS_INTERVAL ? null : setInterval(() => update(this.progress), interval);
      this.progressBindings.set(key, {
        update: timer === null ? update : undefined,
        dispose: () => {
          if (timer !== null) clearInterval(timer);
          slider.removeEventListener('input', seek);
        }
      });
      update(this.progress);
      if (!this.progressTimer && this.state === PlayState.PAUSED) this.startProgressTimer();
    }, 0);
    this.progressBindings.set(key, { dispose: () => clearTimeout(pending) });
  }

  public unbindProgress(sliderId: string, timeId: string): void {
    const key = JSON.stringify([sliderId, timeId]);
    this.progressBindings.get(key)?.dispose();
    this.progressBindings.delete(key);
    if (!this.progressBindings.size && this.state === PlayState.PAUSED) this.stopProgressTimer();
  }

  private clearProgressBindings(): void {
    for (const binding of this.progressBindings.values()) binding.dispose();
    this.progressBindings.clear();
  }

  public preInit(): Promise<void> {
    if (this.catalog) return this.catalog;
    this.catalog = this.core
      .with(this.STORE, 'readonly', async tx => {
        // 只遍历索引键，保留格式和曲目顺序，播放时再读音频本体。
        const index = tx.objectStore(this.STORE).index('track');
        const tracks = new Map<string, Track[]>();
        for (let cursor = await index.openKeyCursor(); cursor; cursor = await cursor.continue()) {
          const [modName, name, format] = cursor.key as [string, string, AudioFormat];
          if (NON_MUSIC.test(name)) continue;
          if (!tracks.has(modName)) tracks.set(modName, []);
          tracks.get(modName)!.push(new Track(name, modName, { format }));
        }
        return tracks;
      })
      .then(tracks => {
        for (const [modName, list] of tracks) this.playlist(modName).add(list);
      })
      .catch(error => {
        this.catalog = undefined;
        this.log('读取音频记录失败', 'WARN', error);
      });
    return this.catalog;
  }

  private async decode(track: Track, signal: AbortSignal) {
    const { modName, audioName, path } = track;
    let { format } = track;
    let bytes: Uint8Array;
    if (path) {
      const file = this.core.host.modLoader.modLoader?.getModZip(modName)?.zip.file(path);
      if (!file) throw new Error(`音频不存在: ${modName}/${path}`);
      bytes = await file.async('uint8array');
    } else {
      const record = (await this.core.with(this.STORE, 'readonly', tx => tx.objectStore(this.STORE).get([modName, audioName]))) as AudioRecord | undefined;
      if (!record) throw new Error(`音频不存在: ${modName}/${audioName}`);
      bytes = new Uint8Array(record.value.arrayBuffer);
      format = record.value.format;
    }
    signal.throwIfAborted();
    let howl: Howl | undefined;
    try {
      await new Promise<void>((resolve, reject) => {
        signal.addEventListener('abort', () => reject(signal.reason), { once: true });
        howl = this.create({
          src: [Sound.source(bytes, format)],
          format: [format],
          pool: 1,
          onload: () => resolve(),
          onloaderror: (_id, error) => reject(error),
          onplayerror: (id, error) => {
            if (this.currentHowl === howl && this.currentSoundId === id && this.currentTrack) this.handlePlaybackError(this.currentTrack, error);
          },
          onend: id => {
            if (this.currentHowl === howl && this.currentSoundId === id && this.currentTrack) this.handleTrackEnd(this.currentTrack);
          }
        });
      });
      signal.throwIfAborted();
      howl!.off('load').off('loaderror');
      return { howl: howl!, format };
    } catch (error) {
      howl?.off().unload();
      throw error;
    }
  }

  private async save({ modName, audioName, format }: Track, arrayBuffer: ArrayBuffer): Promise<boolean> {
    try {
      const record: AudioRecord = { modName, audioName, value: { arrayBuffer, format } };
      await this.core.with(this.STORE, 'readwrite', tx => tx.objectStore(this.STORE).put(record));
      this.invalidate(modName, audioName);
      return true;
    } catch (error) {
      this.log(`存储音频失败: ${modName}/${audioName}`, 'ERROR', error);
      return false;
    }
  }

  private get currentStarted(): boolean {
    return this.currentSoundId !== null && !!this.currentHowl?.playing(this.currentSoundId);
  }

  private stopCurrent(): Track | null {
    const track = this.currentTrack ?? this.loadingTrack;
    if (!track) return null;
    if (this.currentHowl) {
      if (this.state === PlayState.PLAYING && !this.currentStarted) this.cache.remove(track);
      else this.currentHowl.stop();
    }
    this.currentHowl = null;
    this.currentSoundId = null;
    this.currentTrack = null;
    this.loadingTrack = null;
    this.state = PlayState.STOPPED;
    this.stopProgressTimer();
    return track;
  }

  private get trackVolume(): number {
    const modName = this.currentTrack?.modName;
    return modName ? (this.modVolumes.get(modName) ?? 1) : 1;
  }

  private syncLoop(): void {
    const loop = this.autoNext && this.PlayMode === PlayMode.LOOP_ONE;
    if (this.currentHowl && this.currentHowl.loop() !== loop) this.currentHowl.loop(loop);
  }

  private startProgressTimer(): void {
    this.stopProgressTimer();
    this.progressTimer = setInterval(() => {
      const progress = this.progress;
      for (const binding of this.progressBindings.values()) binding.update?.(progress);
      if (this.state === PlayState.PLAYING) this.emit('timeupdate', progress.currentTime, progress.duration, progress.percent);
    }, PROGRESS_INTERVAL);
  }

  private stopProgressTimer(): void {
    if (!this.progressTimer) return;
    clearInterval(this.progressTimer);
    this.progressTimer = null;
  }

  private handleTrackEnd(track: Track): void {
    if (this.state !== PlayState.PLAYING || !this.currentHowl) return;
    const requestId = this.playRequestId;
    const howl = this.currentHowl;
    this.emit('end', track);
    if (requestId !== this.playRequestId || this.state !== PlayState.PLAYING) return;
    if (this.autoNext && this.PlayMode === PlayMode.LOOP_ONE && howl.loop() && howl.playing()) {
      if (!this.pendingSelection) this.emit('play', track);
      return;
    }
    if (howl.playing()) howl.stop();
    this.stopProgressTimer();
    this.state = PlayState.STOPPED;
    const next = !this.pendingSelection && this.autoNext && this.activePlaylist?.next();
    if (next) void this.play(next);
    else {
      this.clearProgressBindings();
      if (this.autoNext && !this.pendingSelection) this.emit('stop', track);
    }
  }

  private handlePlaybackError(track: Track, error: unknown): void {
    this.stopCurrent();
    this.cache.remove(track);
    this.state = PlayState.IDLE;
    this.clearProgressBindings();
    this.emit('error', error, track);
    this.log(`播放失败: ${track.modName}/${track.audioName}`, 'ERROR', error);
  }

  private readonly dispatch = (eventData: AudioEventData): void => {
    const listeners = this.eventListeners.get(eventData.type);
    if (!listeners) return;
    for (const listener of listeners) {
      try {
        listener(eventData);
      } catch (error) {
        this.log(`音频事件处理错误: ${eventData.type}`, 'ERROR', error);
      }
    }
  };

  private emit(event: string, ...args: unknown[]): void {
    void this.core.trigger(':audio', {
      type: event,
      data: args
    });
  }
}

export default Audio;
