import type { Howl } from 'howler';
import Track from './Track';

interface Entry {
  howl: Howl;
  format: Track['format'];
}

interface PendingLoad {
  key: string;
  controller: AbortController;
  promise: Promise<Entry>;
}

class TrackCache {
  private static readonly capacity = 3;
  private readonly entries = new Map<string, Entry & { track: Track }>();
  private pending: PendingLoad | null = null;

  public async load(track: Track, decode: (signal: AbortSignal) => Promise<Entry>): Promise<Entry> {
    const key = Track.key(track);
    if (this.pending?.key === key) return this.pending.promise;
    this.cancel();
    const cached = this.entries.get(key);
    if (cached) {
      this.entries.delete(key);
      this.entries.set(key, cached);
      return cached;
    }
    // 长曲解码后可能占用数十 MiB，切歌前先释放，单曲重播仍可命中。
    for (const entry of this.entries.values()) {
      if (entry.howl.duration() > 60) this.remove(entry.track);
    }
    if (this.entries.size >= TrackCache.capacity) this.remove(this.entries.values().next().value!.track);
    const controller = new AbortController();
    const promise = decode(controller.signal).then(entry => {
      if (controller.signal.aborted) {
        entry.howl.off().unload();
        throw controller.signal.reason;
      }
      this.entries.set(key, { ...entry, track });
      return entry;
    });
    this.pending = { key, controller, promise };
    try {
      return await promise;
    } finally {
      if (this.pending?.controller === controller) this.pending = null;
    }
  }

  public cancel(): void {
    this.pending?.controller.abort();
    this.pending = null;
  }

  public remove({ modName, audioName }: { modName: string; audioName?: string }): void {
    for (const [key, entry] of this.entries) {
      if (entry.track.modName !== modName || (audioName !== undefined && entry.track.audioName !== audioName)) continue;
      this.entries.delete(key);
      entry.howl.off().unload();
    }
  }

  public clear(): void {
    this.cancel();
    for (const entry of this.entries.values()) entry.howl.off().unload();
    this.entries.clear();
  }
}

export default TrackCache;
