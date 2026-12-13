import { describe, expect, it } from "vitest";
import { applyLutToBytes, applyLutToRgb, identityLut, parseCube } from "../src/lut";

const CUBE = `TITLE "swap"
LUT_3D_SIZE 2
DOMAIN_MIN 0 0 0
DOMAIN_MAX 1 1 1
1 0 0
0 1 0
0 0 1
1 1 0
1 0 1
0 1 1
1 1 1
0 0 0
`;

describe("parseCube", () => {
  it("parses metadata and data", () => {
    const lut = parseCube(CUBE);
    expect(lut.title).toBe("swap");
    expect(lut.size).toBe(2);
    expect(lut.data.length).toBe(24);
  });

  it("rejects truncated luts", () => {
    expect(() => parseCube("LUT_3D_SIZE 2\n0 0 0\n")).toThrow();
  });
});

describe("applyLut", () => {
  it("identity round-trips corners", () => {
    const lut = identityLut(2);
    expect(applyLutToRgb(lut, 255, 0, 128)).toEqual([255, 0, 128]);
  });

  it("applies to RGBA bytes preserving alpha", () => {
    const out = applyLutToBytes(identityLut(2), new Uint8ClampedArray([10, 20, 30, 99]));
    expect([...out]).toEqual([10, 20, 30, 99]);
  });
});
