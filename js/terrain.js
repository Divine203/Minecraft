// -----------------------------------------------------------------------------
// Terrain height function + a small chunk cache:
// - Each grid cell (gx,gy) is a solid column from z=0 up to z=height(gx,gy)
// - Heights are computed from layered noise, then cached in 16x16 chunks
// -----------------------------------------------------------------------------

function terrainHeight(x, y) {
    // Layered (octave) noise -> integer column height (in blocks).
    const h =
        perlin.noise(x * 0.05, y * 0.05) * 30 +
        perlin.noise(x * 0.1, y * 0.1) * 8 +
        perlin.noise(x * 0.3, y * 0.3) * 2;
    return Math.max(1, (Math.floor((h + 40) * 0.4) | 0));
}

const CHUNK_SIZE = 16;
const HEIGHT_CACHE_RADIUS = 5; // in chunks

class HeightChunk {
    constructor(cx, cy) {
        this.cx = cx;
        this.cy = cy;
        this.heights = new Int32Array(CHUNK_SIZE * CHUNK_SIZE);
        this.generate();
    }

    generate() {
        // Precompute heights for this chunk so ray traversal is just lookups.
        const baseX = this.cx * CHUNK_SIZE;
        const baseY = this.cy * CHUNK_SIZE;
        for (let y = 0; y < CHUNK_SIZE; y++) {
            for (let x = 0; x < CHUNK_SIZE; x++) {
                this.heights[y * CHUNK_SIZE + x] = terrainHeight(baseX + x, baseY + y);
            }
        }
    }
}

class HeightCache {
    constructor() {
        // Map<chunkX, Map<chunkY, HeightChunk>>
        this.chunks = new Map();
        this.chunkCount = 0;
    }

    _getChunk(cx, cy) {
        let column = this.chunks.get(cx);
        if (!column) {
            column = new Map();
            this.chunks.set(cx, column);
        }

        let chunk = column.get(cy);
        if (!chunk) {
            chunk = new HeightChunk(cx, cy);
            column.set(cy, chunk);
            this.chunkCount++;
        }

        return chunk;
    }

    getHeight(gx, gy) {
        const cx = gx >> 4;
        const cy = gy >> 4;
        const lx = gx & 15;
        const ly = gy & 15;
        const chunk = this._getChunk(cx, cy);
        return chunk.heights[(ly << 4) | lx];
    }

    pruneAround(gx, gy, radiusChunks) {
        // Keep only nearby chunks cached to avoid unbounded memory growth.
        const ccx = gx >> 4;
        const ccy = gy >> 4;
        const r2 = radiusChunks * radiusChunks + 1;

        for (const [cx, column] of this.chunks.entries()) {
            for (const cy of column.keys()) {
                const dx = cx - ccx;
                const dy = cy - ccy;
                if (dx * dx + dy * dy > r2) {
                    column.delete(cy);
                    this.chunkCount--;
                }
            }
            if (column.size === 0) this.chunks.delete(cx);
        }
    }
}

const heightCache = new HeightCache();

