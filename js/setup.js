const c = document.querySelector('#c');
const hud = document.querySelector('#hud');

const ctx = c.getContext('2d', { alpha: false, desynchronized: true });
ctx.imageSmoothingEnabled = false;

let SCALE = 3;
let W = (c.width / SCALE) | 0;
let H = (c.height / SCALE) | 0;

const buffer = document.createElement('canvas');
buffer.width = W;
buffer.height = H;
const bctx = buffer.getContext('2d', { alpha: false });

let imageData = bctx.createImageData(W, H);
let framebuffer32 = new Uint32Array(imageData.data.buffer);

const IS_LITTLE_ENDIAN = new Uint8Array(new Uint32Array([0x0a0b0c0d]).buffer)[0] === 0x0d;
const packRGB = IS_LITTLE_ENDIAN
    ? (r, g, b) => (0xff000000 | (b << 16) | (g << 8) | r) >>> 0
    : (r, g, b) => (0xff000000 | (r << 16) | (g << 8) | b) >>> 0;

const DEG2RAD = Math.PI / 180;

function fastFloor(x) {
    const xi = x | 0;
    return x < xi ? xi - 1 : xi;
}

function frac(x) {
    // Fractional part in 0,1, works for negatives by fastFloor().
    return x - fastFloor(x);
}

