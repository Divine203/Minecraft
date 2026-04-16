// -----------------------------------------------------------------------------
// controls.js
//
// Simple global key-state map used by the renderer camera.
//
// Notes:
// - We keep this as a plain <script> (not a module) so `K` is a global binding
//   that other scripts can read.
// - Opposite directions cancel each other (e.g., ArrowUp won't engage if
//   ArrowDown is currently held).
// -----------------------------------------------------------------------------

const K = {
    // Arrow keys (camera forward/back + yaw)
    r: false,
    l: false,
    u: false,
    d: false,

    // WASD + QE (look pitch + strafe + vertical move)
    W: false,
    A: false,
    S: false,
    D: false,
    Q: false,
    E: false,
};

function bindControls() {
    document.addEventListener('keydown', (e) => {
        switch (e.key) {
            // Arrow keys
            case 'ArrowUp':
                if (!K.d) K.u = true;
                break;
            case 'ArrowLeft':
                if (!K.r) K.l = true;
                break;
            case 'ArrowRight':
                if (!K.l) K.r = true;
                break;
            case 'ArrowDown':
                if (!K.u) K.d = true;
                break;

            // Movement keys
            case 'w':
                if (!K.S) K.W = true;
                break;
            case 'a':
                if (!K.D) K.A = true;
                break;
            case 's':
                if (!K.W) K.S = true;
                break;
            case 'd':
                if (!K.A) K.D = true;
                break;
            case 'q':
                if (!K.E) K.Q = true;
                break;
            case 'e':
                if (!K.Q) K.E = true;
                break;

            // Optional toggle used by earlier stages / experiments.
            case 'm':
                if (typeof is3D !== 'undefined') {
                    is3D = !is3D;
                    if (typeof refreshResolution === 'function') refreshResolution();
                }
                break;
        }
    });

    document.addEventListener('keyup', (e) => {
        switch (e.key) {
            case 'ArrowUp':
                K.u = false;
                break;
            case 'ArrowLeft':
                K.l = false;
                break;
            case 'ArrowRight':
                K.r = false;
                break;
            case 'ArrowDown':
                K.d = false;
                break;

            case 'w':
                K.W = false;
                break;
            case 'a':
                K.A = false;
                break;
            case 's':
                K.S = false;
                break;
            case 'd':
                K.D = false;
                break;
            case 'q':
                K.Q = false;
                break;
            case 'e':
                K.E = false;
                break;
        }
    });
}

bindControls();
