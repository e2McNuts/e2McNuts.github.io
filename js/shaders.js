const vsSource = `
    attribute vec2 a_position;
    varying vec2 v_coords;
    void main() {
        v_coords = a_position;
        gl_Position = vec4(a_position, 0.0, 1.0);
    }
`;

const fsSource = `
    precision highp float;
    uniform sampler2D u_texture;
    uniform mat4 u_invViewProj;
    varying vec2 v_coords;
    void main() {
        vec4 farPos = u_invViewProj * vec4(v_coords, 1.0, 1.0);
        vec3 dir = normalize(farPos.xyz / farPos.w);
        float lon = atan(dir.z, dir.x);
        float lat = acos(dir.y);
        vec2 uv = vec2(0.5 + lon / 6.2831853, lat / 3.1415926);
        gl_FragColor = texture2D(u_texture, uv);
    }
`;