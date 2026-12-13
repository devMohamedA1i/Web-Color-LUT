export interface CubeLut {
  title?: string;
  size: number;
  domainMin: [number, number, number];
  domainMax: [number, number, number];
  data: Float32Array;
}

export function parseCube(text: string): CubeLut {
  let title: string | undefined;
  let size = 0;
  let domainMin: [number, number, number] = [0, 0, 0];
  let domainMax: [number, number, number] = [1, 1, 1];
  const values: number[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith("#")) continue;
    if (line.startsWith("TITLE")) {
      title = line.replace(/^TITLE\s*/, "").replace(/^"|"$/g, "");
      continue;
    }
    if (line.startsWith("LUT_3D_SIZE")) { size = Number(line.split(/\s+/)[1]); continue; }
    if (line.startsWith("DOMAIN_MIN")) { domainMin = line.split(/\s+/).slice(1).map(Number) as [number, number, number]; continue; }
    if (line.startsWith("DOMAIN_MAX")) { domainMax = line.split(/\s+/).slice(1).map(Number) as [number, number, number]; continue; }
    const parts = line.split(/\s+/).map(Number);
    if (parts.length === 3 && parts.every((n) => Number.isFinite(n))) values.push(...parts);
  }
  if (!size) throw new Error("LUT_3D_SIZE is required");
  if (values.length !== size * size * size * 3) throw new Error(`expected ${size ** 3 * 3} values, got ${values.length}`);
  return { title, size, domainMin, domainMax, data: new Float32Array(values) };
}

function clamp01(v: number) { return Math.max(0, Math.min(1, v)); }

function sample(lut: CubeLut, r: number, g: number, b: number): [number, number, number] {
  const n = lut.size;
  const toIndex = (value: number, channel: number) => {
    const min = lut.domainMin[channel] ?? 0;
    const max = lut.domainMax[channel] ?? 1;
    const normalized = max === min ? 0 : (value - min) / (max - min);
    return clamp01(normalized) * (n - 1);
  };
  const fr = toIndex(r, 0), fg = toIndex(g, 1), fb = toIndex(b, 2);
  const r0 = Math.floor(fr), g0 = Math.floor(fg), b0 = Math.floor(fb);
  const r1 = Math.min(n - 1, r0 + 1), g1 = Math.min(n - 1, g0 + 1), b1 = Math.min(n - 1, b0 + 1);
  const tr = fr - r0, tg = fg - g0, tb = fb - b0;
  const at = (ri: number, gi: number, bi: number) => {
    const idx = ((bi * n + gi) * n + ri) * 3;
    return [lut.data[idx] ?? 0, lut.data[idx + 1] ?? 0, lut.data[idx + 2] ?? 0] as const;
  };
  const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
  const c000 = at(r0, g0, b0), c100 = at(r1, g0, b0), c010 = at(r0, g1, b0), c110 = at(r1, g1, b0);
  const c001 = at(r0, g0, b1), c101 = at(r1, g0, b1), c011 = at(r0, g1, b1), c111 = at(r1, g1, b1);
  const out: [number, number, number] = [0, 0, 0];
  for (let ch = 0; ch < 3; ch += 1) {
    const v00 = lerp(c000[ch]!, c100[ch]!, tr);
    const v10 = lerp(c010[ch]!, c110[ch]!, tr);
    const v01 = lerp(c001[ch]!, c101[ch]!, tr);
    const v11 = lerp(c011[ch]!, c111[ch]!, tr);
    out[ch as 0 | 1 | 2] = lerp(lerp(v00, v10, tg), lerp(v01, v11, tg), tb);
  }
  return out;
}

export function applyLutToRgb(lut: CubeLut, r: number, g: number, b: number): [number, number, number] {
  return sample(lut, r / 255, g / 255, b / 255).map((v) => Math.round(clamp01(v) * 255)) as [number, number, number];
}

export function applyLutToBytes(lut: CubeLut, data: Uint8ClampedArray): Uint8ClampedArray {
  const out = new Uint8ClampedArray(data);
  for (let i = 0; i + 2 < out.length; i += 4) {
    const [r, g, b] = applyLutToRgb(lut, out[i]!, out[i + 1]!, out[i + 2]!);
    out[i] = r; out[i + 1] = g; out[i + 2] = b;
  }
  return out;
}

export function identityLut(size = 2): CubeLut {
  const data = new Float32Array(size * size * size * 3);
  let p = 0;
  for (let b = 0; b < size; b += 1) {
    for (let g = 0; g < size; g += 1) {
      for (let r = 0; r < size; r += 1) {
        data[p++] = size === 1 ? 0 : r / (size - 1);
        data[p++] = size === 1 ? 0 : g / (size - 1);
        data[p++] = size === 1 ? 0 : b / (size - 1);
      }
    }
  }
  return { size, domainMin: [0, 0, 0], domainMax: [1, 1, 1], data };
}
