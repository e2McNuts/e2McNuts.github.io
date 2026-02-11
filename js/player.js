let gl, program, video, texture, canvas;
let yaw = 0, pitch = 0, fov = Math.PI / 3;
let isDragging = false, lastDist = 0;

// Diese Funktion wird von Flutter aufgerufen
window.initThreeSixty = function(containerId, videoPath) {
    const container = document.getElementById(containerId);
    if (!container) return;

    // Erstelle Elemente dynamisch
    container.innerHTML = `
        <canvas id="glCanvas" style="width:100%; height:100%; display:block;"></canvas>
        <video id="video360" loop muted playsinline style="display:none;">
            <source src="${videoPath}" type="video/mp4">
        </video>
    `;

    canvas = container.querySelector('#glCanvas');
    video = container.querySelector('#video360');
    gl = canvas.getContext('webgl');

    if (!gl) return console.error("WebGL nicht verfügbar");

    // Shader Setup
    const vs = gl.createShader(gl.VERTEX_SHADER);
    gl.shaderSource(vs, vsSource); gl.compileShader(vs);
    const fs = gl.createShader(gl.FRAGMENT_SHADER);
    gl.shaderSource(fs, fsSource); gl.compileShader(fs);

    program = gl.createProgram();
    gl.attachShader(program, vs); gl.attachShader(program, fs);
    gl.linkProgram(program); gl.useProgram(program);

    // Geometrie
    const buffer = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, 1,1]), gl.STATIC_DRAW);
    const posLoc = gl.getAttribLocation(program, "a_position");
    gl.enableVertexAttribArray(posLoc);
    gl.vertexAttribPointer(posLoc, 2, gl.FLOAT, false, 0, 0);

    // Textur
    texture = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, texture);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

    setupControls();
    video.play();
    requestAnimationFrame(render);
};

function render() {
    if (!canvas || !gl) return;
    if (canvas.width !== canvas.clientWidth || canvas.height !== canvas.clientHeight) {
        canvas.width = canvas.clientWidth; canvas.height = canvas.clientHeight;
        gl.viewport(0, 0, canvas.width, canvas.height);
    }
    if (video.readyState >= 2) {
        gl.bindTexture(gl.TEXTURE_2D, texture);
        gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, video);
    }
    const proj = mat4.create();
    mat4.perspective(proj, fov, canvas.width / canvas.height, 0.1, 100);
    const view = mat4.create();
    mat4.rotateX(view, view, pitch);
    mat4.rotateY(view, view, yaw);
    const inv = mat4.create();
    mat4.multiply(inv, proj, view);
    if (mat4.invert(inv, inv)) {
        gl.uniformMatrix4fv(gl.getUniformLocation(program, "u_invViewProj"), false, inv);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    }
    requestAnimationFrame(render);
}

function setupControls() {
    canvas.onpointerdown = e => { isDragging = true; canvas.setPointerCapture(e.pointerId); };
    canvas.onpointerup = () => isDragging = false;
    canvas.onpointermove = e => {
        if (!isDragging || lastDist > 0) return;
        yaw += e.movementX * 0.003;
        pitch = Math.max(-1.5, Math.min(1.5, pitch + e.movementY * 0.003));
    };
    // Exponieren der Zoom-Funktion für Flutter
    window.setFov = (value) => { fov = value; };
}