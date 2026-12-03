import * as THREE from 'three';
import {
  CRAFT_ITEMS,
  STATIC_CAMERA_PRESETS,
  WORK_ITEMS,
  type AnchorKey,
  type CameraPreset,
  type ChapterId,
} from '../data/siteData';
import { buildAngelRig, type AngelRig } from './buildAngel';
import {
  createAirMotes,
  createChestShockwave,
  createFloatingAirVeil,
  createGodRaysMesh,
  createHaloMesh,
  createSilkSystem,
  type SilkSystem,
} from './shaders';
import { createStudioEnvMap } from './textures';

export interface StageState {
  chapter: ChapterId;
  workIndex: number; // 0..4
  craftStep: number; // -1 (intro) or 0..3
  isMobile: boolean;
}

export interface ReticlePoint {
  x: number;
  y: number;
  visible: boolean;
}

export class AureoleStage {
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private angelRig: AngelRig;
  private halo: ReturnType<typeof createHaloMesh>;
  private rays: ReturnType<typeof createGodRaysMesh>;
  private shockwave: ReturnType<typeof createChestShockwave>;
  private airVeil: ReturnType<typeof createFloatingAirVeil>;
  private airMotes: ReturnType<typeof createAirMotes>;
  private silk: SilkSystem;

  private raycaster = new THREE.Raycaster();
  private pointerNdc = new THREE.Vector2(0, 0);
  private smoothPointerNdc = new THREE.Vector2(0, 0);
  private pointerVel = new THREE.Vector2(0, 0);
  private isPointerDown = false;
  private gatherBlend = 0;

  private currentCamPos = new THREE.Vector3(0.05, 0.58, 4.95);
  private currentLookAt = new THREE.Vector3(0, 0.42, 0);
  private currentAngelPos = new THREE.Vector3(0.16, -0.12, 0);
  private currentAngelRotY = 0;
  private currentWingSpread = 0.88;
  private currentHaloAlpha = 1.0;
  private currentRayAlpha = 0.65;
  private currentSilkAlpha = 1.0;

  private haloFlare = 0;
  private pulseTimer = 99;
  private overAngel = false;
  private entryStarted = false;
  private entryElapsed = 0;
  private entryPulseFired = false;

  private state: StageState = {
    chapter: 'hero',
    workIndex: 0,
    craftStep: -1,
    isMobile: false,
  };

  private rafId = 0;
  private startTime = performance.now();
  private lastTime = performance.now();

  private onHoverAngelChange?: (hovering: boolean) => void;
  private onAnchorUpdate?: (anchor: ReticlePoint | null) => void;

  // Dynamic lights
  private rimKeyLight: THREE.DirectionalLight;
  private haloLight: THREE.PointLight;
  public readonly ready: Promise<void>;

  constructor(
    container: HTMLElement,
    callbacks?: {
      onHoverAngelChange?: (hovering: boolean) => void;
      onAnchorUpdate?: (anchor: ReticlePoint | null) => void;
    }
  ) {
    this.onHoverAngelChange = callbacks?.onHoverAngelChange;
    this.onAnchorUpdate = callbacks?.onAnchorUpdate;

    this.scene = new THREE.Scene();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;
    this.camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 40);
    this.camera.position.copy(this.currentCamPos);

    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.24;
    container.appendChild(this.renderer.domElement);

    // High-contrast studio environment map for deep dark metallic bronze highlights
    this.scene.environment = createStudioEnvMap(this.renderer);

    // Balanced celestial lighting matching sunlit cloud horizon & white-chocolate ivory angel
    const ambient = new THREE.AmbientLight(0xfff9f0, 1.34);
    this.scene.add(ambient);

    const hemi = new THREE.HemisphereLight(0xfffaf2, 0x9b8772, 0.92);
    this.scene.add(hemi);

    // Sculptural top-left warm ivory key light
    const keyLight = new THREE.DirectionalLight(0xfff8ed, 1.72);
    keyLight.position.set(-2.5, 4.4, 3.2);
    this.scene.add(keyLight);

    // Warm golden-ivory sun rim light behind angel matching sunset cloud horizon
    this.rimKeyLight = new THREE.DirectionalLight(0xffe4b8, 2.45);
    this.rimKeyLight.position.set(0.4, 3.4, -2.8);
    this.scene.add(this.rimKeyLight);

    // Soft creamy ivory edge fill from right
    const fillLight = new THREE.DirectionalLight(0xf7ebd6, 0.96);
    fillLight.position.set(3.4, 0.2, 2.5);
    this.scene.add(fillLight);

    // Soft warm-ivory halo light behind crown
    this.haloLight = new THREE.PointLight(0xfff1d6, 1.15, 6.0, 1.8);
    this.haloLight.position.set(0, 1.88, -0.85);
    this.scene.add(this.haloLight);

    // Build Angel Rig
    this.angelRig = buildAngelRig();
    this.ready = this.angelRig.ready;
    this.scene.add(this.angelRig.root);

    // Attach Halo, God Rays & Chest Shockwave directly into angelRig.root behind/around the figure
    this.halo = createHaloMesh();
    this.halo.mesh.position.set(0.0, 1.54, -0.18);
    this.angelRig.root.add(this.halo.mesh);

    this.rays = createGodRaysMesh();
    this.rays.mesh.position.set(0.0, 1.50, -0.68);
    this.angelRig.root.add(this.rays.mesh);

    this.shockwave = createChestShockwave();
    this.angelRig.root.add(this.shockwave.mesh);

    // Floating white-air background veil & wind-drifted atmospheric dust motes
    this.airVeil = createFloatingAirVeil();
    this.scene.add(this.airVeil.mesh);

    this.airMotes = createAirMotes();
    this.scene.add(this.airMotes.points);

    // Interactive Liquid Silk Ribbons
    this.silk = createSilkSystem();
    this.scene.add(this.silk.group);

    this.handleResize = this.handleResize.bind(this);
    this.loop = this.loop.bind(this);
    window.addEventListener('resize', this.handleResize);

    this.rafId = requestAnimationFrame(this.loop);
  }

  public setState(next: StageState) {
    this.state = next;
  }

  public setPointer(ndcX: number, ndcY: number, isDown: boolean) {
    this.pointerVel.set(
      THREE.MathUtils.clamp((ndcX - this.pointerNdc.x) * 8.0, -0.35, 0.35),
      THREE.MathUtils.clamp((ndcY - this.pointerNdc.y) * 8.0, -0.35, 0.35)
    );
    this.pointerNdc.set(ndcX, ndcY);
    this.isPointerDown = isDown;
  }

  public triggerRingPulse() {
    this.haloFlare = 1.0;
    this.pulseTimer = 0.0;
  }

  /**
   * Starts the cinematic angel rise & halo ignition sequence once the preloader reveals the stage.
   */
  public beginEntryAnimation() {
    this.entryStarted = true;
    this.entryElapsed = 0;
    this.entryPulseFired = false;
  }

  public isHoveringAngel(): boolean {
    return this.overAngel;
  }

  public hitTestAngel(ndcX: number, ndcY: number): boolean {
    if (this.angelRig.hitMeshes.length === 0) return false;
    this.raycaster.setFromCamera(new THREE.Vector2(ndcX, ndcY), this.camera);
    return this.raycaster.intersectObjects(this.angelRig.hitMeshes, true).length > 0;
  }

  /**
   * Captures a tight tone-mapped portrait render of the bronze angel statue
   * for the Hero "THE CRAFT" thumbnail card.
   */
  public captureCraftPortrait(): string {
    const prevAngelPos = this.angelRig.root.position.clone();
    const prevAngelScale = this.angelRig.root.scale.clone();
    const prevAngelRot = this.angelRig.root.rotation.y;
    const prevHaloAlpha = this.halo.uniforms.uAlpha.value;
    const prevRayAlpha = this.rays.uniforms.uAlpha.value;
    const prevEntryReveal = this.angelRig.pulseUniforms.uEntryReveal.value;

    const thumbW = 320;
    const thumbH = 390;
    const prevSize = new THREE.Vector2();
    this.renderer.getSize(prevSize);

    this.angelRig.root.position.set(0, 0, 0);
    this.angelRig.root.scale.set(1, 1, 1);
    this.angelRig.root.rotation.y = 0;
    this.angelRig.setWingSpread(0.92, 0, 0);
    this.angelRig.pulseUniforms.uEntryReveal.value = 1.0;
    this.angelRig.setReveal(1.0);
    this.halo.uniforms.uAlpha.value = 0.22;
    this.rays.uniforms.uAlpha.value = 0.65;
    this.silk.group.visible = false;
    this.airMotes.points.visible = false;

    const thumbCam = new THREE.PerspectiveCamera(34, thumbW / thumbH, 0.1, 20);
    thumbCam.position.set(0, 0.85, 2.75);
    thumbCam.lookAt(0, 0.78, 0);

    this.renderer.setSize(thumbW, thumbH, false);
    this.renderer.render(this.scene, thumbCam);
    const dataUrl = this.renderer.domElement.toDataURL('image/png');

    this.renderer.setSize(prevSize.x, prevSize.y, false);
    this.silk.group.visible = true;
    this.airMotes.points.visible = true;
    this.angelRig.root.position.copy(prevAngelPos);
    this.angelRig.root.scale.copy(prevAngelScale);
    this.angelRig.root.rotation.y = prevAngelRot;
    this.angelRig.setReveal(prevEntryReveal);
    this.halo.uniforms.uAlpha.value = prevHaloAlpha;
    this.rays.uniforms.uAlpha.value = prevRayAlpha;
    this.renderer.render(this.scene, this.camera);

    return dataUrl;
  }

  private getTargetPreset(): CameraPreset {
    const { chapter, workIndex, craftStep, isMobile } = this.state;
    let preset: CameraPreset;

    if (chapter === 'work') {
      preset = WORK_ITEMS[workIndex]?.camera ?? WORK_ITEMS[0].camera;
    } else if (chapter === 'craft' && craftStep >= 0) {
      preset = CRAFT_ITEMS[craftStep]?.camera ?? STATIC_CAMERA_PRESETS.craftIntro;
    } else if (chapter === 'craft') {
      preset = STATIC_CAMERA_PRESETS.craftIntro;
    } else {
      preset =
        STATIC_CAMERA_PRESETS[
          chapter as keyof typeof STATIC_CAMERA_PRESETS
        ] ?? STATIC_CAMERA_PRESETS.hero;
    }

    if (!isMobile) return preset;

    // Responsive mobile framing centers the figure nicely
    return {
      ...preset,
      pos: [preset.pos[0] * 0.25, preset.pos[1] + 0.1, preset.pos[2] + 0.85],
      look: [0, preset.look[1], 0],
      angelX: (preset.angelX ?? 0) * 0.15,
    };
  }

  private handleResize() {
    const parent = this.renderer.domElement.parentElement;
    if (!parent) return;
    const width = parent.clientWidth || window.innerWidth;
    const height = parent.clientHeight || window.innerHeight;
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  }

  private loop(now: number) {
    this.rafId = requestAnimationFrame(this.loop);

    const dt = Math.min(0.05, (now - this.lastTime) / 1000);
    this.lastTime = now;
    const t = (now - this.startTime) / 1000;

    // Smooth pointer inertia & gather state
    const damp = 1 - Math.exp(-9.0 * dt);
    this.smoothPointerNdc.lerp(this.pointerNdc, damp);
    this.pointerVel.multiplyScalar(Math.exp(-8.0 * dt));
    this.gatherBlend = THREE.MathUtils.lerp(
      this.gatherBlend,
      this.isPointerDown ? 1.0 : 0.0,
      1 - Math.exp(-7.5 * dt)
    );

    // Phased Starting Choreography matching reference video:
    // 0.0s - 0.9s: Glowing clouds & UI appear first (angel hidden)
    // 0.9s - 1.5s: Halo & volumetric god rays ignite behind head center
    // 1.3s - 2.4s: Angel emerges out of shadow, wings unfurl, silk streams outward
    let angelEase = 0.0;
    let haloEase = 0.0;
    let silkEase = 0.0;

    if (this.entryStarted) {
      this.entryElapsed += dt;
      // If user already scrolled down past hero, finish reveal briskly
      if (this.state.chapter !== 'hero' && this.entryElapsed < 2.4) {
        this.entryElapsed = 2.4;
      }

      const hP = THREE.MathUtils.clamp((this.entryElapsed - 0.85) / 0.75, 0, 1);
      haloEase = 1 - Math.pow(1 - hP, 3);

      const aP = THREE.MathUtils.clamp((this.entryElapsed - 1.25) / 1.15, 0, 1);
      angelEase = 1 - Math.pow(1 - aP, 3.6);

      const sP = THREE.MathUtils.clamp((this.entryElapsed - 1.15) / 1.25, 0, 1);
      silkEase = 1 - Math.pow(1 - sP, 3);

      if (!this.entryPulseFired && this.entryElapsed > 1.35) {
        this.entryPulseFired = true;
        this.haloFlare = 1.15;
        this.pulseTimer = 0.0;
      }
    }
    this.angelRig.setReveal(angelEase);

    // Resolve chapter camera preset
    const target = this.getTargetPreset();
    const camDamp = 1 - Math.exp(-4.6 * dt);

    const parallaxX = this.smoothPointerNdc.x * 0.14;
    const parallaxY = this.smoothPointerNdc.y * 0.09;
    const entryCamZ = (1 - angelEase) * 0.55;
    const entryCamY = (1 - angelEase) * 0.14;

    const desiredPos = new THREE.Vector3(
      target.pos[0] + parallaxX,
      target.pos[1] + parallaxY + entryCamY,
      target.pos[2] + entryCamZ
    );
    const desiredLook = new THREE.Vector3(
      target.look[0] + parallaxX * 0.25,
      target.look[1] + parallaxY * 0.25,
      target.look[2]
    );

    this.currentCamPos.lerp(desiredPos, camDamp);
    this.currentLookAt.lerp(desiredLook, camDamp);
    this.camera.position.copy(this.currentCamPos);
    this.camera.lookAt(this.currentLookAt);

    // Angel transform interpolation + subtle rise on emergence
    const entryRiseY = (1 - angelEase) * -0.42;
    const entryScale = 0.94 + angelEase * 0.06;
    const entrySpinY = (1 - angelEase) * -0.10;

    const desiredAngelPos = new THREE.Vector3(
      target.angelX ?? 0,
      (target.angelY ?? 0) + entryRiseY,
      0
    );
    this.currentAngelPos.lerp(desiredAngelPos, camDamp);
    this.angelRig.root.position.copy(this.currentAngelPos);
    this.angelRig.root.scale.setScalar(entryScale);

    this.currentAngelRotY = THREE.MathUtils.lerp(
      this.currentAngelRotY,
      (target.angelRotY ?? 0) + entrySpinY + this.smoothPointerNdc.x * 0.08,
      camDamp
    );
    this.angelRig.root.rotation.y = this.currentAngelRotY;

    const targetWingSpread = THREE.MathUtils.lerp(
      0.56,
      target.wingSpread ?? 0.85,
      angelEase
    );
    this.currentWingSpread = THREE.MathUtils.lerp(
      this.currentWingSpread,
      targetWingSpread,
      camDamp
    );

    // Halo click pulse + chest shockwave + 3D wing flap surge decay
    this.haloFlare *= Math.exp(-2.8 * dt);
    let flapImpulse = 0;
    if (this.pulseTimer < 2.2) {
      this.pulseTimer += dt;
      this.angelRig.pulseUniforms.uPulseProgress.value = this.pulseTimer;
      this.angelRig.pulseUniforms.uPulseStrength.value = Math.max(
        0,
        1.0 - this.pulseTimer / 1.85
      );
      const wingT = THREE.MathUtils.clamp(this.pulseTimer / 1.65, 0, 1);
      flapImpulse = Math.sin(wingT * Math.PI) * Math.exp(-wingT * 0.85) * 1.45;
      this.angelRig.pulseUniforms.uPulseOrigin.value.set(
        this.currentAngelPos.x,
        this.currentAngelPos.y + 0.78,
        this.currentAngelPos.z + 0.15
      );
      const shockP = THREE.MathUtils.clamp(this.pulseTimer / 1.35, 0, 1);
      this.shockwave.uniforms.uProgress.value = 1 - Math.pow(1 - shockP, 2.5);
      this.shockwave.uniforms.uAlpha.value = (1 - shockP) * 0.95;
    } else {
      this.angelRig.pulseUniforms.uPulseStrength.value = 0;
      this.shockwave.uniforms.uAlpha.value = 0;
    }
    this.angelRig.setWingSpread(this.currentWingSpread, t, flapImpulse);

    // Halo ignites BEFORE angel emerges, then rays & silk stream outward
    this.halo.mesh.scale.setScalar(0.84 + haloEase * 0.16);
    this.currentHaloAlpha = THREE.MathUtils.lerp(
      this.currentHaloAlpha,
      (target.haloAlpha ?? 0.85) * haloEase,
      camDamp
    );
    this.currentRayAlpha = THREE.MathUtils.lerp(
      this.currentRayAlpha,
      (target.rayAlpha ?? 0.6) * haloEase,
      camDamp
    );
    this.currentSilkAlpha = THREE.MathUtils.lerp(
      this.currentSilkAlpha,
      (target.silkAlpha ?? 0.85) * silkEase,
      camDamp
    );

    // Update shaders & lights
    this.halo.uniforms.uTime.value = t;
    this.halo.uniforms.uAlpha.value = this.currentHaloAlpha;
    this.halo.uniforms.uFlare.value = this.haloFlare;
    this.halo.mesh.rotation.z = t * 0.025;

    this.rays.uniforms.uTime.value = t;
    this.rays.uniforms.uAlpha.value = this.currentRayAlpha;
    this.rays.uniforms.uFlare.value = this.haloFlare;

    this.airVeil.uniforms.uTime.value = t;
    this.airVeil.uniforms.uAlpha.value = 0.55 + this.currentSilkAlpha * 0.45;
    this.airMotes.update(t, 0.5 + this.currentSilkAlpha * 0.5);

    this.haloLight.intensity =
      (1.8 + this.currentHaloAlpha * 1.4 + this.haloFlare * 5.2) *
      (1 + Math.sin(t * 1.4) * 0.05);
    this.rimKeyLight.intensity = 3.2 + this.haloFlare * 2.2;

    this.silk.update(
      t,
      this.smoothPointerNdc,
      this.pointerVel,
      this.gatherBlend,
      this.currentSilkAlpha
    );

    // Raycast against statue for "RING" interactive cursor
    if (!this.state.isMobile) {
      this.raycaster.setFromCamera(this.pointerNdc, this.camera);
      const hits = this.raycaster.intersectObjects(this.angelRig.hitMeshes, true);
      const nextOver = hits.length > 0;
      if (nextOver !== this.overAngel) {
        this.overAngel = nextOver;
        this.onHoverAngelChange?.(nextOver);
      }
    }

    // Project Craft anchor point to screen coordinates for SVG leader line & reticle
    if (this.state.chapter === 'craft' && this.state.craftStep >= 0 && this.onAnchorUpdate) {
      const craftItem = CRAFT_ITEMS[this.state.craftStep];
      if (craftItem) {
        const anchorObj = this.angelRig.anchors[craftItem.anchorKey as AnchorKey];
        const worldVec = new THREE.Vector3();
        anchorObj.getWorldPosition(worldVec);
        worldVec.project(this.camera);

        const width = this.renderer.domElement.clientWidth || window.innerWidth;
        const height = this.renderer.domElement.clientHeight || window.innerHeight;
        const sx = (worldVec.x * 0.5 + 0.5) * width;
        const sy = (-worldVec.y * 0.5 + 0.5) * height;
        this.onAnchorUpdate({
          x: sx,
          y: sy,
          visible: worldVec.z < 1.0,
        });
      }
    } else {
      this.onAnchorUpdate?.(null);
    }

    this.renderer.render(this.scene, this.camera);
  }

  public dispose() {
    cancelAnimationFrame(this.rafId);
    window.removeEventListener('resize', this.handleResize);
    this.renderer.dispose();
    if (this.renderer.domElement.parentElement) {
      this.renderer.domElement.parentElement.removeChild(
        this.renderer.domElement
      );
    }
  }
}
