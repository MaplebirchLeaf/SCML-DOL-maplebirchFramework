class Binary {
  private static readonly encoder = new TextEncoder();
  private static readonly decoder = new TextDecoder();
  public static textToBytes(value: string): Uint8Array {
    return Binary.encoder.encode(value);
  }

  public static jsonToBytes(value: unknown): Uint8Array {
    return Binary.textToBytes(JSON.stringify(value));
  }

  public static bytesToJson<T = unknown>(bytes: Uint8Array | ArrayBuffer): T {
    return JSON.parse(Binary.decoder.decode(bytes)) as T;
  }

  public static toArrayBuffer(bytes: Uint8Array): ArrayBuffer {
    return Uint8Array.from(bytes).buffer;
  }

  private static normalizeBase64(value: string): string {
    const base64 = value.replace(/-/g, '+').replace(/_/g, '/');
    return base64.padEnd(Math.ceil(base64.length / 4) * 4, '=');
  }

  public static bytesToBase64(bytes: Uint8Array): string {
    const chunks: string[] = [];
    for (let offset = 0; offset < bytes.length; offset += 0x4000) {
      chunks.push(String.fromCharCode(...bytes.subarray(offset, offset + 0x4000)));
    }
    return btoa(chunks.join(''));
  }

  public static base64ToBytes(value: string): Uint8Array {
    const binary = atob(Binary.normalizeBase64(value));
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);
    return bytes;
  }

  public static base64ToArrayBuffer(value: string): ArrayBuffer {
    return Binary.toArrayBuffer(Binary.base64ToBytes(value));
  }

  public static basicAuth(username: string, password: string): string {
    return Binary.bytesToBase64(Binary.textToBytes(`${username}:${password}`));
  }
}

export const { textToBytes, jsonToBytes, bytesToJson, toArrayBuffer, bytesToBase64, base64ToBytes, base64ToArrayBuffer, basicAuth } = Binary;
