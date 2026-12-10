"use client";

import { usePathname } from "next/navigation";
import { useEffect, useRef } from "react";

// The moving color swirl behind every page, drawn with WebGL. It is strongest
// on the home page and quieter everywhere else so text stays easy to read.
const COLORS = {
  base: [0x8f, 0x9f, 0xcc],
  deep: [0x5d, 0x6e, 0xa6],
  ember: [0xc0, 0x60, 0x2e],
  light: [0xf2, 0xd6, 0xb4],
};

const VERT = "attribute vec2 p; void main() { gl_Position = vec4(p, 0.0, 1.0); }";

const FRAG = `
precision highp float;
uniform vec2 uRes;
uniform float uTime;
uniform vec2 uPointer;
uniform float uStir;
uniform float uStrength;
uniform vec3 uBase;
uniform vec3 uDeep;
uniform vec3 uEmber;
uniform vec3 uLight;

float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float noise(vec2 p) {
  vec2 i = floor(p), f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y);
}
float fbm(vec2 p) {
  float v = 0.0, a = 0.5;
  for (int i = 0; i < 5; i++) { v += a * noise(p); p = p * 2.03 + 11.7; a *= 0.5; }
  return v;
}

void main() {
  vec2 uv = (gl_FragCoord.xy - 0.5 * uRes) / uRes.y;
  vec2 p = uv - uPointer * vec2(0.22, 0.16);
  float r = length(p);
  float t = uTime;

  float clouds = fbm(uv * 1.4 + vec2(t * 0.025, -t * 0.018));
  vec3 col = mix(uBase, uDeep, smoothstep(0.35, 0.85, clouds) * 0.55);

  float twist = 1.25 / (r + 0.28) + t * 0.09 + uStir * 1.5;
  float a = atan(p.y, p.x) + twist + fbm(p * 2.2 + t * 0.05) * 1.6;
  float arms = pow(0.5 + 0.5 * sin(a * 2.0), 3.0);
  float ember = clamp(arms * exp(-r * 2.1) * 1.25 + exp(-r * r * 9.0) * 0.55, 0.0, 1.0) * uStrength;
  col = mix(col, uEmber, ember * 0.85);

  float ribbon = pow(0.5 + 0.5 * sin(a * 2.0 + 1.9), 14.0) * exp(-r * 3.2);
  col = mix(col, uLight, clamp(ribbon * 1.4 * uStrength, 0.0, 0.8));

  col += (hash(gl_FragCoord.xy + fract(t) * 91.0) - 0.5) * 0.09;
  gl_FragColor = vec4(col, 1.0);
}
`;

export default function SwirlField() {
  const pathname = usePathname() ?? "/";
  const strength =
    pathname === "/" || pathname.startsWith("/sign-in") || pathname.startsWith("/sign-up")
      ? 1
      : pathname.startsWith("/dashboard")
        ? 0.2
        : 0.4;
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const strengthRef = useRef(strength);

  useEffect(() => {
    strengthRef.current = strength;
  }, [strength]);

  useEffect(() => {
    const canvas = canvasRef.current;
    const gl = canvas?.getContext("webgl", { antialias: false, premultipliedAlpha: false });
    if (!canvas || !gl) return; // the CSS gradient behind the canvas stays as the fallback

    const compile = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      return s;
    };
    const program = gl.createProgram()!;
    gl.attachShader(program, compile(gl.VERTEX_SHADER, VERT));
    gl.attachShader(program, compile(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(program);
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return;
    gl.useProgram(program);

    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(program, "p");
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    const u = (name: string) => gl.getUniformLocation(program, name);
    const uRes = u("uRes"), uTime = u("uTime"), uPointer = u("uPointer"), uStir = u("uStir"), uStrength = u("uStrength");
    for (const [key, rgb] of Object.entries(COLORS)) {
      gl.uniform3f(u(`u${key[0].toUpperCase()}${key.slice(1)}`), rgb[0] / 255, rgb[1] / 255, rgb[2] / 255);
    }

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      canvas.width = Math.round(window.innerWidth * dpr);
      canvas.height = Math.round(window.innerHeight * dpr);
      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.uniform2f(uRes, canvas.width, canvas.height);
    };
    resize();
    window.addEventListener("resize", resize);

    // The swirl leans toward the pointer and twists harder when it moves fast.
    const target = { x: 0.25, y: 0.1 };
    const pointer = { x: 0.25, y: 0.1 };
    let stir = 0;
    let shown = 1;
    const move = (e: PointerEvent) => {
      const x = (e.clientX / window.innerWidth) * 2 - 1;
      const y = -((e.clientY / window.innerHeight) * 2 - 1);
      stir = Math.min(stir + Math.hypot(x - target.x, y - target.y) * 0.6, 1.2);
      target.x = x;
      target.y = y;
    };
    window.addEventListener("pointermove", move, { passive: true });

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const start = performance.now();
    let frame = 0;
    let phase = 0;
    let last = start;
    const draw = (now: number) => {
      const dt = Math.min((now - last) / 1000, 0.05);
      last = now;
      pointer.x += (target.x - pointer.x) * 0.035;
      pointer.y += (target.y - pointer.y) * 0.035;
      stir *= 0.97;
      phase += stir * dt * 2;
      shown += (strengthRef.current - shown) * 0.05;
      gl.uniform1f(uTime, 14 + (now - start) / 1000);
      gl.uniform2f(uPointer, pointer.x, pointer.y);
      gl.uniform1f(uStir, phase);
      gl.uniform1f(uStrength, shown);
      gl.drawArrays(gl.TRIANGLES, 0, 3);
      if (!reduce) frame = requestAnimationFrame(draw);
    };
    shown = strengthRef.current;
    frame = requestAnimationFrame(draw);
    canvas.dataset.ready = "true";

    // Stop drawing while the tab is in the background.
    const visibility = () => {
      cancelAnimationFrame(frame);
      if (!document.hidden && !reduce) {
        last = performance.now();
        frame = requestAnimationFrame(draw);
      }
    };
    document.addEventListener("visibilitychange", visibility);

    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", resize);
      window.removeEventListener("pointermove", move);
      document.removeEventListener("visibilitychange", visibility);
    };
  }, []);

  return (
    <div className="swirl" aria-hidden>
      <canvas ref={canvasRef} />
    </div>
  );
}
