import { Howl, type HowlCallback, type HowlErrorCallback } from 'howler';
import { bytesToBase64 } from '../../utils/binary';

class Sound extends Howl {
  public static source(bytes: Uint8Array, format: string): string {
    const base64 = 'toBase64' in bytes && typeof bytes.toBase64 === 'function' ? bytes.toBase64() : bytesToBase64(bytes);
    return `data:audio/${format};base64,${base64}`;
  }

  public override once(event: string, callback: HowlCallback | HowlErrorCallback, id?: number): this {
    if (event !== 'resume') return super.once(event, callback, id);
    return super.once(
      event,
      (soundId: number, error: unknown) => {
        if (this.state() !== 'unloaded') (callback as HowlErrorCallback).call(this, soundId, error);
      },
      id
    );
  }
}

export default Sound;
