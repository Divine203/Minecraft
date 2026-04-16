// -----------------------------------------------------------------------------
// Small 2D Perlin style gradient noise for terrain heights.
// Depends on: fastFloor() from setup.js
// -----------------------------------------------------------------------------

class Perlin {
    constructor() {
        // Permutation table for simple 2D gradient noise.
        this.p = new Uint8Array(512);
        for (let i = 0; i < 256; i++) this.p[i] = i;
        for (let i = 255; i > 0; i--) {
            const j = (Math.random() * 256) | 0;
            [this.p[i], this.p[j]] = [this.p[j], this.p[i]];
        }
        for (let i = 0; i < 256; i++) this.p[i + 256] = this.p[i];
    }

    fade(t) {
        return t * t * t * (t * (t * 6 - 15) + 10);
    }

    lerp(a, b, t) {
        return a + t * (b - a);
    }

    grad(hash, x, y) {
        const h = hash & 3;
        const u = h < 2 ? x : y;
        const v = h < 2 ? y : x;
        return (h & 1 ? -u : u) + (h & 2 ? -v : v);
    }

    noise(x, y) {
        let X = fastFloor(x) & 255;
        let Y = fastFloor(y) & 255;

        x -= fastFloor(x);
        y -= fastFloor(y);

        const u = this.fade(x);
        const v = this.fade(y);

        const A = this.p[X] + Y;
        const B = this.p[X + 1] + Y;

        return this.lerp(
            this.lerp(this.grad(this.p[A], x, y), this.grad(this.p[B], x - 1, y), u),
            this.lerp(this.grad(this.p[A + 1], x, y - 1), this.grad(this.p[B + 1], x - 1, y - 1), u),
            v
        );
    }
}

const perlin = new Perlin();

