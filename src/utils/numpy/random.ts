import Arrays, { type Shape, type Shaped } from './array';

export default class Sampler {
  public constructor(private readonly draw: () => number = () => Math.random()) {}

  public from(source: { unit(): number }): Sampler {
    return new Sampler(() => source.unit());
  }

  public uniform<const S extends Shape = []>(low = 0, high = 1, size?: S): Shaped<S> {
    if (high < low) throw new RangeError('Expected high >= low');
    return Arrays.fromfunction(() => low + (high - low) * this.draw(), size);
  }

  public normal<const S extends Shape = []>(loc = 0, scale = 1, size?: S): Shaped<S> {
    if (!(scale >= 0)) throw new RangeError('Standard deviation must be non-negative');
    return Arrays.fromfunction(() => loc + scale * Math.sqrt(-2 * Math.log1p(-this.draw())) * Math.cos(2 * Math.PI * this.draw()), size);
  }

  public exponential<const S extends Shape = []>(scale = 1, size?: S): Shaped<S> {
    if (!(scale >= 0)) throw new RangeError('Scale must be non-negative');
    return Arrays.fromfunction(() => -scale * Math.log1p(-this.draw()), size);
  }

  public integers<const S extends Shape = []>(low: number, high?: number, size?: S): Shaped<S> {
    if (high === undefined) [low, high] = [0, low];
    if (!Number.isSafeInteger(low) || !Number.isSafeInteger(high) || high <= low) throw new RangeError('Expected integer bounds with high > low');
    const width = high - low;
    return Arrays.fromfunction(() => low + Math.floor(width * this.draw()), size);
  }
}
