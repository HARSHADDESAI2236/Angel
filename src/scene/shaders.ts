import * as THREE from 'three';

/**
 * Luminous notched halo ring behind the angel's bowed head ("AUREOLE").
 */
export function createHaloMesh(): {
  mesh: THREE.Mesh;
  uniforms: {
    uTime: { value: number };
    uAlpha: { value: number };
    uFlare: { value: number };
  };
} {
  const uniforms = {
    uTime: { value: 0 },
    uAlpha: { value: 1.0 },
    uFlare: { value: 0.0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uAlpha;
      uniform float uFlare;
      varying vec2 vUv;

      void main() {
        float r = length(vUv);
        float angle = atan(vUv.y, vUv.x);

        float ringRadius = 0.54;
        float dist = abs(r - ringRadius);

        // Razor-crisp bright ring core + warm champagne bloom
        float core = exp(-dist * 86.0) * 1.65;
        float innerGlow = exp(-dist * 18.0) * 0.62;
        float softCorona = exp(-dist * 6.0) * (0.20 + uFlare * 0.48);

        // 72 radial notched ticks around the outer perimeter
        float tickWave = pow(max(0.0, cos(angle * 36.0 + uTime * 0.05)), 12.0);
        float tickMask = smoothstep(0.008, 0.0, abs(r - (ringRadius + 0.024)));
        float ticks = tickWave * tickMask * 0.95;

        // Subtle inner dashed tick ring
        float innerTickWave = pow(max(0.0, cos(angle * 36.0)), 16.0);
        float innerTickMask = smoothstep(0.006, 0.0, abs(r - (ringRadius - 0.022)));
        float innerTicks = innerTickWave * innerTickMask * 0.50;

        float boundsFade = smoothstep(0.98, 0.70, r);

        float intensity = (core + innerGlow + softCorona + ticks + innerTicks) * boundsFade;
        intensity *= (1.0 + uFlare * 1.35) * uAlpha;

        vec3 warmWhite = mix(vec3(0.96, 0.92, 0.84), vec3(1.0, 0.99, 0.97), clamp(core, 0.0, 1.0));
        gl_FragColor = vec4(warmWhite * intensity, clamp(intensity, 0.0, 1.0));
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(1.16, 1.16), material);
  return { mesh, uniforms };
}

/**
 * Volumetric radial light shafts behind the statue's head and wings.
 */
export function createGodRaysMesh(): {
  mesh: THREE.Mesh;
  uniforms: {
    uTime: { value: number };
    uAlpha: { value: number };
    uFlare: { value: number };
  };
} {
  const uniforms = {
    uTime: { value: 0 },
    uAlpha: { value: 0.75 },
    uFlare: { value: 0.0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uAlpha;
      uniform float uFlare;
      varying vec2 vUv;

      void main() {
        vec2 p = vUv;
        float r = length(p);
        float a = atan(p.y, p.x);

        float ray1 = 0.5 + 0.5 * sin(a * 19.0 + uTime * 0.14);
        float ray2 = 0.5 + 0.5 * sin(a * 33.0 - uTime * 0.09 + 1.4);
        float ray3 = 0.5 + 0.5 * sin(a * 11.0 + uTime * 0.05);

        float shafts = pow(ray1 * 0.52 + ray2 * 0.36 + ray3 * 0.28, 1.9);
        float upperBias = smoothstep(-0.75, 0.55, p.y) * 0.72 + 0.28;
        float radial = smoothstep(0.02, 0.18, r) * smoothstep(1.0, 0.12, r);

        float intensity = shafts * radial * upperBias * (0.56 + uFlare * 0.52) * uAlpha;
        vec3 col = mix(vec3(0.72, 0.80, 0.92), vec3(0.98, 0.96, 0.92), clamp(intensity * 2.2, 0.0, 1.0));

        gl_FragColor = vec4(col * intensity, clamp(intensity, 0.0, 1.0));
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(8.2, 8.2), material);
  return { mesh, uniforms };
}

/**
 * Horizontal tilted 3D shockwave ring expanding out from the angel's chest on tap/ring
 * (matching the luminous ring burst visible in the Aureole hero showcase).
 */
export function createChestShockwave(): {
  mesh: THREE.Mesh;
  uniforms: {
    uProgress: { value: number };
    uAlpha: { value: number };
  };
} {
  const uniforms = {
    uProgress: { value: 0.0 },
    uAlpha: { value: 0.0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv * 2.0 - 1.0;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uProgress;
      uniform float uAlpha;
      varying vec2 vUv;

      void main() {
        float r = length(vUv);
        float radius = mix(0.10, 0.94, uProgress);
        float dist = abs(r - radius);
        float ring = exp(-dist * 46.0) * 1.45;
        float glow = exp(-dist * 12.0) * 0.45;
        float fade = smoothstep(1.0, 0.72, r) * uAlpha;
        float intensity = (ring + glow) * fade;
        gl_FragColor = vec4(vec3(0.96, 0.94, 0.89) * intensity, clamp(intensity, 0.0, 1.0));
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 2.6), material);
  mesh.rotation.x = Math.PI * 0.44;
  mesh.position.set(0, 0.74, 0.16);
  return { mesh, uniforms };
}

/**
 * Ambient drifting white-air veil plane behind the entire scene so atmospheric
 * mist drifts continuously behind the angel and silk ribbons.
 */
export function createFloatingAirVeil(): {
  mesh: THREE.Mesh;
  uniforms: {
    uTime: { value: number };
    uAlpha: { value: number };
  };
} {
  const uniforms = {
    uTime: { value: 0 },
    uAlpha: { value: 1.0 },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uAlpha;
      varying vec2 vUv;

      float hash(vec2 p) {
        return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453123);
      }

      float noise(vec2 p) {
        vec2 i = floor(p);
        vec2 f = fract(p);
        vec2 u = f * f * (3.0 - 2.0 * f);
        return mix(
          mix(hash(i + vec2(0.0, 0.0)), hash(i + vec2(1.0, 0.0)), u.x),
          mix(hash(i + vec2(0.0, 1.0)), hash(i + vec2(1.0, 1.0)), u.x),
          u.y
        );
      }

      float fbm(vec2 p) {
        float v = 0.0;
        float a = 0.5;
        mat2 rot = mat2(0.86, 0.5, -0.5, 0.86);
        for (int i = 0; i < 4; i++) {
          v += a * noise(p);
          p = rot * p * 2.05;
          a *= 0.52;
        }
        return v;
      }

      void main() {
        vec2 uv = vUv;
        float t = uTime * 0.095;

        // Flowing wind-blown cumulus cloud wisps & backlit silver aura
        vec2 q = vec2(
          fbm(uv * vec2(2.8, 1.9) + vec2(t * 0.75, -t * 0.18)),
          fbm(uv * vec2(2.4, 2.5) + vec2(-t * 0.42, t * 0.28))
        );
        float wisp = fbm(uv * vec2(3.6, 2.2) + q * 1.75 - vec2(t * 1.15, 0.0));
        float vapor = pow(smoothstep(0.28, 0.84, wisp), 1.45);

        // Soft glowing cloud scatter radiating around the upper angel center
        float centerDist = length((uv - vec2(0.5, 0.58)) * vec2(1.0, 1.25));
        float centerGlow = exp(-centerDist * centerDist * 4.2) * 0.24;

        float mask = smoothstep(0.0, 0.22, uv.x) * smoothstep(1.0, 0.78, uv.x)
                   * smoothstep(0.0, 0.24, uv.y) * smoothstep(1.0, 0.76, uv.y);

        float lum = (vapor * 0.26 + centerGlow * (0.45 + vapor * 0.72)) * mask * uAlpha;
        vec3 airCol = mix(vec3(0.66, 0.75, 0.88), vec3(0.95, 0.92, 0.86), clamp(centerGlow * 2.5, 0.0, 1.0));
        gl_FragColor = vec4(airCol * lum, lum);
      }
    `,
  });

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(14.5, 9.2), material);
  mesh.position.set(0, 0.3, -1.65);
  return { mesh, uniforms };
}

/**
 * Drifting luminous white-air dust motes suspended in the storm atmosphere.
 */
export function createAirMotes(): {
  points: THREE.Points;
  update: (time: number, alpha: number) => void;
} {
  const count = 110;
  const positions = new Float32Array(count * 3);
  const seeds = new Float32Array(count);

  for (let i = 0; i < count; i++) {
    positions[i * 3] = (Math.random() - 0.5) * 8.5;
    positions[i * 3 + 1] = (Math.random() - 0.5) * 5.2;
    positions[i * 3 + 2] = -1.2 + Math.random() * 2.2;
    seeds[i] = Math.random() * Math.PI * 2;
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  geo.setAttribute('aSeed', new THREE.BufferAttribute(seeds, 1));

  const mat = new THREE.ShaderMaterial({
    uniforms: {
      uTime: { value: 0 },
      uAlpha: { value: 1.0 },
    },
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      attribute float aSeed;
      uniform float uTime;
      varying float vFade;

      void main() {
        vec3 p = position;
        p.x = mod(p.x + 4.25 + uTime * (0.14 + fract(aSeed) * 0.12), 8.5) - 4.25;
        p.y += sin(uTime * 0.45 + aSeed) * 0.22;
        p.z += cos(uTime * 0.35 + aSeed * 1.7) * 0.15;

        vFade = 0.4 + 0.6 * sin(uTime * 0.9 + aSeed * 3.0);
        vec4 mvPos = modelViewMatrix * vec4(p, 1.0);
        gl_PointSize = clamp((18.0 + fract(aSeed * 7.0) * 14.0) / -mvPos.z, 1.5, 5.5);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uAlpha;
      varying float vFade;

      void main() {
        float d = length(gl_PointCoord - vec2(0.5));
        float soft = exp(-d * d * 18.0);
        float a = soft * 0.32 * vFade * uAlpha;
        gl_FragColor = vec4(vec3(0.92, 0.95, 1.0) * a, a);
      }
    `,
  });

  const points = new THREE.Points(geo, mat);
  return {
    points,
    update(time, alpha) {
      mat.uniforms.uTime.value = time;
      mat.uniforms.uAlpha.value = alpha;
    },
  };
}

export interface SilkRibbonSpec {
  pos: [number, number, number];
  rot: [number, number, number];
  length: number;
  width: number;
  phase: number;
  speed: number;
  amp: number;
  opacity: number;
}

export interface SilkSystem {
  group: THREE.Group;
  update: (
    time: number,
    pointerNdc: THREE.Vector2,
    pointerVel: THREE.Vector2,
    gather: number,
    alpha: number
  ) => void;
}

/**
 * Creates 8 GPU-shader floating white-silver chiffon / air ribbons sweeping behind
 * and around the statue, matching the luminous wind-swept silk in Aureole.
 * Moving the pointer ripples/parts the silk; holding pointer down gathers it smoothly.
 */
export function createSilkSystem(): SilkSystem {
  const group = new THREE.Group();

  const specs: SilkRibbonSpec[] = [
    // Sweeping upper-right floating white-silver chiffon veils behind wings
    {
      pos: [1.18, 1.38, -0.46],
      rot: [0.36, -0.14, 0.16],
      length: 9.2,
      width: 1.55,
      phase: 0.4,
      speed: 0.78,
      amp: 0.30,
      opacity: 0.85,
    },
    {
      pos: [1.50, 0.96, -0.22],
      rot: [0.58, -0.1, 0.08],
      length: 8.4,
      width: 1.25,
      phase: 1.9,
      speed: 0.88,
      amp: 0.24,
      opacity: 0.78,
    },
    // Long continuous mid-upper wind veil curving across behind shoulders/halo
    {
      pos: [0.15, 0.92, -0.78],
      rot: [0.28, 0.08, -0.06],
      length: 9.8,
      width: 1.65,
      phase: 3.1,
      speed: 0.65,
      amp: 0.26,
      opacity: 0.58,
    },
    // Lower-left floating white-silver wave rising from left edge (like PLUME & Hero)
    {
      pos: [-1.55, -0.72, -0.22],
      rot: [-0.72, 0.16, 0.14],
      length: 8.2,
      width: 1.35,
      phase: 4.5,
      speed: 0.74,
      amp: 0.28,
      opacity: 0.82,
    },
    // Foreground subtle glossy liquid wave across lower-left
    {
      pos: [-1.25, -1.12, 0.48],
      rot: [-0.78, 0.08, -0.05],
      length: 7.4,
      width: 1.15,
      phase: 5.7,
      speed: 0.82,
      amp: 0.22,
      opacity: 0.52,
    },
    // Upper-left billowing air ribbon drifting behind upper left wing
    {
      pos: [-1.35, 1.32, -0.68],
      rot: [0.46, 0.18, 0.22],
      length: 7.6,
      width: 1.25,
      phase: 1.2,
      speed: 0.62,
      amp: 0.22,
      opacity: 0.52,
    },
    // Lower-right trailing wisp behind sword & glass card
    {
      pos: [1.75, -0.76, -0.45],
      rot: [-0.45, -0.16, -0.12],
      length: 7.2,
      width: 1.15,
      phase: 6.2,
      speed: 0.7,
      amp: 0.24,
      opacity: 0.54,
    },
  ];

  const sharedPointer = new THREE.Vector2(0, 0);
  const sharedVel = new THREE.Vector2(0, 0);
  const materials: THREE.ShaderMaterial[] = [];

  const baseGeo = new THREE.PlaneGeometry(1, 1, 160, 26);

  specs.forEach((spec) => {
    const mat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uPhase: { value: spec.phase },
        uSpeed: { value: spec.speed },
        uAmp: { value: spec.amp },
        uOpacity: { value: spec.opacity },
        uGlobalAlpha: { value: 1.0 },
        uPointer: { value: sharedPointer },
        uPointerVel: { value: sharedVel },
        uGather: { value: 0.0 },
      },
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uPhase;
        uniform float uSpeed;
        uniform float uAmp;
        uniform vec2 uPointer;
        uniform vec2 uPointerVel;
        uniform float uGather;

        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        varying float vWake;

        void main() {
          vUv = uv;
          vec3 pos = position;

          float t = uTime * uSpeed + uPhase;

          // Long billowing wind-blown S-curves & silky ripples
          float w1 = sin(pos.x * 3.2 - t * 1.18 + pos.y * 1.6) * uAmp;
          float w2 = cos(pos.x * 6.8 + t * 0.90 - pos.y * 4.0) * (uAmp * 0.48);
          float w3 = sin(pos.x * 13.0 - t * 1.65 + pos.y * 6.2) * (uAmp * 0.16);
          float twist = sin(pos.x * 1.9 + t * 0.55) * pos.y * 0.36;

          pos.z += w1 + w2 + w3;
          pos.y += sin(pos.x * 2.3 - t * 0.75) * 0.15 + twist;

          float dzdx = cos(pos.x * 3.2 - t * 1.18 + pos.y * 1.6) * 3.2 * uAmp
                     - sin(pos.x * 6.8 + t * 0.90 - pos.y * 4.0) * 6.8 * (uAmp * 0.48);
          float dzdy = cos(pos.x * 3.2 - t * 1.18 + pos.y * 1.6) * 1.6 * uAmp
                     + sin(pos.x * 6.8 + t * 0.90 - pos.y * 4.0) * 4.0 * (uAmp * 0.48);

          vec4 worldPos = modelMatrix * vec4(pos, 1.0);
          vec4 clipPos = projectionMatrix * viewMatrix * worldPos;
          vec2 ndc = clipPos.xy / max(clipPos.w, 0.001);

          // Interactive pointer physics: part/ripple on move, gather on hold
          vec2 delta = ndc - uPointer;
          float dist = length(delta);
          float influence = exp(-dist * dist * 5.2);

          vec2 dir = normalize(delta + vec2(0.0001));
          float wakeRipple = sin(dist * 24.0 - uTime * 6.5) * influence * 0.15;

          float pushPull = mix(0.45, -0.72, uGather);
          worldPos.xy += dir * influence * pushPull;
          worldPos.z += influence * mix(0.28, 0.58, uGather) + wakeRipple;
          worldPos.xy += uPointerVel * influence * 0.38;

          vWake = influence;

          vec3 perturbedNormal = normalize(vec3(-dzdx, -dzdy, 1.0));
          vNormalView = normalize(normalMatrix * perturbedNormal);
          vec4 mvPos = viewMatrix * worldPos;
          vViewPos = -mvPos.xyz;

          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform float uOpacity;
        uniform float uGlobalAlpha;
        uniform float uGather;

        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        varying float vWake;

        void main() {
          vec3 N = normalize(vNormalView);
          vec3 V = normalize(vViewPos);
          if (!gl_FrontFacing) N = -N;

          float ndotv = abs(dot(N, V));
          float fresnel = pow(1.0 - ndotv, 1.85);

          vec3 L1 = normalize(vec3(-0.35, 0.85, 0.55));
          vec3 L2 = normalize(vec3(0.65, -0.20, 0.65));
          vec3 H1 = normalize(L1 + V);
          vec3 H2 = normalize(L2 + V);

          float spec1 = pow(max(dot(N, H1), 0.0), 18.0);
          float spec2 = pow(max(dot(N, H2), 0.0), 12.0);

          // Smooth flowing liquid satin sheen (subtle longitudinal shimmer without harsh banding)
          float strand = 0.5 + 0.5 * sin(vUv.y * 42.0 + sin(vUv.x * 16.0 + uTime * 0.4) * 2.2);
          float weave = mix(0.92, 1.08, strand);

          // Crisp luminous outer ribbon hem + smooth edge fade
          float edgeY = smoothstep(0.0, 0.18, vUv.y) * smoothstep(1.0, 0.82, vUv.y);
          float edgeHem = (smoothstep(0.22, 0.05, vUv.y) + smoothstep(0.78, 0.95, vUv.y)) * edgeY;
          float edgeX = smoothstep(0.0, 0.14, vUv.x) * smoothstep(1.0, 0.86, vUv.x);

          float foldBright = pow(1.0 - clamp(ndotv * 1.15, 0.0, 1.0), 1.45);

          float intensity = (0.05 + foldBright * 0.44 + edgeHem * 0.36 + spec1 * 0.92 + spec2 * 0.35 + vWake * (0.28 + uGather * 0.42)) * weave;
          float mask = edgeY * edgeX * uOpacity * uGlobalAlpha;
          vec3 whiteAir = mix(vec3(0.68, 0.74, 0.84), vec3(0.99, 0.99, 1.0), clamp(spec1 + fresnel * 0.65 + edgeHem * 0.4, 0.0, 1.0));

          // AdditiveBlending renders RGB directly without darkening background clouds; dark folds stay completely transparent
          float outAlpha = clamp(intensity * mask * 0.86, 0.0, 0.78);
          gl_FragColor = vec4(whiteAir * outAlpha, outAlpha);
        }
      `,
    });

    const mesh = new THREE.Mesh(baseGeo, mat);
    mesh.position.set(...spec.pos);
    mesh.rotation.set(...spec.rot);
    mesh.scale.set(spec.length, spec.width, 1);
    mesh.renderOrder = spec.pos[2] > 0 ? 4 : 1;

    group.add(mesh);
    materials.push(mat);
  });

  return {
    group,
    update(time, pointerNdc, pointerVel, gather, alpha) {
      sharedPointer.copy(pointerNdc);
      sharedVel.copy(pointerVel);
      materials.forEach((mat) => {
        mat.uniforms.uTime.value = time;
        mat.uniforms.uGather.value = gather;
        mat.uniforms.uGlobalAlpha.value = alpha;
      });
    },
  };
}
