export default class Mask {
  private readonly cache = new Map<string, string>();

  public draw(x = 0, rotation = 0, swap = false, width = 256, height = 256): string {
    rotation = Math.clamp(rotation, -90, 90);
    x = Math.clamp(x, -width / 2, width / 2);
    const cacheKey = `${x}|${rotation}|${swap}|${width}|${height}`;
    const cached = this.cache.get(cacheKey);
    if (cached) return cached;
    const canvas = document.createElement('canvas');
    canvas.width = width * 2;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return '';
    const splitX = Math.clamp(width / 2 + x, 0, width);
    for (let frame = 0; frame < 2; frame++) {
      const offsetX = frame * width;
      const whiteStart = swap ? offsetX + splitX : offsetX;
      const whiteWidth = swap ? width - splitX : splitX;
      if (whiteWidth > 0) {
        ctx.fillStyle = '#ffffff';
        ctx.fillRect(whiteStart, 0, whiteWidth, height);
      }
    }
    let result: string;
    if (rotation !== 0) {
      const rad = (rotation * Math.PI) / 180;
      const cos = Math.abs(Math.cos(rad));
      const sin = Math.abs(Math.sin(rad));
      const newWidth = Math.ceil(canvas.width * cos + canvas.height * sin);
      const newHeight = Math.ceil(canvas.width * sin + canvas.height * cos);
      const rotatedCanvas = document.createElement('canvas');
      rotatedCanvas.width = newWidth;
      rotatedCanvas.height = newHeight;
      const rctx = rotatedCanvas.getContext('2d');
      if (!rctx) return '';
      rctx.translate(newWidth / 2, newHeight / 2);
      rctx.rotate(rad);
      rctx.drawImage(canvas, -canvas.width / 2, -canvas.height / 2);
      result = rotatedCanvas.toDataURL('image/png');
    } else {
      result = canvas.toDataURL('image/png');
    }
    this.cache.set(cacheKey, result);
    return result;
  }
}
