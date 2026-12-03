import * as THREE from 'three';
import angelRgbaUrl from '../assets/angel-statue.png';
import angelDepthUrl from '../assets/angel-depth.png';
import type { AnchorKey } from '../data/siteData';
import { buildSculptedReliefFromAssets } from './sculptFromPhoto';

export interface PulseUniforms {
  uPulseProgress: { value: number };
  uPulseStrength: { value: number };
  uPulseOrigin: { value: THREE.Vector3 };
  uWingSpread: { value: number };
  uFlapImpulse: { value: number };
  uTime: { value: number };
  uEntryReveal: { value: number };
}

export interface AngelRig {
  root: THREE.Group;
  anchors: Record<AnchorKey, THREE.Object3D>;
  hitMeshes: THREE.Object3D[];
  pulseUniforms: PulseUniforms;
  ready: Promise<void>;
  setWingSpread: (spread: number, time: number, flapImpulse?: number) => void;
  setReveal: (reveal: number) => void;
}

function attachAngelShader(
  material: THREE.MeshStandardMaterial,
  uniforms: PulseUniforms
) {
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uPulseProgress = uniforms.uPulseProgress;
    shader.uniforms.uPulseStrength = uniforms.uPulseStrength;
    shader.uniforms.uPulseOrigin = uniforms.uPulseOrigin;
    shader.uniforms.uWingSpread = uniforms.uWingSpread;
    shader.uniforms.uFlapImpulse = uniforms.uFlapImpulse;
    shader.uniforms.uTime = uniforms.uTime;
    shader.uniforms.uEntryReveal = uniforms.uEntryReveal;

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uWingSpread;
        uniform float uFlapImpulse;
        uniform float uPulseProgress;
        uniform float uTime;
        varying vec3 vLocalPulsePos;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        // Strictly preserve body, head, shoulders, arms, forearms, cloth & sword (absX <= 0.205 or below waist)
        // Bend/fly ONLY the outer half-wings smoothly around mid-wing arch hinge!
        float side = sign(uv.x - 0.5);
        float absX = abs(uv.x - 0.5);
        float halfWingMask = smoothstep(0.205, 0.31, absX) * smoothstep(0.50, 0.62, uv.y);

        vec3 wingPivot = vec3(side * 0.88, 1.32, -0.10);
        vec3 rel = transformed - wingPivot;

        float breathe = sin(uTime * 0.85 + absX * 2.4) * 0.035;
        float flapRoll = uFlapImpulse * 0.34 + (uWingSpread - 0.88) * 0.24 + breathe;
        float flapYaw = uFlapImpulse * 0.38 + (1.0 - uWingSpread) * 0.30;

        float cR = cos(-side * flapRoll);
        float sR = sin(-side * flapRoll);
        vec3 rolled = rel;
        rolled.x = rel.x * cR - rel.y * sR;
        rolled.y = rel.x * sR + rel.y * cR;

        float cY = cos(side * flapYaw);
        float sY = sin(side * flapYaw);
        vec3 swept = rolled;
        swept.x = rolled.x * cY + rolled.z * sY;
        swept.z = -rolled.x * sY + rolled.z * cY;

        transformed = mix(transformed, wingPivot + swept, halfWingMask);
        vLocalPulsePos = (modelMatrix * vec4(transformed, 1.0)).xyz;`
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
        uniform float uPulseProgress;
        uniform float uPulseStrength;
        uniform float uEntryReveal;
        uniform vec3 uPulseOrigin;
        varying vec3 vLocalPulsePos;`
      )
      .replace(
        '#include <dithering_fragment>',
        `
        // Sculpted creamy white-chocolate / cocoa-butter ivory finish with warm recessed depth
        float baseLum = clamp(dot(gl_FragColor.rgb, vec3(0.299, 0.587, 0.114)), 0.0, 1.0);
        float curve = pow(baseLum, 0.46);
        vec3 cocoaShadow = vec3(0.49, 0.40, 0.31);
        vec3 whiteChocolate = vec3(0.95, 0.89, 0.77);
        vec3 creamHighlight = vec3(0.995, 0.97, 0.91);
        vec3 sculpted = mix(cocoaShadow, whiteChocolate, smoothstep(0.05, 0.70, curve));
        sculpted = mix(sculpted, creamHighlight, smoothstep(0.66, 1.0, curve));
        gl_FragColor.rgb = sculpted;
        gl_FragColor.rgb *= uEntryReveal;
        gl_FragColor.a *= uEntryReveal;
        if (uPulseStrength > 0.001) {
          float dist = length(vLocalPulsePos - uPulseOrigin);
          float waveRadius = uPulseProgress * 3.4;
          float band = exp(-abs(dist - waveRadius) * 5.2);
          float trail = exp(-max(0.0, waveRadius - dist) * 1.9) * 0.28;
          vec3 pulseCol = vec3(0.96, 0.96, 0.99) * (band * 1.25 + trail) * uPulseStrength;
          gl_FragColor.rgb += pulseCol;
        }
        #include <dithering_fragment>`
      );
  };
  material.customProgramCacheKey = () => 'aureole-halfwing-pbr-v7';
}

export function buildAngelRig(): AngelRig {
  const root = new THREE.Group();
  const hitMeshes: THREE.Object3D[] = [];

  const pulseUniforms: PulseUniforms = {
    uPulseProgress: { value: 0.0 },
    uPulseStrength: { value: 0.0 },
    uPulseOrigin: { value: new THREE.Vector3(0, 0.65, 0.35) },
    uWingSpread: { value: 0.88 },
    uFlapImpulse: { value: 0.0 },
    uTime: { value: 0.0 },
    uEntryReveal: { value: 0.0 },
  };

  const worldWidth = 3.65;
  const worldHeight = 4.60;
  const sculptureCenterY = 0.18;

  let statueMesh: THREE.Mesh | null = null;
  let statueMat: THREE.MeshStandardMaterial | null = null;

  const ready = buildSculptedReliefFromAssets(
    angelRgbaUrl,
    angelDepthUrl,
    worldWidth,
    worldHeight
  ).then((asset) => {
    const mat = new THREE.MeshStandardMaterial({
      map: asset.colorMap,
      normalMap: asset.normalMap,
      normalScale: new THREE.Vector2(0.65, 0.65),
      roughnessMap: asset.roughnessMap,
      roughness: 0.56,
      metalness: 0.14,
      alphaMap: asset.alphaMap,
      alphaTest: 0.16,
      transparent: true,
      depthWrite: false,
      envMapIntensity: 1.15,
    });
    attachAngelShader(mat, pulseUniforms);

    const mesh = new THREE.Mesh(asset.geometry, mat);
    mesh.position.set(0, sculptureCenterY, 0);
    mesh.renderOrder = 2;
    mesh.visible = false;
    root.add(mesh);
    hitMeshes.push(mesh);
    statueMesh = mesh;
    statueMat = mat;
  });

  // Exact calibrated world anchors matching angel-statue.png
  const swordAnchor = new THREE.Object3D();
  swordAnchor.position.set(0.69, -0.23, 0.42);
  root.add(swordAnchor);

  const wingsAnchor = new THREE.Object3D();
  wingsAnchor.position.set(-1.06, 1.56, -0.02);
  root.add(wingsAnchor);

  const clothAnchor = new THREE.Object3D();
  clothAnchor.position.set(-0.04, -0.74, 0.52);
  root.add(clothAnchor);

  const headAnchor = new THREE.Object3D();
  headAnchor.position.set(0.0, 1.51, 0.50);
  root.add(headAnchor);

  return {
    root,
    anchors: {
      sword: swordAnchor,
      wings: wingsAnchor,
      cloth: clothAnchor,
      head: headAnchor,
    },
    hitMeshes,
    pulseUniforms,
    ready,
    setWingSpread(spread: number, time: number, flapImpulse = 0) {
      pulseUniforms.uWingSpread.value = THREE.MathUtils.clamp(spread, 0.4, 1.15);
      pulseUniforms.uFlapImpulse.value = flapImpulse;
      pulseUniforms.uTime.value = time;
    },
    setReveal(reveal: number) {
      const clamped = THREE.MathUtils.clamp(reveal, 0, 1);
      pulseUniforms.uEntryReveal.value = clamped;
      if (statueMesh && statueMat) {
        statueMesh.visible = clamped > 0.01;
        statueMat.depthWrite = clamped > 0.45;
      }
    },
  };
}
