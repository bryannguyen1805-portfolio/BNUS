import type { FilmPreset } from './filmPresets';

const VERTEX_SHADER = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = aPos * 0.5 + 0.5;
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAGMENT_SHADER = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uRes, uCrop;
uniform float uMirror, uTime, uScale, uStrength, uGrainMul;
uniform float uExp, uCon, uSat, uFade, uGrain, uGSize, uVig, uHal, uBlur, uBW;
uniform vec3 uShadow, uHigh, uGain;

float hash(vec2 p) {
  vec3 q = fract(vec3(p.xyx) * 0.1031);
  q += dot(q, q.yzx + 33.33);
  return fract((q.x + q.y) * q.z);
}
float luma(vec3 c) { return dot(c, vec3(0.299, 0.587, 0.114)); }
vec3 samp(vec2 uv) {
  uv.x = mix(uv.x, 1.0 - uv.x, uMirror);
  return texture2D(uTex, (uv - 0.5) * uCrop + 0.5).rgb;
}

void main() {
  vec3 src = samp(vUv);
  if (uStrength <= 0.0) {
    gl_FragColor = vec4(src, 1.0);
    return;
  }
  vec3 c = src * pow(2.0, uExp);

  if (uBlur > 0.0) {
    vec2 q = vUv - 0.5;
    q.x *= uRes.x / max(uRes.y, 1.0);
    float radius = uBlur * smoothstep(0.12, 0.75, length(q)) * 0.035;
    if (radius > 0.0005) {
      vec3 acc = vec3(0.0);
      float total = 0.0;
      for (int i = 0; i < 12; i++) {
        float a = 2.39996 * float(i);
        float r = sqrt((float(i) + 0.5) / 12.0) * radius;
        vec3 s = samp(vUv + vec2(cos(a) * uRes.y / max(uRes.x, 1.0), sin(a)) * r);
        float w = 1.0 + 4.0 * pow(luma(s), 4.0);
        acc += s * w;
        total += w;
      }
      c = acc / total;
    }
  }

  if (uHal > 0.0) {
    vec3 h = vec3(0.0);
    float k = uRes.y / max(uRes.x, 1.0);
    for (int i = 0; i < 12; i++) {
      float a = 0.5235988 * float(i);
      vec2 o = vec2(cos(a) * k, sin(a)) * 0.012;
      h += max(samp(vUv + o) - 0.6, 0.0) + max(samp(vUv + o * 2.4) - 0.6, 0.0) * 0.6;
    }
    c += vec3(1.0, 0.35, 0.12) * luma(h / 12.0) * uHal * 2.4;
  }

  c *= uGain;
  float l = luma(c);
  c = mix(vec3(l), c, uSat);
  c = mix(c, vec3(luma(c)), uBW);
  c = (c - 0.5) * uCon + 0.5;
  l = luma(c);
  c += (uShadow * (1.0 - smoothstep(0.0, 0.6, l)) + uHigh * smoothstep(0.4, 1.0, l)) * 0.5;
  c = c * (1.0 - uFade) + uFade * 0.07;

  vec2 gp = floor(vUv * uRes / max(uScale * uGSize, 0.5));
  float t = floor(uTime * 24.0);
  float ng = hash(gp + t * 17.13) + hash(gp * 1.7 + t * 31.7 + 7.0) - 1.0;
  float amt = uGrain * uGrainMul * (0.35 + 0.65 * (1.0 - abs(luma(c) - 0.5) * 2.0));
  vec3 cn = vec3(hash(gp + t + 1.0), hash(gp + t + 2.0), hash(gp + t + 3.0)) - 0.5;
  c += vec3(ng) * amt * 0.25 + cn * amt * 0.08;

  c *= 1.0 - uVig * 0.8 * smoothstep(0.25, 0.85, length((vUv - 0.5) * 1.25));

  gl_FragColor = vec4(clamp(mix(src, c, uStrength), 0.0, 1.0), 1.0);
}`;

export interface FilmRenderOptions {
  preset: FilmPreset;
  strength: number; // 0..1
  grainEnabled: boolean;
  mirror: boolean;
  timeSec?: number;
}

export interface FilmRenderer {
  render: (
    source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
    sourceWidth: number,
    sourceHeight: number,
    options: FilmRenderOptions
  ) => void;
  destroy: () => void;
}

function compileShader(gl: WebGLRenderingContext, type: number, source: string): WebGLShader | null {
  const shader = gl.createShader(type);
  if (!shader) return null;
  gl.shaderSource(shader, source);
  gl.compileShader(shader);
  if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) {
    gl.deleteShader(shader);
    return null;
  }
  return shader;
}

export function createFilmRenderer(canvas: HTMLCanvasElement): FilmRenderer | null {
  const gl = canvas.getContext('webgl', {
    preserveDrawingBuffer: true,
    antialias: false,
    alpha: false,
  });
  if (!gl) return null;

  const vs = compileShader(gl, gl.VERTEX_SHADER, VERTEX_SHADER);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, FRAGMENT_SHADER);
  if (!vs || !fs) return null;

  const program = gl.createProgram();
  if (!program) return null;
  gl.attachShader(program, vs);
  gl.attachShader(program, fs);
  gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) {
    gl.deleteProgram(program);
    return null;
  }

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);

  const aPos = gl.getAttribLocation(program, 'aPos');
  gl.enableVertexAttribArray(aPos);
  gl.vertexAttribPointer(aPos, 2, gl.FLOAT, false, 0, 0);

  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);

  const loc = (name: string) => gl.getUniformLocation(program, name);

  return {
    render(source, sourceWidth, sourceHeight, options) {
      if (!sourceWidth || !sourceHeight || !canvas.width || !canvas.height) return;

      gl.viewport(0, 0, canvas.width, canvas.height);
      gl.useProgram(program);

      gl.activeTexture(gl.TEXTURE0);
      gl.bindTexture(gl.TEXTURE_2D, tex);
      gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, 1);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, source);

      const srcAspect = sourceWidth / sourceHeight;
      const dstAspect = canvas.width / canvas.height;
      const cropX = srcAspect > dstAspect ? dstAspect / srcAspect : 1.0;
      const cropY = srcAspect > dstAspect ? 1.0 : srcAspect / dstAspect;

      const { preset, strength, grainEnabled, mirror, timeSec = 0 } = options;
      gl.uniform1i(loc('uTex'), 0);
      gl.uniform2f(loc('uRes'), canvas.width, canvas.height);
      gl.uniform2f(loc('uCrop'), cropX, cropY);
      gl.uniform1f(loc('uMirror'), mirror ? 1.0 : 0.0);
      gl.uniform1f(loc('uTime'), timeSec);
      gl.uniform1f(loc('uScale'), Math.max(1.0, canvas.width / 420));
      gl.uniform1f(loc('uStrength'), strength);
      gl.uniform1f(loc('uGrainMul'), grainEnabled ? 1.0 : 0.0);
      gl.uniform1f(loc('uExp'), preset.exp);
      gl.uniform1f(loc('uCon'), preset.con);
      gl.uniform1f(loc('uSat'), preset.sat);
      gl.uniform1f(loc('uFade'), preset.fade);
      gl.uniform1f(loc('uGrain'), preset.grain);
      gl.uniform1f(loc('uGSize'), preset.gsize);
      gl.uniform1f(loc('uVig'), preset.vig);
      gl.uniform1f(loc('uHal'), preset.hal);
      gl.uniform1f(loc('uBlur'), preset.blur ?? 0);
      gl.uniform1f(loc('uBW'), preset.bw);
      gl.uniform3fv(loc('uGain'), preset.gain);
      gl.uniform3fv(loc('uShadow'), preset.shadow);
      gl.uniform3fv(loc('uHigh'), preset.high);

      gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
    },
    destroy() {
      gl.deleteTexture(tex);
      gl.deleteBuffer(buffer);
      gl.deleteProgram(program);
      gl.deleteShader(vs);
      gl.deleteShader(fs);
    },
  };
}

export function renderFilmCaptureDataUrl(
  source: HTMLVideoElement | HTMLImageElement | HTMLCanvasElement,
  sourceWidth: number,
  sourceHeight: number,
  targetWidth: number,
  targetHeight: number,
  options: FilmRenderOptions & { dateStamp?: boolean }
): string {
  const glCanvas = document.createElement('canvas');
  glCanvas.width = targetWidth;
  glCanvas.height = targetHeight;

  const renderer = createFilmRenderer(glCanvas);
  if (renderer) {
    renderer.render(source, sourceWidth, sourceHeight, options);
    renderer.destroy();
  } else {
    const ctx = glCanvas.getContext('2d');
    if (ctx) {
      if (options.mirror) {
        ctx.translate(targetWidth, 0);
        ctx.scale(-1, 1);
      }
      ctx.drawImage(source, 0, 0, targetWidth, targetHeight);
    }
  }

  if (!options.dateStamp) {
    return glCanvas.toDataURL('image/jpeg', 0.9);
  }

  const out = document.createElement('canvas');
  out.width = targetWidth;
  out.height = targetHeight;
  const ctx = out.getContext('2d');
  if (!ctx) return glCanvas.toDataURL('image/jpeg', 0.9);
  ctx.drawImage(glCanvas, 0, 0);

  const now = new Date();
  const yy = String(now.getFullYear()).slice(-2);
  const mm = String(now.getMonth() + 1).padStart(2, '0');
  const dd = String(now.getDate()).padStart(2, '0');
  const stamp = `'${yy}  ${mm}  ${dd}`;
  const fontSize = Math.max(18, Math.round(targetWidth * 0.036));
  ctx.font = `700 ${fontSize}px "Courier New", monospace`;
  ctx.textAlign = 'right';
  ctx.textBaseline = 'bottom';
  ctx.shadowColor = 'rgba(255, 92, 0, 0.85)';
  ctx.shadowBlur = Math.round(fontSize * 0.35);
  ctx.fillStyle = '#ff7b24';
  ctx.fillText(stamp, targetWidth - Math.round(targetWidth * 0.055), targetHeight - Math.round(targetHeight * 0.045));

  return out.toDataURL('image/jpeg', 0.9);
}
