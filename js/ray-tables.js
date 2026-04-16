// -----------------------------------------------------------------------------
// Precomputed camera-space rays and a simple sky gradient:
// - rayCamX[x] and rayCamZ[y] describe the camera-space ray for each pixel
// - rayLen[x,y] is a per-pixel length used for fog distance approximation
// - skyRow32[y] is the miss/fog color for each row
// Depends on:
// - W/H/SCALE, c/buffer/bctx/imageData/framebuffer32 from setup.js
// - camera from `script.js` (must exist before rebuildRayTables() is called)
// - packRGB/DEG2RAD from setup.j
// -----------------------------------------------------------------------------

let rayCamX = new Float32Array(W);
let rayCamZ = new Float32Array(H);
let rayLen = new Float32Array(W * H);
let skyRow32 = new Uint32Array(H);

function rebuildRayTables() {
    // Precompute per-pixel camera-space ray components used during render:
    // - rayCamX[x] is the horizontal component for column x
    // - rayCamZ[y] is the vertical component for row y
    // We rotate these into world space each frame using the camera basis.
    W = (c.width / SCALE) | 0;
    H = (c.height / SCALE) | 0;

    buffer.width = W;
    buffer.height = H;
    imageData = bctx.createImageData(W, H);
    framebuffer32 = new Uint32Array(imageData.data.buffer);

    rayCamX = new Float32Array(W);
    rayCamZ = new Float32Array(H);
    rayLen = new Float32Array(W * H);
    skyRow32 = new Uint32Array(H);

    const aspect = W / H;
    const tan = Math.tan((camera.FOV * DEG2RAD) * 0.5);

    for (let x = 0; x < W; x++) {
        const nx = (2 * (x + 0.5)) / W - 1;
        rayCamX[x] = nx * aspect * tan;
    }
    for (let y = 0; y < H; y++) {
        const ny = 1 - (2 * (y + 0.5)) / H;
        rayCamZ[y] = ny * tan;
    }

    for (let y = 0; y < H; y++) {
        const cz = rayCamZ[y];
        const cz2 = cz * cz;

        // Simple sky gradient per row (used for fog blend + miss color).
        const t = y / Math.max(1, H - 1);
        const sr = (60 + t * 60) | 0;
        const sg = (120 + t * 80) | 0;
        const sb = (180 + t * 60) | 0;
        skyRow32[y] = packRGB(sr, sg, sb);

        const row = y * W;
        for (let x = 0; x < W; x++) {
            const cx = rayCamX[x];
            rayLen[row + x] = Math.sqrt(cx * cx + 1 + cz2);
        }
    }
}

