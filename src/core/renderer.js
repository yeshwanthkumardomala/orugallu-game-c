// Renderer, quality presets, exposure and the final image grade.
import * as THREE from 'three';
import { EffectComposer } from 'three/examples/jsm/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/examples/jsm/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/examples/jsm/postprocessing/UnrealBloomPass.js';
import { GTAOPass } from 'three/examples/jsm/postprocessing/GTAOPass.js';
import { ShaderPass } from 'three/examples/jsm/postprocessing/ShaderPass.js';

export const PRESETS = {
  phone: { view: 95, people: 26, temple: 'lo', templeNear: 0, dpr: 1.15, staticShadow: 1024, liveShadow: 256, trees: 40, treeNear: 10, bushes: 40, grass: 0, grassR: 10, post: false, msaa: 0, lod: 3.5, crowd: 5, tex: 512 },
  low: { tex: 512, view: 125, people: 42, temple: 'lo', templeNear: 0, dpr: 1, staticShadow: 2048, liveShadow: 512, trees: 70, treeNear: 16, bushes: 90, grass: 900, grassR: 16, post: false, msaa: 0, lod: 5, crowd: 6 },
  medium: { view: 165, people: 75, templeNear: 30, dpr: 1.35, staticShadow: 3072, liveShadow: 1024, trees: 110, treeNear: 34, bushes: 220, grass: 2600, grassR: 27, post: true, msaa: 2, lod: 11, crowd: 9 },
  high: { view: 230, people: 130, templeNear: 60, dpr: 1.5, staticShadow: 4096, liveShadow: 2048, trees: 150, treeNear: 55, bushes: 340, grass: 5200, grassR: 38, post: true, msaa: 2, lod: 16, crowd: 12 },
  ultra: { view: 330, people: 190, templeNear: 120, dpr: 2, staticShadow: 8192, liveShadow: 2048, trees: 210, treeNear: 95, bushes: 480, grass: 9500, grassR: 50, post: true, msaa: 4, lod: 26, crowd: 12, ao: true },
};
export function recommendPreset() {
  const touch = matchMedia('(pointer: coarse)').matches, cores = navigator.hardwareConcurrency || 4, mem = navigator.deviceMemory || 8;
  let gpu = ''; try { const g = document.createElement('canvas').getContext('webgl2'), e = g?.getExtension('WEBGL_debug_renderer_info'); gpu = e ? g.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''; g?.getExtension('WEBGL_lose_context')?.loseContext(); } catch { /* the default below is safe */ }
  if (/swiftshader|llvmpipe|software/i.test(gpu)) return 'low';
  if (touch) return 'phone';
  if (/RTX|RX [6-9]\d{3}|M[1-9] (Pro|Max|Ultra)|Arc/i.test(gpu)) return 'high';
  return /UHD|HD Graphics/i.test(gpu) && cores < 8 ? 'low' : 'medium';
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
    r.toneMapping = THREE.ACESFilmicToneMapping; r.shadowMap.enabled = true; r.shadowMap.type = this.q.msaa ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap; r.info.autoReset = false;
    canvasParent.prepend(r.domElement); r.domElement.addEventListener('webglcontextlost', () => { this.gone = true; this.onLost?.(true); }); r.domElement.addEventListener('webglcontextrestored', () => { this.gone = false; this.onLost?.(false); });
    this.camera = new THREE.PerspectiveCamera(55, 1, .08, 420);
    this.scale = 1; this.times = [];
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
  /** lower the resolution a little when frames are slow, raise it again when they are not */
  adapt(dt) {
    if (!this.settings.adaptive) return; this.times.push(dt); if (this.times.length < 50) return;
    const t = this.times.sort((a, b) => a - b)[25]; this.times = [];
    const n = t > 1 / 40 ? Math.max(.55, this.scale * .88) : t < 1 / 57 ? Math.min(1, this.scale * 1.06) : this.scale;
    // still slow at the lowest resolution: drop effects one at a time and remember it for next time
    this.slowFor = t > 1 / 27 && this.scale <= .56 ? (this.slowFor ?? 0) + 1 : 0;
    if (this.slowFor >= 3 && (this.cuts ?? 0) < 3) { this.slowFor = 0; this.cuts = (this.cuts ?? 0) + 1; this.onCut?.(this.cuts); }
    if (Math.abs(n - this.scale) > .02) { this.scale = n; this.resize(); }
  }
  render(indoor, hurt, fade, dt) {
    const target = (1.05 + indoor * 1.5) * (this.day ?? 1); this.exposure += (target - this.exposure) * Math.min(1, dt * 1.6); this.r.toneMappingExposure = this.exposure;
    this.r.info.reset();
    if (this.composer) { const u = this.grade.uniforms; u.uHurt.value = hurt; u.uFade.value = fade; u.uTime.value = (u.uTime.value + dt) % 7; this.composer.render(dt); } else this.r.render(this.scene, this.camera);
  }
}
