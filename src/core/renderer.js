// Renderer, quality presets, exposure and the final image grade.
import * as THREE from 'three';
import { hookShadows } from '../world/materials.js';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

/* phone to medium draw straight to the screen: the grade sits inside the materials and the card smooths the edges itself. high and ultra add the effects chain. */
export const PRESETS = {
  phone: { view: 95, people: 26, temple: 'lo', templeNear: 0, dpr: 1.5, staticShadow: 1024, liveShadow: 256, trees: 40, treeNear: 10, bushes: 40, grass: 0, grassR: 10, post: false, msaa: 0, lod: 3.5, crowd: 5, tex: 512, lamps: 2, taps: 1, aniso: 2 },
  low: { view: 125, people: 42, temple: 'lo', templeNear: 0, dpr: 1.25, staticShadow: 1536, liveShadow: 512, trees: 70, treeNear: 14, bushes: 80, grass: 700, grassR: 15, post: false, msaa: 0, lod: 4.5, crowd: 6, tex: 512, lamps: 2, taps: 4, aniso: 2 },
  medium: { view: 165, people: 65, temple: 'lo', templeNear: 0, dpr: 1.5, staticShadow: 2048, liveShadow: 1024, trees: 100, treeNear: 24, bushes: 160, grass: 1800, grassR: 23, post: false, msaa: 0, lod: 6.5, crowd: 8, tex: 1024, lamps: 3, taps: 4, aniso: 4 },
  high: { view: 230, people: 110, templeNear: 40, dpr: 1.75, staticShadow: 3072, liveShadow: 1024, trees: 140, treeNear: 45, bushes: 300, grass: 4200, grassR: 34, post: true, msaa: 2, lod: 13, crowd: 12, lamps: 4, taps: 4, aniso: 8 },
  ultra: { view: 330, people: 190, templeNear: 120, dpr: 2, staticShadow: 4096, liveShadow: 2048, trees: 210, treeNear: 95, bushes: 480, grass: 9500, grassR: 50, post: true, msaa: 4, lod: 26, crowd: 12, ao: true, lamps: 4, taps: 4, aniso: 8 },
};
/** what this computer can do. It is measured, because names of graphics cards say little: how long a small, texture-heavy picture takes to draw */
export const MACHINE = { software: false, ms: 0, gpu: '' };
export function recommendPreset() {
  const touch = matchMedia('(pointer: coarse)').matches; let ms = 60;
  try {
    const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('webgl2', { antialias: false, powerPreference: 'high-performance' }), e = g.getExtension('WEBGL_debug_renderer_info'); MACHINE.gpu = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : g.getParameter(g.RENDERER); MACHINE.software = /swiftshader|llvmpipe|software|basic render/i.test(MACHINE.gpu);
    if (!MACHINE.software) {
      const sh = (k, s) => { const o = g.createShader(k); g.shaderSource(o, s); g.compileShader(o); return o; }, p = g.createProgram(); g.attachShader(p, sh(g.VERTEX_SHADER, '#version 300 es\nvoid main() { vec2 p = vec2( gl_VertexID & 1, gl_VertexID >> 1 ) * 4. - 1.; gl_Position = vec4( p, 0., 1. ); }')); g.attachShader(p, sh(g.FRAGMENT_SHADER, '#version 300 es\nprecision highp float; uniform sampler2D t; uniform float k; out vec4 o; void main() { vec2 p = gl_FragCoord.xy * .0021; vec4 c = vec4( 0. ); for ( float i = 0.; i < 16.; i ++ ) c += texture( t, p * ( 1. + i * .13 ) + c.xy * .01 + k ); o = c / 16.; }')); g.linkProgram(p); g.useProgram(p);
      const d = new Uint8Array(1024 * 1024 * 4); for (let i = 0; i < d.length; i += 7) d[i] = i * 31 & 255; g.bindTexture(g.TEXTURE_2D, g.createTexture()); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA8, 1024, 1024, 0, g.RGBA, g.UNSIGNED_BYTE, d); g.generateMipmap(g.TEXTURE_2D);
      const u = g.getUniformLocation(p, 'k'), px = new Uint8Array(4), go = n => { const t = performance.now(); for (let i = 0; i < n; i++) { g.uniform1f(u, i * .01); g.drawArrays(g.TRIANGLES, 0, 3); } g.readPixels(0, 0, 1, 1, g.RGBA, g.UNSIGNED_BYTE, px); return performance.now() - t; };
      go(2); let n = 4, t = go(n); while (t < 14 && n < 512) { n *= 2; t = go(n); } ms = Math.min(t, go(n)) / n * 32; // for 134 million reads, about two pictures of the game
    }
    g.getExtension('WEBGL_lose_context')?.loseContext();
  } catch { /* the careful choice below is safe */ }
  MACHINE.ms = Math.round(ms * 10) / 10;
  if (MACHINE.software || ms > 70) return 'phone';
  if (touch) return ms < 9 ? 'low' : 'phone';
  return ms > 24 ? 'low' : ms > 5 ? 'medium' : 'high';
}

const GRADE = { uniforms: { tDiffuse: { value: null }, uHurt: { value: 0 }, uFade: { value: 0 }, uTime: { value: 0 }, uPx: { value: new THREE.Vector2(.001, .001) } }, vertexShader: 'varying vec2 u; void main() { u = uv; gl_Position = vec4( position.xy, 0., 1. ); }',
  fragmentShader: /* glsl */`uniform sampler2D tDiffuse; uniform float uHurt, uFade, uTime; uniform vec2 uPx; varying vec2 u;
    void main() { vec3 c = texture2D( tDiffuse, u ).rgb, n4 = ( min( texture2D( tDiffuse, u + vec2( uPx.x, 0. ) ).rgb, 4. ) + min( texture2D( tDiffuse, u - vec2( uPx.x, 0. ) ).rgb, 4. ) + min( texture2D( tDiffuse, u + vec2( 0., uPx.y ) ).rgb, 4. ) + min( texture2D( tDiffuse, u - vec2( 0., uPx.y ) ).rgb, 4. ) ) * .25;
      if ( max( c.r, c.g ) < 3. ) { vec3 e = ( c - n4 ) / ( .25 + n4 ); c = max( c + clamp( e, -.35, .35 ) * n4 * .55, 0. ); }
      #include <tonemapping_pars_fragment>
      gl_FragColor = vec4( c, 1. );
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      c = gl_FragColor.rgb; float l = dot( c, vec3( .3, .59, .11 ) );
      c = mix( c, c * c * ( 3. - 2. * c ), .32 ); c = mix( vec3( l ), c, 1.07 ); c += mix( vec3( -.006, .0, .014 ), vec3( .016, .006, -.012 ), l );
      vec2 v = u - .5; float vg = smoothstep( .38, .95, length( v * vec2( 1.05, 1. ) ) ); c *= 1. - vg * .42;
      c = mix( c, vec3( .42, .03, .01 ), uHurt * smoothstep( .25, .75, length( v ) ) * .55 );
      c += ( fract( sin( dot( u * 900. + uTime, vec2( 12.98, 78.23 ) ) ) * 43758.5 ) - .5 ) * .014;
      gl_FragColor = vec4( c * ( 1. - uFade ), 1. ); }` };

export class Renderer {
  constructor(canvasParent, settings) {
    this.settings = settings; this.q = PRESETS[settings.quality]; this.exposure = 1;
    const r = this.r = new THREE.WebGLRenderer({ antialias: !this.q.post, powerPreference: 'high-performance', stencil: false });
    r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = THREE.PCFShadowMap; hookShadows(r); r.info.autoReset = false;
    canvasParent.prepend(r.domElement); r.domElement.addEventListener('webglcontextlost', () => { this.gone = true; this.onLost?.(true); }); r.domElement.addEventListener('webglcontextrestored', () => { hookShadows(r); this.gone = false; this.onLost?.(false); });
    this.camera = new THREE.PerspectiveCamera(55, 1, .08, 420);
    this.scale = Math.min(1, Math.max(.35, settings.adaptive ? settings.fit ?? 1 : 1)); this.times = []; this.sum = 0; this.top = 1;
    addEventListener('resize', () => this.resize());
  }
  setScene(scene) {
    this.scene = scene;
    if (this.q.post) {
      const rt = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, samples: this.q.msaa });
      this.composer = new EffectComposer(this.r, rt); this.composer.addPass(new RenderPass(scene, this.camera));
      if (this.q.ao) { const a = this.gtao = new GTAOPass(scene, this.camera, 4, 4); a.updateGtaoMaterial({ radius: .55, distanceExponent: 1.4, thickness: 1.2, scale: 1.25, samples: 14 }); a.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 14 }); a.blendIntensity = .85; this.composer.addPass(a); }
      this.bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), .22, .7, 1.05); this.composer.addPass(this.bloom);
      const g = structuredClone({ v: 0 }) && { ...GRADE, fragmentShader: GRADE.fragmentShader.replace('#include <tonemapping_pars_fragment>', '') };
      this.grade = new ShaderPass(g); this.grade.renderToScreen = true; this.composer.addPass(this.grade);
    }
    this.resize();
  }
  resize() {
    const w = innerWidth, h = innerHeight, d = Math.min(devicePixelRatio || 1, this.q.dpr) * (this.settings.scale ?? 1) * this.scale;
    this.r.setPixelRatio(d); this.r.setSize(w, h); this.composer?.setPixelRatio(d); this.composer?.setSize(w, h); this.grade?.uniforms.uPx.value.set(1 / (w * d), 1 / (h * d));
    this.camera.aspect = w / h; this.camera.updateProjectionMatrix();
  }
  /** watch the last half second: too slow and the picture gets coarser at once, by as much as is needed; quick for a while and it gets finer again */
  adapt(dt) {
    if (!this.settings.adaptive) return; if (dt > .5) { const again = this.long; this.long = true; if (!again) return; dt = .5; } else this.long = false; // one long gap is a pause, two are a slow machine
    this.times.push(dt); this.sum += dt; if (this.sum < .6 || this.times.length < 6 && this.sum < 1.4) return; const least = MACHINE.software ? .35 : .5;
    const goal = 1 / (+this.settings.cap.slice(3) || 60), t = this.times.sort((a, b) => a - b)[this.times.length >> 1], late = t / goal; this.times = []; this.sum = 0; let n = this.scale;
    if (late > 1.22) { this.top = Math.max(least, this.scale * .97); n = Math.max(least, this.scale * Math.max(.7, Math.sqrt(1.05 / late))); this.calm = 0; }
    else if (late < 1.08 && (this.calm = (this.calm ?? 0) + 1) >= 6) { this.calm = 3; n = Math.min(this.top, this.scale * 1.05); if ((this.tries = (this.tries ?? 0) + 1) > 20) { this.top = 1; this.tries = 0; } }
    // still slow with the coarse picture: it is not the pixels, so drop effects one at a time and remember it for next time
    this.slowFor = late > 1.5 && this.scale <= least + .06 ? (this.slowFor ?? 0) + 1 : 0;
    if (this.slowFor >= 3 && (this.cuts ?? 0) < 3) { this.slowFor = 0; this.cuts = (this.cuts ?? 0) + 1; this.onCut?.(this.cuts); }
    if (Math.abs(n - this.scale) > .02) { this.scale = n; this.settings.fit = Math.round(n * 100) / 100; this.resize(); }
  }
  /** build every material's program before play starts, so that nothing stops to do it later */
  async warm() { try { const seen = new Set(); this.scene.traverse(o => { for (const m of o.material ? [o.material].flat() : []) for (const k of ['map', 'normalMap', 'roughnessMap']) if (m[k]?.image && !m[k].isRenderTargetTexture) seen.add(m[k]); }); for (const x of seen) this.r.initTexture(x); if (this.composer) this.r.setRenderTarget(this.composer.renderTarget1); const p = this.r.extensions.has('KHR_parallel_shader_compile') ? this.r.compileAsync(this.scene, this.camera) : this.r.compile(this.scene, this.camera); this.r.setRenderTarget(null); await Promise.race([p, new Promise(f => setTimeout(f, 20000))]); } catch (e) { console.error(e); } }
  render(indoor, hurt, fade, dt) {
    const target = (1.05 + indoor * 1.5) * (this.day ?? 1); this.exposure += (target - this.exposure) * Math.min(1, dt * 1.6); this.r.toneMappingExposure = this.exposure;
    this.r.info.reset();
    if (this.composer) { const u = this.grade.uniforms; u.uHurt.value = hurt; u.uFade.value = fade; u.uTime.value = (u.uTime.value + dt) % 7; this.composer.render(dt); } else this.r.render(this.scene, this.camera);
  }
}
