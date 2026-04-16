// -----------------------------------------------------------------------------
// The core CPU renderer:
// - Builds a camera basis from yaw/pitch
// - For each pixel, casts a ray through the X/Y grid using 2D DDA
// - Determines whether the first hit is a side face or a top face
// - Samples a texture + applies simple lighting + fog
// -----------------------------------------------------------------------------

const MAX_STEPS = 128;
const MAX_DIST = 48; // in blocks
const INV_MAX_DIST = 1 / MAX_DIST;

function renderFrame() {
    // Rendering is entirely CPU-side:
    // - build a camera basis (forward/right/up)
    // - for each pixel, cast a ray and find the first terrain hit
    // - sample the correct face texture and write a packed pixel to framebuffer32
    const yaw = camera.angle * DEG2RAD;
    const pitch = camera.pitch * DEG2RAD;
    const cosPitch = Math.cos(pitch);
    const sinPitch = Math.sin(pitch);
    const sinYaw = Math.sin(yaw);
    const cosYaw = Math.cos(yaw);

    // forward (camera space Y axis), right (camera space X axis), up (camera space Z axis)
    const fwdX = sinYaw * cosPitch;
    const fwdY = -cosYaw * cosPitch;
    const fwdZ = -sinPitch;

    const rightX = cosYaw;
    const rightY = sinYaw;
    const rightZ = 0;

    // up = forward x right
    const upX = fwdY * rightZ - fwdZ * rightY;
    const upY = fwdZ * rightX - fwdX * rightZ;
    const upZ = fwdX * rightY - fwdY * rightX;

    const ox = camera.x;
    const oy = camera.y;
    const oz = camera.z;

    heightCache.pruneAround(fastFloor(ox), fastFloor(oy), HEIGHT_CACHE_RADIUS);

    // Tiny cross-ray cache (adjacent rays often query the same grid cells).
    let cachedHX = 2147483647;
    let cachedHY = 2147483647;
    let cachedH = 0;

    const startVX = fastFloor(ox);
    const startVY = fastFloor(oy);
    const startVZ = fastFloor(oz);

    const oxFrac = ox - startVX;
    const oyFrac = oy - startVY;

    const oxFracInv = 1 - oxFrac;
    const oyFracInv = 1 - oyFrac;

    // If the camera starts inside a column, we skip traversal and render an
    // immediate "top" hit to avoid NaNs/div-by-zero edge cases.
    let cameraInsideSolid = false;
    if (startVZ < 0) {
        cameraInsideSolid = true;
    } else {
        cachedHX = startVX;
        cachedHY = startVY;
        cachedH = heightCache.getHeight(startVX, startVY);
        cameraInsideSolid = startVZ < cachedH;
    }

    for (let y = 0; y < H; y++) {
        const cz = rayCamZ[y];
        const sky32 = skyRow32[y];
        const row = y * W;

        for (let x = 0; x < W; x++) {
            const cx = rayCamX[x];

            // Camera-space ray is (cx, 1, cz). Rotate into world space by the
            // camera basis. We don't need to normalize for DDA traversal.
            const dx = rightX * cx + fwdX + upX * cz;
            const dy = rightY * cx + fwdY + upY * cz;
            const dz = rightZ * cx + fwdZ + upZ * cz;

            let gx = startVX;
            let gy = startVY;

            let t = 0;
            let hitAxis = -1; // 0=x-side, 1=y-side, 2=top
            let stepSign = 0; // sign for the axis we entered through (for shading/orientation)

            if (cameraInsideSolid) {
                hitAxis = 2;
                stepSign = 1;
            } else {
                // TODO: Heightfield traversal
                // - Walk the ray through the X/Y grid (2D DDA).
                // - Each visited cell has a column height h = height(gx, gy).
                // - If the ray is already below h when it ENTERS the cell, we hit a SIDE.
                // - If the ray crosses z=h before it EXITS the cell, we hit the TOP.
                const stepX = dx > 0 ? 1 : dx < 0 ? -1 : 0;
                const stepY = dy > 0 ? 1 : dy < 0 ? -1 : 0;

                const tDeltaX = dx !== 0 ? Math.abs(1 / dx) : Infinity;
                const tDeltaY = dy !== 0 ? Math.abs(1 / dy) : Infinity;

                let tMaxX =
                    dx !== 0 ? (stepX > 0 ? oxFracInv : oxFrac) * tDeltaX : Infinity;
                let tMaxY =
                    dy !== 0 ? (stepY > 0 ? oyFracInv : oyFrac) * tDeltaY : Infinity;

                // tEnter: parametric distance where the ray enters the current cell.
                let tEnter = 0;
                let lastAxis = -1;
                let lastSign = 0;

                for (let i = 0; i < MAX_STEPS; i++) {
                    if (tEnter > MAX_DIST) {
                        hitAxis = -1;
                        break;
                    }

                    if (gx !== cachedHX || gy !== cachedHY) {
                        cachedHX = gx;
                        cachedHY = gy;
                        cachedH = heightCache.getHeight(gx, gy);
                    }

                    const h = cachedH; // top plane at z=h (solid is z<h)
                    const zEnter = oz + dz * tEnter;

                    // Side hit: entered a column at/under its height.
                    if (zEnter < h) {
                        t = tEnter;
                        hitAxis = lastAxis;
                        stepSign = lastSign;
                        if (hitAxis < 0) {
                            // Started inside (should be rare); fall back to "top"
                            hitAxis = 2;
                            stepSign = 1;
                        }
                        break;
                    }

                    // Top hit: within this cell, the ray drops below the top plane before exiting.
                    if (dz < 0) {
                        const tExit = tMaxX < tMaxY ? tMaxX : tMaxY;
                        const zExit = oz + dz * tExit;
                        if (zExit < h) {
                            t = (h - oz) / dz; // dz < 0
                            hitAxis = 2;
                            stepSign = -1;
                            break;
                        }
                    }

                    // Advance to next grid cell in X or Y.
                    if (tMaxX < tMaxY) {
                        gx += stepX;
                        tEnter = tMaxX;
                        tMaxX += tDeltaX;
                        lastAxis = 0;
                        lastSign = stepX;
                    } else {
                        gy += stepY;
                        tEnter = tMaxY;
                        tMaxY += tDeltaY;
                        lastAxis = 1;
                        lastSign = stepY;
                    }
                }
            }

            if (hitAxis < 0) {
                framebuffer32[row + x] = sky32;
                continue;
            }

            const dist = t * rayLen[row + x];
            let fog = dist * INV_MAX_DIST;
            if (fog > 1) fog = 1;

            const hx = ox + dx * t;
            const hy = oy + dy * t;
            const hz = oz + dz * t;

            let u = 0;
            let v = 0;
            let light = 0.8;

            if (hitAxis === 0) {
                // X-side face (YZ plane). u: along Y, v: along Z.
                u = frac(hy);
                v = 1 - frac(hz);
                if (v >= 1) v = 0;
                light = 0.82;
            } else if (hitAxis === 1) {
                // Y-side face (XZ plane). u: along X, v: along Z.
                u = frac(hx);
                v = 1 - frac(hz);
                if (v >= 1) v = 0;
                light = 0.75;
            } else {
                // Top/bottom face (XY plane). u: along X, v: along Y.
                u = frac(hx);
                v = frac(hy);
                // stepSign < 0 means we stepped down into a voxel: hit top face (+Z)
                light = stepSign < 0 ? 1.0 : 0.55;
            }

            // Choose face texture: top for top hits, side for side hits.
            const tex = hitAxis === 2 ? (stepSign < 0 ? topGrassTex : bottomGrassTex) : sideGrassTex;
            const texel = sampleTextureNearest(u, v, tex);
            framebuffer32[row + x] = shadeAndFog(texel, light, fog, sky32);
        }
    }
}

