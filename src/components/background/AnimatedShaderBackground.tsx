import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useTheme } from "../../context/ThemeContext";

const VERTEX_SHADER = `
precision highp float;

attribute vec3 position;

void main() {
  gl_Position = vec4(position, 1.0);
}
`;

const FRAGMENT_SHADER = `
precision highp float;

uniform vec2 resolution;
uniform float time;
uniform float xScale;
uniform float yScale;
uniform float distortion;
uniform float isLight;

void main() {
  vec2 p = (gl_FragCoord.xy * 2.0 - resolution) / min(resolution.x, resolution.y);

  float d = length(p) * distortion;
  float rx = p.x * (1.0 + d);
  float gx = p.x;
  float bx = p.x * (1.0 - d);

  float waveR = 0.018 / max(abs(p.y + sin((rx + time) * xScale) * yScale), 0.008);
  float waveG = 0.018 / max(abs(p.y + sin((gx + time) * xScale) * yScale), 0.008);
  float waveB = 0.018 / max(abs(p.y + sin((bx + time) * xScale) * yScale), 0.008);

  float secondaryWave = 0.012 / max(
    abs(p.y - 0.14 + cos((gx * 0.85 - time * 0.72) * xScale) * (yScale * 0.65)),
    0.01
  );

  // Dark theme: deep institutional obsidian with restrained royal/cyan filaments
  vec3 darkBase = mix(
    vec3(0.016, 0.027, 0.075),
    vec3(0.032, 0.059, 0.145),
    clamp(0.5 - p.y * 0.35 + length(p) * 0.12, 0.0, 1.0)
  );
  vec3 darkRibbon = vec3(
    waveR * 0.11 + secondaryWave * 0.06,
    waveG * 0.24 + secondaryWave * 0.14,
    waveB * 0.56 + secondaryWave * 0.32
  );
  vec3 darkColor = darkBase + clamp(darkRibbon, 0.0, 0.38);

  // Light theme: archival pearl-slate with subtle translucent sky-blue waves
  vec3 lightBase = mix(
    vec3(0.973, 0.980, 0.988),
    vec3(0.930, 0.960, 0.996),
    clamp(0.5 - p.y * 0.35, 0.0, 1.0)
  );
  vec3 lightTint = vec3(
    waveR * 0.10 + secondaryWave * 0.06,
    waveG * 0.07 + secondaryWave * 0.04,
    waveB * 0.015
  );
  vec3 lightColor = clamp(lightBase - clamp(lightTint, 0.0, 0.11), 0.84, 0.99);

  vec3 finalColor = mix(darkColor, lightColor, isLight);
  gl_FragColor = vec4(finalColor, 1.0);
}
`;

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement("canvas");
    const gl =
      (probe.getContext("webgl2") as WebGL2RenderingContext | null) ||
      (probe.getContext("webgl") as WebGLRenderingContext | null);
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function AnimatedShaderBackground() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const { theme } = useTheme();
  const targetLightRef = useRef<number>(theme === "light" ? 1 : 0);
  const [webglAvailable, setWebglAvailable] = useState(true);

  useEffect(() => {
    targetLightRef.current = theme === "light" ? 1 : 0;
  }, [theme]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const motionQuery = window.matchMedia("(prefers-reduced-motion: reduce)");
    let prefersReducedMotion = motionQuery.matches;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglAvailable(false);
      return;
    }

    const canvas = renderer.domElement;
    canvas.id = "webgl-canvas";
    canvas.className = "block h-full w-full pointer-events-none";
    canvas.setAttribute("aria-hidden", "true");

    const getDpr = () =>
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);

    const width = window.innerWidth;
    const height = window.innerHeight;
    const dpr = getDpr();

    renderer.setPixelRatio(dpr);
    renderer.setSize(width, height, false);
    container.appendChild(canvas);

    const scene = new THREE.Scene();
    const camera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);

    const geometry = new THREE.PlaneGeometry(2, 2);
    const uniforms = {
      resolution: { value: new THREE.Vector2(width * dpr, height * dpr) },
      time: { value: 0 },
      xScale: { value: 0.95 },
      yScale: { value: 0.44 },
      distortion: { value: 0.042 },
      isLight: { value: targetLightRef.current },
    };

    const material = new THREE.RawShaderMaterial({
      uniforms,
      vertexShader: VERTEX_SHADER,
      fragmentShader: FRAGMENT_SHADER,
      depthTest: false,
      depthWrite: false,
    });

    const mesh = new THREE.Mesh(geometry, material);
    scene.add(mesh);

    let frameId = 0;
    let disposed = false;
    let lastTimestamp = performance.now();

    const handleResize = () => {
      if (!renderer || disposed) return;
      const w = window.innerWidth;
      const h = window.innerHeight;
      const nextDpr = getDpr();
      renderer.setPixelRatio(nextDpr);
      renderer.setSize(w, h, false);
      uniforms.resolution.value.set(w * nextDpr, h * nextDpr);
      if (prefersReducedMotion) {
        renderer.render(scene, camera);
      }
    };

    const afterDraw = (cb: () => void) => {
      if (!renderer || disposed) return;
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync === "function") {
        const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
        gl.flush();
        const poll = () => {
          if (disposed) {
            if (sync) gl.deleteSync(sync);
            return;
          }
          const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
          if (state === gl.UNSIGNALED) {
            frameId = window.setTimeout(poll, 5);
          } else {
            if (sync) gl.deleteSync(sync);
            frameId = window.setTimeout(cb, 80);
          }
        };
        frameId = window.setTimeout(poll, 5);
      } else {
        frameId = window.setTimeout(cb, 80);
      }
    };

    const tick = (now?: number) => {
      if (!renderer || disposed) return;
      const current = typeof now === "number" ? now : performance.now();
      const delta = Math.min((current - lastTimestamp) / 1000, 0.1);
      lastTimestamp = current;

      if (!prefersReducedMotion) {
        uniforms.time.value += delta * 0.32;
      }

      // Smoothly transition shader palette on theme switch without recreating WebGL context
      const targetLight = targetLightRef.current;
      const diff = targetLight - uniforms.isLight.value;
      uniforms.isLight.value =
        Math.abs(diff) < 0.005 ? targetLight : uniforms.isLight.value + diff * 0.15;

      renderer.render(scene, camera);

      if (prefersReducedMotion && Math.abs(targetLight - uniforms.isLight.value) < 0.005) {
        return;
      }

      if (isSoftwareGl) {
        afterDraw(() => tick());
      } else {
        frameId = window.requestAnimationFrame(tick);
      }
    };

    const handleMotionChange = (e: MediaQueryListEvent) => {
      prefersReducedMotion = e.matches;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      if (prefersReducedMotion) {
        uniforms.isLight.value = targetLightRef.current;
        renderer?.render(scene, camera);
      } else {
        lastTimestamp = performance.now();
        tick(lastTimestamp);
      }
    };

    window.addEventListener("resize", handleResize);
    motionQuery.addEventListener("change", handleMotionChange);

    tick(lastTimestamp);

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener("resize", handleResize);
      motionQuery.removeEventListener("change", handleMotionChange);
      scene.remove(mesh);
      geometry.dispose();
      material.dispose();
      renderer?.dispose();
      if (canvas.parentNode === container) {
        container.removeChild(canvas);
      }
    };
  }, []);

  if (!webglAvailable) {
    return (
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-0 z-0 bg-gradient-to-br from-[#F8FAFC] via-[#EFF6FF] to-[#DBEAFE] dark:from-[#040712] dark:via-[#071026] dark:to-[#0A1636]"
      />
    );
  }

  return (
    <div
      ref={mountRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#F8FAFC] dark:bg-[#050814]"
    />
  );
}
