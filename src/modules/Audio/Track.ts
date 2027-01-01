const formats = ['mp3', 'wav', 'ogg', 'm4a', 'flac', 'webm'] as const;
export type AudioFormat = (typeof formats)[number];

interface TrackMeta {
  title?: string;
  artist?: string;
  format?: AudioFormat;
}

class Track {
  public static fromFile(name: string, modName: string): Track | undefined {
    const dot = name.lastIndexOf('.');
    if (dot <= 0) return;
    const format = name.slice(dot + 1).toLowerCase() as AudioFormat;
    if (formats.includes(format)) return new Track(name.slice(0, dot), modName, { format });
  }

  public static key(track: Track): string {
    return JSON.stringify([track.modName, track.audioName]);
  }

  public path?: string;
  public title: string;
  public artist: string;
  public duration = 0;
  public format: AudioFormat;

  public constructor(
    readonly audioName: string,
    readonly modName: string,
    meta: TrackMeta = {}
  ) {
    this.format = meta.format ?? 'mp3';
    this.title = meta.title || audioName;
    this.artist = meta.artist || modName;
  }
}

export default Track;
