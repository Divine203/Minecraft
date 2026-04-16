// -----------------------------------------------------------------------------
// camera.js
//
// Camera movement + viewing parameters.
// Depends on:
// - Global key state `K` from `controls.js`
// - Math helpers `DEG2RAD` from `js/setup.js`
// -----------------------------------------------------------------------------

class Camera {
    constructor(x, y, z) {
        this.x = x;
        this.y = y;
        this.z = z;

        // Units are in "blocks" (voxel units), not pixels.
        this.speed = 0.15;
        this.zSpeed = 0.2;
        this.rotSpeed = 2.5;

        this.angle = 90; // yaw (deg)
        this.pitch = 0; // pitch (deg). Positive looks down.
        this.FOV = 90;
    }

    movement() {
        // Controls:
        // - W/S: look up/down (pitch)
        // - Arrow keys (u/d/l/r): forward/back + yaw
        // - A/D: strafe
        // - Q/E: move down/up
        if (K.W) this.pitch -= 1;
        if (K.S) this.pitch += 1;

        const yaw = this.angle * DEG2RAD;
        const dx = Math.sin(yaw) * this.speed;
        const dy = -Math.cos(yaw) * this.speed;

        if (K.u) {
            this.x += dx;
            this.y += dy;
        } else if (K.d) {
            this.x -= dx;
            this.y -= dy;
        }

        if (K.l) {
            this.angle -= this.rotSpeed;
            if (this.angle < 0) this.angle += 360;
        } else if (K.r) {
            this.angle += this.rotSpeed;
            if (this.angle >= 360) this.angle -= 360;
        }

        if (K.E) this.z += this.zSpeed;
        if (K.Q) this.z -= this.zSpeed;

        if (K.A) {
            this.x += dy;
            this.y -= dx;
        }
        if (K.D) {
            this.x -= dy;
            this.y += dx;
        }
    }
}

