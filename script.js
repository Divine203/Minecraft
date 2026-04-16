const camera = new Camera(0, 0, 20);
camera.pitch = 20;
rebuildRayTables();

let lastTime = 0;
let fps = 0;

function writeUI() {
    hud.textContent =
        `FPS: ${fps}\n` +
        `X: ${Math.round(camera.x)} Y: ${Math.round(camera.y)} Z: ${Math.round(camera.z)}\n` +
        `Yaw: ${Math.round(camera.angle)} Pitch: ${Math.round(camera.pitch)}\n` +
        `Height chunks cached: ${heightCache.chunkCount}`;
}

function engine(currentTime) {
    const dt = currentTime - lastTime;
    lastTime = currentTime;
    if (dt > 0) fps = (1000 / dt) | 0;

    camera.movement();
    renderFrame();

    bctx.putImageData(imageData, 0, 0);
    ctx.clearRect(0, 0, c.width, c.height);
    ctx.drawImage(buffer, 0, 0, W * SCALE, H * SCALE);
    writeUI();

    requestAnimationFrame(engine);
}

// Load textures first, then start the animation loop.
Promise.all([
    loadTexturePixels('resource/top-grass.png', 'top'),
    loadTexturePixels('resource/side-grass.png', 'side'),
    loadTexturePixels('resource/bottom-grass.png', 'bottom'),
])
    .then(() => requestAnimationFrame(engine))
    .catch((err) => {
        hud.textContent = err?.message || String(err);
        throw err;
    });

function refreshResolution() {
    rebuildRayTables();
}
