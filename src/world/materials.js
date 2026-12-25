// Shared look of the game: stone with light baked in Blender, wind-blown foliage, terrain blend, and the two-shadow sun.
import { AREA } from './areas.js';
import * as THREE from 'three';

export const SUN_DIR = new THREE.Vector3(0.6998, 0.4067, 0.5874).normalize();
export const time = { value: 0 };
/** what the hour does to every surface: colour of the shade, how dark it is, the haze, the glow round the sun */
export const LIGHT = { tint: { value: new THREE.Vector3(1, 1, 1) }, night: { value: 0 }, haze: { value: new THREE.Vector3(.545, .448, .337) }, glow: { value: 1 }, dusk: { value: 0 }, off: { value: 0 } };

/* Sun light 0 holds buildings and trees (drawn once, then kept), light 1 holds people (drawn every frame).
   Stock three.js would treat them as two suns, so the shadow terms are multiplied here instead. */
/** @param taps soft shadow samples: 1 on phones, 4 elsewhere (the card itself blends four texels in each)
    @param direct true when the picture goes straight to the screen, without an effects chain */
export function installSunShadows(taps = 4, direct = false) {
  const C = THREE.ShaderChunk, at = (o, r) => `texture( m, vec3( c.xy + vec2( ${o} ) * r, c.z ) )`;
  C.shadowmap_pars_fragment = C.shadowmap_pars_fragment.replace('uniform sampler2D directionalShadowMap', 'uniform highp sampler2DShadow directionalShadowMap').replace(/float getShadow\(/, `float sunTap( highp sampler2DShadow m, vec3 c, vec2 r ) { return ${taps === 1 ? 'texture( m, c )' : `( ${at('.35, .9')} + ${at('-.9, .35')} + ${at('.9, -.35')} + ${at('-.35, -.9')} ) * .25`}; }\nfloat getShadow(`);
  if (!C.shadowmap_pars_fragment.includes('sunTap') || !C.shadowmap_pars_fragment.includes('sampler2DShadow directional')) throw new Error('three.js shadow chunk changed');
  if (direct) { // haze first, then exposure, then the same colour grade the effects chain ends with
    C.tonemapping_fragment = `\n${C.fog_fragment}\n${C.tonemapping_fragment}\n`; C.fog_fragment = '\n';
    C.colorspace_fragment += `
#ifdef TONE_MAPPING
  { vec3 gc = clamp( gl_FragColor.rgb, 0., 1. ); float gl = dot( gc, vec3( .3, .59, .11 ) ); gc = mix( gc, gc * gc * ( 3. - 2. * gc ), .32 ); gc = mix( vec3( gl ), gc, 1.10 ); gl_FragColor.rgb = gc + mix( vec3( -.006, .0, .014 ), vec3( .016, .006, -.012 ), gl ); }
#endif`;
  }
  const chunk = THREE.ShaderChunk.lights_fragment_begin;
  const a = chunk.indexOf('#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )'), b = chunk.indexOf('#if ( NUM_RECT_AREA_LIGHTS > 0 )');
  if (a < 0 || b < 0) throw new Error('three.js lighting chunk changed');
  THREE.ShaderChunk.lights_fragment_begin = chunk.slice(0, a) + /* glsl */`
#if ( NUM_DIR_LIGHTS > 0 ) && defined( RE_Direct )
  {
    DirectionalLight sun = directionalLights[ 0 ];
    getDirectionalLightInfo( sun, directLight );
    #if defined( USE_SHADOWMAP ) && ( NUM_DIR_LIGHT_SHADOWS > 1 )
      float sunShade = 1.;
      if ( receiveShadow ) {
        DirectionalLightShadow s0 = directionalLightShadows[ 0 ], s1 = directionalLightShadows[ 1 ];
        vec3 c0 = vDirectionalShadowCoord[ 0 ].xyz;
        float edge = 1. - smoothstep( .44, .5, max( abs( c0.x - .5 ), abs( c0.y - .5 ) ) );
        c0.z += s0.shadowBias; if ( edge > 0. && c0.z < 1. ) sunShade = mix( 1., sunTap( directionalShadowMap[ 0 ], c0, 1. / s0.shadowMapSize ), edge );
        vec3 c1 = vDirectionalShadowCoord[ 1 ].xyz; c1.z += s1.shadowBias;
        if ( sunShade > .01 && c1.z < 1. && all( lessThan( abs( c1.xy - .5 ), vec2( .495 ) ) ) ) sunShade *= sunTap( directionalShadowMap[ 1 ], c1, 1. / s1.shadowMapSize );
      }
      directLight.color *= sunShade;
    #endif
    RE_Direct( directLight, geometryPosition, geometryNormal, geometryViewDir, geometryClearcoatNormal, material, reflectedLight );
  }
#endif
` + chunk.slice(b);
}

/** depth pictures that the graphics card compares by itself: one read does the work of four, and nothing has to be unpacked */
export function sunMap(light, size) {
  const S = light.shadow; S.map?.dispose(); S.mapSize.set(size, size);
  const d = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); d.compareFunction = THREE.LessEqualCompare; d.minFilter = d.magFilter = THREE.LinearFilter;
  const m = S.map = new THREE.WebGLRenderTarget(size, size, { depthTexture: d, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter }), own = m.texture;
  Object.defineProperty(m, 'texture', { get: () => sunMap.drawing ? own : d }); S.camera.updateProjectionMatrix(); return m;
}
sunMap.drawing = true;
/** while shadows are drawn a map shows its own face; while the scene is lit it shows its depth */
export function hookShadows(renderer) { const s = renderer.shadowMap, draw = s.render; sunMap.drawing = false; s.render = (...a) => { sunMap.drawing = true; try { draw.apply(s, a); } finally { sunMap.drawing = false; } }; }

/* Rough earth, stone and leaves mirror nothing worth seeing, so the costly look-up of the mirrored sky is left out. */
const MATTE = s => s.replace('#include <lights_fragment_maps>', '#if defined( USE_ENVMAP ) && defined( ENVMAP_TYPE_CUBE_UV )\n iblIrradiance += getIBLIrradiance( geometryNormal );\n#endif');
const BARE = s => s.replace('#include <lights_fragment_maps>', '');

/* Stone is mapped from whichever side a face looks at. One read each, where blending three sides took three. */
const TRIPLANAR = /* glsl */`
uniform vec3 uTint; uniform float uNight;
uniform sampler2D tD, tN; uniform float uScale, uBump; varying vec3 vWP, vWN;
vec3 tdx, tdy;
vec3 triW( vec3 n ) { tdx = dFdx( vWP ); tdy = dFdy( vWP ); vec3 a = abs( n ); return a.x > a.y && a.x > a.z ? vec3( 1., 0., 0. ) : a.y > a.z ? vec3( 0., 1., 0. ) : vec3( 0., 0., 1. ); }
vec2 side( vec3 p, vec3 w ) { return w.x > .5 ? p.zy : w.y > .5 ? p.xz : p.xy; }
vec3 triD( vec3 p, vec3 k, vec3 w ) { return textureGrad( tD, side( p, w ), side( tdx * k, w ), side( tdy * k, w ) ).rgb; }
vec3 triN( vec3 p, vec3 k, vec3 w, vec3 n ) { vec2 a = textureGrad( tN, side( p, w ), side( tdx * k, w ), side( tdy * k, w ) ).xy * 2. - 1.; return normalize( n + uBump * ( w.x > .5 ? vec3( 0., a.y, a.x ) : w.y > .5 ? vec3( a.x, 0., a.y ) : vec3( a, 0. ) ) ); }`;
const WORLD_VERT = s => s.replace('#include <common>', '#include <common>\nvarying vec3 vWP, vWN;')
  .replace('#include <fog_vertex>', '#include <fog_vertex>\n vWP = ( modelMatrix * vec4( transformed, 1. ) ).xyz; vWN = normalize( mat3( modelMatrix ) * objectNormal );');

/* Baked bounce light arrives in the vertex colour (square-root encoded, range 2.5). It replaces the flat sky term. */
const BAKED = /* glsl */`
#include <lights_fragment_end>
{ vec3 irr = vColor.rgb * vColor.rgb * 2.5; float l = max( dot( irr, vec3( .3, .5, .2 ) ), 1e-4 );
  irr *= pow( l, -.62 ) * .70;                       /* the eye opens up in the dark hall */
  irr += vec3( .30, .245, .18 ) * ( 1. - smoothstep( .0, .30, l ) );   /* lamplight and bounce that the bake leaves out */
  irr *= uTint; irr += vec3( .10, .055, .022 ) * uNight * ( 1. - smoothstep( .0, .30, l ) );
  reflectedLight.indirectDiffuse = irr * diffuseColor.rgb;
  reflectedLight.indirectSpecular *= smoothstep( .0, .4, l ); }`;

export function bakedStone(d, n, { color = 0xffffff, rough = .85, scale = .5, bump = .9, stain = 1, uvd, uvn, side } = {}) {
  const m = new THREE.MeshStandardMaterial({ color, roughness: rough, metalness: 0, vertexColors: true, side: side ?? THREE.FrontSide }); m.shadowSide = THREE.DoubleSide; // roofs are thin shells, both faces must stop the sun
  if (uvd) { m.map = uvd; m.normalMap = uvn; m.normalScale.set(.9, .9); m.polygonOffset = true; m.polygonOffsetFactor = -1; }
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { tD: { value: d }, tN: { value: n }, uScale: { value: scale }, uBump: { value: bump }, uTint: LIGHT.tint, uNight: LIGHT.night });
    s.vertexShader = WORLD_VERT(s.vertexShader);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\n' + TRIPLANAR)
      .replace('#include <color_fragment>', uvd ? /* glsl */`{ vec3 dw = triW( vWN ); float near = smoothstep( 6., 1., distance( cameraPosition, vWP ) ); if ( near > 0. ) diffuseColor.rgb *= mix( 1., triD( vWP * uScale * 5., vec3( uScale * 5. ), dw ).g * 3.0, near * .5 ); }` : /* glsl */`
        vec3 gw = triW( vWN ), gp = vWP * uScale; vec3 g1 = triD( gp, vec3( uScale ), gw ), g2 = triD( gp * .21 + 3.7, vec3( uScale * .21 ), gw );
        vec3 gg = mix( g1, g1 * g2 * 2.6, .55 ); gg = mix( vec3( dot( gg, vec3( .33 ) ) ), gg, .26 ); float near = smoothstep( 7., 1.2, distance( cameraPosition, vWP ) ); if ( near > 0. ) gg *= mix( 1., triD( gp * 4.3 + 1.7, vec3( uScale * 4.3 ), gw ).g * 3.1, near * .55 ); diffuseColor.rgb *= gg * 2.0;
        ${stain ? `float st = triD( vWP * vec3( .33, .045, .33 ), vec3( .33, .045, .33 ), gw ).g; float wet = smoothstep( .33, .22, st ) * ${stain.toFixed(2)};
        diffuseColor.rgb *= mix( vec3( 1. ), vec3( .62, .60, .57 ), wet * ( 1. - abs( vWN.y ) ) );` : ''}
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( 1.18, .93, .74 ), smoothstep( .9, .0, vWP.y ) * .55 );`)
      .replace('#include <normal_fragment_maps>', uvd ? '#include <normal_fragment_maps>' : 'normal = normalize( ( viewMatrix * vec4( triN( vWP * uScale, vec3( uScale ), gw, normalize( vWN ) * faceDirection ), 0. ) ).xyz );')
      .replace('#include <lights_fragment_end>', BAKED); if (rough > .8) s.fragmentShader = BARE(s.fragmentShader);
  };
  m.customProgramCacheKey = () => `baked${!!uvd}${stain}${rough > .8}`;
  return m;
}

export function foliage(map, { alphaTest = .45, sway = .06, tint = 0xffffff, trans = .55, vertexColors = false, gain = 1 } = {}) {
  const m = new THREE.MeshStandardMaterial({ map, alphaTest, side: THREE.DoubleSide, roughness: .8, metalness: 0, color: tint, vertexColors }); m.color.multiplyScalar(gain);
  m.onBeforeCompile = s => {
    s.uniforms.uTime = time; s.uniforms.uSun = { value: SUN_DIR };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float uTime; varying vec3 vWP;')
      .replace('#include <begin_vertex>', /* glsl */`#include <begin_vertex>
        #ifdef USE_INSTANCING
          vec3 ip = ( instanceMatrix * vec4( position, 1. ) ).xyz;
        #else
          vec3 ip = position;
        #endif
        float gust = sin( uTime * .7 + ip.x * .11 + ip.z * .07 ) * .5 + .5;
        transformed.xz += ${sway.toFixed(3)} * ( .35 + gust ) * vec2( sin( uTime * 2.1 + ip.x * .9 + ip.z * .6 ), cos( uTime * 1.7 + ip.z * .8 ) ) * clamp( position.y * .6, 0., 2.2 );`)
      .replace('#include <fog_vertex>', `#include <fog_vertex>
        #ifdef USE_INSTANCING
          vWP = ( modelMatrix * instanceMatrix * vec4( transformed, 1. ) ).xyz;
        #else
          vWP = ( modelMatrix * vec4( transformed, 1. ) ).xyz;
        #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform vec3 uSun; varying vec3 vWP;')
      .replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\n normal = normalize( vNormal );')
      .replace('#include <lights_fragment_end>', /* glsl */`#include <lights_fragment_end>
        { vec3 V = normalize( cameraPosition - vWP ); float back = pow( max( dot( -V, uSun ), 0. ), 3. );
          reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color * ( .10 + back * ${trans.toFixed(2)} ) * vec3( .95, 1.05, .55 ) * .35; }`); s.fragmentShader = MATTE(s.fragmentShader);
  };
  m.customProgramCacheKey = () => `leaf${sway}${trans}`;
  return m;
}

/** water mirrors a daytime sky picture, so the mirror is dimmed as night falls */
export function wetNight(s) { s.uniforms.uNightM = LIGHT.night; s.uniforms.uDuskM = LIGHT.tint; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uNightM; uniform vec3 uDuskM;').replace('#include <lights_fragment_maps>', '#include <lights_fragment_maps>\n#ifdef USE_ENVMAP\n radiance *= mix( vec3( .9 ), vec3( .045, .065, .11 ), uNightM ); iblIrradiance *= mix( 1., .12, uNightM );\n#endif'); }

/* The ground reads six pictures a point where it once read twenty-eight. The large patches (broken edges, stony places) come from one wide read, and the
   small variation that hides the repeat comes from another. */
export function ground(T) {
  const m = new THREE.MeshStandardMaterial({ roughness: 1, metalness: 0 }), cover = m.userData.cover = { map: { value: null }, box: { value: new THREE.Vector4() } };
  m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { cov: cover.map, covB: cover.box, a: { value: T.red_dirt_mud_01_d }, an: { value: T.red_dirt_mud_01_n }, b: { value: T.red_laterite_soil_stones_d }, bn: { value: T.red_laterite_soil_stones_n }, h: { value: T.withered_grass_d } });
    s.vertexShader = WORLD_VERT(s.vertexShader);
    s.fragmentShader = MATTE(s.fragmentShader).replace('#include <common>', '#include <common>\nuniform sampler2D a, an, b, bn, h, cov; uniform vec4 covB; varying vec3 vWP, vWN; vec3 gN;')
      .replace('#include <color_fragment>', /* glsl */`
        vec2 p = vWP.xz;
        vec3 A = texture2D( a, p * .31 ).rgb, S = texture2D( b, p * .36 ).rgb, H = texture2D( h, p * .30 ).rgb, W = texture2D( a, p * .0123 ).rgb, V = texture2D( a, p.yx * .057 + .31 ).rgb;
        vec3 w = texture2D( cov, ( p - covB.xy + ( vec2( V.g, A.g ) - .099 ) * 16. ) * covB.zw ).rgb; /* r trodden path, g grass, b leaf litter */
        float n = V.g, big = W.g * 2.2, mid = mix( W.g, V.g, .45 ) * 1.02, gr = smoothstep( .35, .65, w.g + ( n - .3 ) * .8 ), v = V.g / .099 * .5 + .5, far = length( vWP - cameraPosition );
        vec3 dirt = A * .30 * v, stones = mix( vec3( .21 ), S * .15 * v, .5 ), rocks = S * vec3( 1.7, 2., 1.9 ) * .55 * v, grass = H * vec3( .62, .82, .50 ) * .95 * v, litter = H * vec3( .30, .26, .15 ) * v;
        float yard = ${AREA ? '0. * ' : ''}step( abs( p.x ), 39.5 ) * step( -33.5, p.y ) * step( p.y, 61.5 );
        vec3 swept = mix( vec3( .23, .22, .20 ), A * .35 + V * .95, .55 ) * ( .93 + .07 * sin( ( p.x * .8 + p.y * .5 + n * 5. ) * 5. ) );
        vec3 col = mix( mix( stones, rocks, smoothstep( .8, 1.2, big ) ), dirt, clamp( w.r * 1.2 + n - .2, 0., 1. ) ); col = mix( col, swept, yard * smoothstep( .55, 1.0, mid + .25 ) * .8 ); col = mix( col, col * vec3( 1.16, 1.06, .96 ), w.r );
        col = mix( col, grass * vec3( 1.18, 1.04, .62 ), gr * .85 ); col = mix( col, litter * vec3( 1.1, .92, .72 ), smoothstep( .3, .8, w.b + ( n - .3 ) ) * .8 );
        { float lm = dot( col, vec3( .4, .4, .2 ) ); col = mix( col, lm * mix( vec3( 1.62, 1.12, .74 ), vec3( 1.30, 1.16, .74 ), gr ), .82 ) * 1.32 * mix( vec3( .84, .80, .78 ), vec3( 1.14, 1.12, 1.06 ), clamp( big * .55 + mid * .25, 0., 1. ) ); }
        { float g2 = gr * ( 1. - w.r ), sc = smoothstep( .42, .62, W.g + V.g * .5 - .14 ) * smoothstep( 26., 90., far ); float l2 = dot( col, vec3( .35, .45, .2 ) ); col = mix( col, l2 * mix( vec3( .78, .86, .40 ), vec3( .34, .43, .20 ), sc ), g2 * ${(.62 + (AREA?.lush ?? .06)).toFixed(2)} ); }
        ${AREA ? '' : '{ float red = ( 1. - gr ) * ( 1. - yard ) * .55; float l3 = dot( col, vec3( .4, .4, .2 ) ); col = mix( col, l3 * vec3( 1.46, .99, .70 ), red ); }'} diffuseColor.rgb = col * 1.28;
        gN = vWN; if ( far < 45. ) { vec2 t1 = ( w.r + gr > .5 ? textureGrad( an, p * .31, dFdx( p ) * .31, dFdy( p ) * .31 ).xy : textureGrad( bn, p * .36, dFdx( p ) * .36, dFdy( p ) * .36 ).xy ) * 2. - 1.; gN = normalize( vWN + vec3( t1.x, 0., t1.y ) * .85 * smoothstep( 45., 25., far ) ); }`)
      .replace('#include <normal_fragment_maps>', 'normal = normalize( ( viewMatrix * vec4( gN, 0. ) ).xyz );');
  };
  return m;
}

/* Skin, cloth and metal on people. uAmb dims the sky light when they step into the hall. */
export function person(src, name, T, amb, tint, pov = { value: 0 }, headIx = [5, 4], model = '') {
  const look = name === 'quilt' && model === 'mail' ? 'mail' : name === 'quilt' && model === 'trader' ? 'coat' : model === 'woman3' && (name === 'dhoti' || name === 'pallu') ? 'butta' : name === 'skin' && model === 'hero' ? 'fit' : '';
  const m = new THREE.MeshStandardMaterial({ color: src.color.clone(), map: src.map, normalMap: src.normalMap, roughness: .85, vertexColors: name !== 'skin' && name !== 'eye' });
  if (tint) m.color.set(tint);
  const cloth = ['dhoti', 'sash', 'shawl', 'pallu', 'blouse', 'turban', 'quilt'].includes(name);
  if (name === 'gold') { m.metalness = 1; m.roughness = .32; }
  if (name === 'dhoti' && !tint) m.color.multiplyScalar(.8);
  if (name === 'skin') { m.color.setRGB(.86, .92, .98); m.roughness = .56; m.normalScale.set(.8, .8); if (src.roughnessMap) m.roughnessMap = src.roughnessMap; }
  if (look === 'mail') { m.color.set(0x84878a); m.metalness = .82; m.roughness = .42; }
  if (name === 'eye') m.roughness = .12;
  if (name === 'hair') { m.roughness = .5; m.side = THREE.DoubleSide; }
  if (cloth) m.side = THREE.DoubleSide;
  const detail = cloth ? T.cotton_jersey_n : name === 'leather' ? T.brown_leather_n : null;
  m.onBeforeCompile = s => {
    s.uniforms.uAmb = amb; s.uniforms.uNightP = LIGHT.night; s.uniforms.uSun = { value: SUN_DIR }; s.uniforms.uPov = pov;
    if (look === 'fit') s.uniforms.uFit = m.userData.fit ??= { value: new THREE.Vector4(0, 0, 0, 1) };
    if (detail) s.uniforms.tDet = { value: detail };
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vOP; varying float vHead;').replace('#include <begin_vertex>', `#include <begin_vertex>\n vOP = position;
      #ifdef USE_SKINNING
        vHead = 0.; for ( int i = 0; i < 4; i ++ ) if ( abs( skinIndex[ i ] - ${headIx[0]}. ) < .5 || abs( skinIndex[ i ] - ${headIx[1]}. ) < .5 ) vHead += skinWeight[ i ];
      #endif`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nuniform float uAmb, uNightP; uniform sampler2D tDet; uniform float uPov; varying float vHead; varying vec3 vOP;${look === 'fit' ? `
      uniform vec4 uFit;
      // the lines between the muscles of the belly and under the chest
      float cutline( vec3 p ) { float x = abs( p.x ), b = smoothstep( 1.03, 1.08, p.y ) * ( 1. - smoothstep( 1.285, 1.31, p.y ) ), w = .012, g = exp( - x * x / ( w * w * .8 ) ) * .8; for ( int i = 0; i < 3; i ++ ) { float y = p.y - ( 1.118 + float( i ) * .058 ) - x * .10; g = max( g, exp( - y * y / ( w * w * .45 ) ) * ( 1. - smoothstep( .055, .085, x ) ) * .75 ); } g = max( g, exp( - pow( ( x - .083 - ( p.y - 1.15 ) * .12 ) / w, 2. ) ) * .7 ); g *= b; float c = p.y - 1.305 - pow( max( x - .02, 0. ) / .13, 2. ) * .035; return max( g, exp( - c * c / ( w * w * .9 ) ) * smoothstep( .012, .04, x ) * ( 1. - smoothstep( .13, .17, x ) ) * .85 ); }` : ''}`).replace('#include <clipping_planes_fragment>', model === 'hero' || model === 'rudrama' ? '#include <clipping_planes_fragment>\n if ( uPov > .5 && vHead > .35 ) discard;' : '')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>' + (detail ? `
        { vec3 q = vOP * ${name === 'leather' ? '7.' : '16.'}; vec3 dn = texture2D( tDet, vec2( q.x + q.z, q.y ) ).xyz * 2. - 1.; normal = normalize( normal + ( dn.x * vec3( 1., 0., 0. ) + dn.y * vec3( 0., 1., 0. ) ) * .5 ); }` : '') + (look === 'fit' ? `
        if ( fp.z > -.01 && fp.y > 1.02 && fp.y < 1.46 && abs( fp.x ) < .22 ) { const float e = .004; float h = cutline( fp ); normal = normalize( normal + vec3( cutline( fp + vec3( e, 0., 0. ) ) - h, cutline( fp + vec3( 0., e, 0. ) ) - h, 0. ) * 1.1 ); }` : '') + (look === 'mail' ? `
        { vec2 g = vec2( atan( vOP.x, vOP.z ) * .16, vOP.y ) * 58.; g.x += .5 * mod( floor( g.y ), 2. ); vec2 f = fract( g ) - .5; float k = 1. - smoothstep( .35, .9, fwidth( vOP.y * 58. ) ); normal = normalize( normal + vec3( f.x, f.y, 0. ) * 1.5 * k ); }` : ''))
      .replace('#include <color_fragment>', '#include <color_fragment>' + (look === 'mail' ? `
        { vec2 g = vec2( atan( vOP.x, vOP.z ) * .16, vOP.y ) * 58.; g.x += .5 * mod( floor( g.y ), 2. ); vec2 f = fract( g ) - .5; float k = 1. - smoothstep( .35, .9, fwidth( vOP.y * 58. ) ), r = abs( length( f ) - .36 ); diffuseColor.rgb *= mix( .5, mix( .12, 1., 1. - smoothstep( .07, .16, r ) ), k ); }` : look === 'fit' ? `
        vec3 fp = ( vOP - uFit.xyz ) * uFit.w; if ( fp.z > -.01 && fp.y > 1.02 && fp.y < 1.46 && abs( fp.x ) < .22 ) { diffuseColor.rgb *= 1. - .34 * cutline( fp ); }` : look === 'coat' || look === 'butta' ? `
        { vec2 g = vec2( ${look === 'coat' ? 'atan( vOP.x, vOP.z ) * .17' : 'vOP.x + vOP.z * .6'}, vOP.y ) * ${look === 'coat' ? '16.' : '13.'}; g.x += .5 * mod( floor( g.y ), 2. ); vec2 f = abs( fract( g ) - .5 ); float w = fwidth( vOP.y * 13. ) * 1.2, d = min( f.x * 1.5 + f.y, f.x + f.y * 1.5 ) - .13; float o = ( 1. - smoothstep( -w, w, d ) ) * ( 1. - smoothstep( .35, .9, w ) );
          ${look === 'coat' ? 'o = max( o, max( smoothstep( .012, .008, abs( abs( vOP.x ) - .014 ) ) * step( 0., vOP.z ), 0. ) );' : ''} diffuseColor.rgb = mix( diffuseColor.rgb, vec3( .62, .40, .13 ), o * .8 ); }` : ''))
      .replace('#include <lights_fragment_end>', `#include <lights_fragment_end>
        reflectedLight.indirectDiffuse *= uAmb; { float moonr = pow( 1. - max( dot( normal, geometryViewDir ), 0. ), 2.2 ) * uNightP; reflectedLight.indirectDiffuse += ( diffuseColor.rgb * .5 + .10 ) * vec3( .55, .68, 1. ) * moonr * .55; } reflectedLight.indirectSpecular *= uAmb;
        ${name === 'skin' ? 'reflectedLight.directDiffuse += diffuseColor.rgb * directLight.color * vec3( .05, .015, .008 ) * smoothstep( -.5, .3, dot( normal, directLight.direction ) );' : ''}
        ${cloth ? 'float rimv = pow( 1. - max( dot( normal, geometryViewDir ), 0. ), 3. ); reflectedLight.indirectDiffuse += diffuseColor.rgb * rimv * .35 * uAmb;' : ''}`);
  };
  m.customProgramCacheKey = () => 'person' + (cloth ? 'c' + look : name + look) + (model === 'hero' || model === 'rudrama' ? 'h' : '');
  return m;
}
