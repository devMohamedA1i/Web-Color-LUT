# web-color-lut

3D `.cube` LUT parser and pixel color-grading engine for client-side photo/film effects.
Built with TypeScript for browser-first web applications and edge runtimes, it is designed to run locally and be exercised entirely offline in tests.

## Problem

Color grades are shipped as `.cube` FILES but browser code needs a tested trilinear sampler. This package parses LUT metadata/data and applies grades to RGB/RGBA bytes.

## Quickstart

1. Install:

```bash
npm install
```

2. Apply a LUT:

```ts
import { parseCube, applyLutToBytes } from 'web-color-lut';

const lut = parseCube(await (await fetch('/grade.cube')).text());
const graded = applyLutToBytes(lut, imageData.data);
```

3. Run checks:

```bash
npm run lint && npm test && npm run build
```

## Architecture

The parser reads TITLE, LUT_3D_SIZE, and DOMAIN bounds, validating value counts. Sampling normalizes by domain, then trilinearly interpolates the eight lattice corners. Alpha is preserved.

## Usage

```ts
const [r, g, b] = applyLutToRgb(lut, 255, 128, 0);
```

Exports are `parseCube`, `applyLutToRgb`, `applyLutToBytes`, and `identityLut`.

## License

Apache-2.0. See [LICENSE](LICENSE).
