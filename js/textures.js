// -----------------------------------------------------------------------------
// CPU texture loading -> nearest sampling -> simple lighting/fog shading.
// -----------------------------------------------------------------------------

// Textures as CPU-sampled Uint32 buffers.
// Note: The masking sampler below assumes power-of-two dimensions.
// If you use non-POT textures, switch to modulo instead.
function makeFallbackTexture() {
    return {
        w: 1,
        h: 1,
        maskX: 0,
        maskY: 0,
        pixels32: new Uint32Array([packRGB(255, 0, 255)]),
    };
}

const topGrassTex = makeFallbackTexture();
const bottomGrassTex = makeFallbackTexture();
const sideGrassTex = makeFallbackTexture();

function loadTexturePixels(url, textName) {
    // Loads a PNG into an offscreen canvas and stores the raw pixel buffer as
    // Uint32, so sampling is just an indexed read.
    return new Promise((resolve, reject) => {
        const img = new Image();
        img.decoding = 'async';
        img.src = url;
        img.onload = () => {
            const tc = document.createElement('canvas');
            tc.width = img.width;
            tc.height = img.height;
            const tctx = tc.getContext('2d', { alpha: false, willReadFrequently: true });
            tctx.imageSmoothingEnabled = false;
            tctx.drawImage(img, 0, 0);
            const data = tctx.getImageData(0, 0, img.width, img.height).data;

            const w = img.width | 0;
            const h = img.height | 0;
            const maskX = w - 1;
            const maskY = h - 1;

            const pixels32 = new Uint32Array(data.buffer);
            let targetTex = null;
            if (textName === 'top') targetTex = topGrassTex;
            else if (textName === 'bottom') targetTex = bottomGrassTex;
            else if (textName === 'side') targetTex = sideGrassTex;

            if (targetTex) {
                targetTex.w = w;
                targetTex.h = h;
                targetTex.maskX = maskX;
                targetTex.maskY = maskY;
                targetTex.pixels32 = pixels32;
            }

            resolve();
        };
        img.onerror = () => reject(new Error(`Failed to load texture: ${url}`));
    });
}

function sampleTextureNearest(u, v, tex) {
    // u,v are expected in [0,1)
    const tx = ((u * tex.w) | 0) & tex.maskX;
    const ty = ((v * tex.h) | 0) & tex.maskY;
    return tex.pixels32[ty * tex.w + tx] >>> 0;
}

function shadeAndFog(texel, light, fog, sky32) {
    // texel and sky32 are packed as AABBGGRR on little-endian.
    if (!IS_LITTLE_ENDIAN) return texel;

    // Per face lighting (multiply) + distance fog (lerp toward sky).
    let r = texel & 255;
    let g = (texel >>> 8) & 255;
    let b = (texel >>> 16) & 255;

    r = (r * light) | 0;
    g = (g * light) | 0;
    b = (b * light) | 0;

    const sr = sky32 & 255;
    const sg = (sky32 >>> 8) & 255;
    const sb = (sky32 >>> 16) & 255;

    const invFog = 1 - fog;
    r = (r * invFog + sr * fog) | 0;
    g = (g * invFog + sg * fog) | 0;
    b = (b * invFog + sb * fog) | 0;

    return packRGB(r, g, b);
}

