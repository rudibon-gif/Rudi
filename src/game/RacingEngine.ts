import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CAR_CATALOG, PILLAR_META, TARGET_DISTANCE, filterQuestionsByMode } from './data';
import { soundEngine } from './sound';
import {
  CarSpec,
  HudToastMessage,
  LearningMode,
  LiveTelemetry,
  SceneState,
  StemPillar,
  StemQuestion
} from './types';

const LANE_X = [-3.4, 0, 3.4] as const;

// Pre-allocated math helpers outside the animation loop to avoid GC churn
const _targetCamPos = new THREE.Vector3();
const _lookAtPos = new THREE.Vector3();

interface ActiveObstacle {
  mesh: THREE.Group;
  type: 'barrier' | 'cone' | 'quiz';
  lane: number;
  hit: boolean;
  pillar?: StemPillar;
}

export interface EngineCallbacks {
  onTelemetry: (telemetry: LiveTelemetry) => void;
  onTriggerQuiz: (question: StemQuestion) => void;
  onToast: (toast: HudToastMessage) => void;
  onGameOver: (telemetry: LiveTelemetry) => void;
  onVictory: (telemetry: LiveTelemetry) => void;
  onContextLost: (lost: boolean) => void;
}

export class RacingEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;

  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private renderer: THREE.WebGLRenderer;
  private envRenderTarget: THREE.WebGLRenderTarget | null = null;
  private clock = new THREE.Clock();
  private isSoftwareGl = false;

  private frameId = 0;
  private disposed = false;
  private contextLost = false;

  private sceneState: SceneState = 'SPLASH';
  private selectedCarIdx = 0;
  private learningMode: LearningMode = 'ALL_STEM';
  private playerLane = 1;

  // Gameplay physics & STEM metrics
  private score = 0;
  private distanceTraveled = 0;
  private policeDistance = 72;
  private turboTimer = 0;
  private slowTimer = 0;
  private shakeTimer = 0;
  private elapsedRaceSec = 0;
  private currentSpeedMs = 0;
  private prevSpeedMs = 0;
  private streak = 0;
  private nextSpawnZ = -48;
  private spawnCounter = 0;
  private usedQuestionIds: string[] = [];
  private toastCounter = 0;
  private lastTelemetryEmit = 0;

  // 3D Actors & World Props
  private playerCarGroup: THREE.Group | null = null;
  private policeCarGroup: THREE.Group | null = null;
  private playerWheels: THREE.Group[] = [];
  private policeWheels: THREE.Group[] = [];
  private policeRedLight: THREE.PointLight | null = null;
  private policeBlueLight: THREE.PointLight | null = null;
  private policeRedMat: THREE.MeshBasicMaterial | null = null;
  private policeBlueMat: THREE.MeshBasicMaterial | null = null;
  private turboFlameLeft: THREE.Mesh | null = null;
  private turboFlameRight: THREE.Mesh | null = null;
  private roadLines: THREE.Mesh[] = [];
  private sceneryObjects: THREE.Object3D[] = [];
  private activeObstacles: ActiveObstacle[] = [];
  private finishLineMesh: THREE.Group | null = null;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = this.detectSoftwareWebGL();

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x7dd3fc);
    this.scene.fog = new THREE.FogExp2(0x93c5fd, 0.011);

    const width = Math.max(1, container.clientWidth);
    const height = Math.max(1, container.clientHeight);
    this.camera = new THREE.PerspectiveCamera(60, width / height, 0.1, 220);
    this.camera.position.set(3.8, 4.4, 10.5);

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance'
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.setSize(width, height);
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';

    container.appendChild(this.renderer.domElement);

    // Procedural Studio Environment Map
    const pmremGenerator = new THREE.PMREMGenerator(this.renderer);
    this.envRenderTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    this.scene.environment = this.envRenderTarget.texture;
    pmremGenerator.dispose();

    this.setupLighting();
    this.buildEnvironment();
    this.buildPlayerCar(CAR_CATALOG[this.selectedCarIdx]);
    this.buildPoliceCar();

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.renderer.domElement.addEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.addEventListener('webglcontextrestored', this.handleContextRestored);
    window.addEventListener('resize', this.handleResize);

    this.startLoop();
  }

  private detectSoftwareWebGL(): boolean {
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private handleContextLost = (e: Event) => {
    e.preventDefault();
    this.contextLost = true;
    this.callbacks.onContextLost(true);
  };

  private handleContextRestored = () => {
    this.contextLost = false;
    this.callbacks.onContextLost(false);
  };

  private setupLighting() {
    const hemiLight = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 0.85);
    hemiLight.position.set(0, 40, 0);
    this.scene.add(hemiLight);

    const dirLight = new THREE.DirectionalLight(0xfffbeb, 1.1);
    dirLight.position.set(18, 32, 16);
    dirLight.castShadow = true;
    dirLight.shadow.mapSize.width = 1024;
    dirLight.shadow.mapSize.height = 1024;
    dirLight.shadow.camera.near = 5;
    dirLight.shadow.camera.far = 90;
    const d = 22;
    dirLight.shadow.camera.left = -d;
    dirLight.shadow.camera.right = d;
    dirLight.shadow.camera.top = d;
    dirLight.shadow.camera.bottom = -d;
    dirLight.shadow.bias = -0.0005;
    dirLight.shadow.normalBias = 0.02;
    this.scene.add(dirLight);
  }

  private createCheckeredTexture(): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 64;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const size = 16;
      for (let y = 0; y < canvas.height; y += size) {
        for (let x = 0; x < canvas.width; x += size) {
          const isEven = (x / size + y / size) % 2 === 0;
          ctx.fillStyle = isEven ? '#f8fafc' : '#0f172a';
          ctx.fillRect(x, y, size, size);
        }
      }
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    return texture;
  }

  private createPillarLabelTexture(pillar: StemPillar, hexColor: number): THREE.CanvasTexture {
    const canvas = document.createElement('canvas');
    canvas.width = 128;
    canvas.height = 128;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      const colorCss = `#${hexColor.toString(16).padStart(6, '0')}`;
      ctx.fillStyle = '#0f172a';
      ctx.fillRect(0, 0, 128, 128);
      ctx.strokeStyle = colorCss;
      ctx.lineWidth = 10;
      ctx.strokeRect(8, 8, 112, 112);

      ctx.fillStyle = colorCss;
      ctx.font = 'bold 70px Outfit, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(pillar, 64, 68);
    }
    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.anisotropy = this.renderer.capabilities.getMaxAnisotropy();
    return texture;
  }

  private buildEnvironment() {
    // Ground field
    const ground = new THREE.Mesh(
      new THREE.PlaneGeometry(240, 320),
      new THREE.MeshLambertMaterial({ color: 0x16a34a })
    );
    ground.rotation.x = -Math.PI / 2;
    ground.position.set(0, -0.04, -100);
    ground.receiveShadow = true;
    this.scene.add(ground);

    // Asphalt Highway
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(11.6, 320),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.85, metalness: 0.05 })
    );
    road.rotation.x = -Math.PI / 2;
    road.position.set(0, 0, -100);
    road.receiveShadow = true;
    this.scene.add(road);

    // Side Curbs
    const curbGeo = new THREE.BoxGeometry(1.2, 0.24, 320);
    const curbMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.7 });
    const leftCurb = new THREE.Mesh(curbGeo, curbMat);
    leftCurb.position.set(-6.4, 0.12, -100);
    leftCurb.receiveShadow = true;
    this.scene.add(leftCurb);

    const rightCurb = new THREE.Mesh(curbGeo, curbMat);
    rightCurb.position.set(6.4, 0.12, -100);
    rightCurb.receiveShadow = true;
    this.scene.add(rightCurb);

    // Steel Guardrails
    const railGeo = new THREE.BoxGeometry(0.24, 0.52, 320);
    const railMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.6, roughness: 0.25 });
    const leftRail = new THREE.Mesh(railGeo, railMat);
    leftRail.position.set(-6.1, 0.55, -100);
    this.scene.add(leftRail);

    const rightRail = new THREE.Mesh(railGeo, railMat);
    rightRail.position.set(6.1, 0.55, -100);
    this.scene.add(rightRail);

    // Dashed Lane Dividers (+0.02 Y offset to avoid Z-fighting)
    const dashGeo = new THREE.PlaneGeometry(0.22, 3.2);
    const dashMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    for (let z = 20; z > -220; z -= 8) {
      const line1 = new THREE.Mesh(dashGeo, dashMat);
      line1.rotation.x = -Math.PI / 2;
      line1.position.set(-1.7, 0.02, z);
      this.scene.add(line1);
      this.roadLines.push(line1);

      const line2 = new THREE.Mesh(dashGeo, dashMat);
      line2.rotation.x = -Math.PI / 2;
      line2.position.set(1.7, 0.02, z);
      this.scene.add(line2);
      this.roadLines.push(line2);
    }

    // Urban Buildings & Roadside Trees
    const buildingColors = [0x38bdf8, 0xfbbf24, 0xf472b6, 0xa78bfa, 0x60a5fa, 0xfb923c, 0xe2e8f0];
    const trunkMat = new THREE.MeshLambertMaterial({ color: 0x78350f });
    const foliageMat = new THREE.MeshLambertMaterial({ color: 0x15803d });

    for (let z = 15; z > -220; z -= 14) {
      [-1, 1].forEach((side) => {
        const treeGroup = new THREE.Group();
        const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.3, 1.8, 8), trunkMat);
        trunk.position.y = 0.9;
        treeGroup.add(trunk);

        const foliage = new THREE.Mesh(new THREE.DodecahedronGeometry(1.35, 0), foliageMat);
        foliage.position.y = 2.4;
        foliage.castShadow = true;
        treeGroup.add(foliage);

        treeGroup.position.set(side * 8.2, 0, z + (side === 1 ? 3 : 0));
        this.scene.add(treeGroup);
        this.sceneryObjects.push(treeGroup);

        const bHeight = 8 + Math.random() * 14;
        const bWidth = 4.5 + Math.random() * 2.5;
        const bDepth = 5 + Math.random() * 3;
        const bColor = buildingColors[Math.floor(Math.random() * buildingColors.length)];

        const bMesh = new THREE.Mesh(
          new THREE.BoxGeometry(bWidth, bHeight, bDepth),
          new THREE.MeshStandardMaterial({ color: bColor, roughness: 0.75, metalness: 0.1 })
        );
        bMesh.position.set(side * (13.8 + Math.random() * 3), bHeight / 2, z);
        bMesh.castShadow = true;
        bMesh.receiveShadow = true;
        this.scene.add(bMesh);
        this.sceneryObjects.push(bMesh);
      });
    }
  }

  private createWheelMesh(): THREE.Group {
    const wheelGroup = new THREE.Group();
    const tire = new THREE.Mesh(
      new THREE.CylinderGeometry(0.42, 0.42, 0.32, 16),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.85, metalness: 0.05 })
    );
    tire.rotation.z = Math.PI / 2;
    wheelGroup.add(tire);

    const rim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.25, 0.25, 0.34, 12),
      new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.2 })
    );
    rim.rotation.z = Math.PI / 2;
    wheelGroup.add(rim);

    return wheelGroup;
  }

  private createContactShadow(): THREE.Mesh {
    const shadow = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 4.5),
      new THREE.MeshBasicMaterial({
        color: 0x020617,
        transparent: true,
        opacity: 0.38,
        depthWrite: false
      })
    );
    shadow.rotation.x = -Math.PI / 2;
    shadow.position.y = 0.025;
    return shadow;
  }

  private buildPlayerCar(carSpec: CarSpec) {
    if (this.playerCarGroup) {
      this.scene.remove(this.playerCarGroup);
    }
    this.playerWheels = [];
    const group = new THREE.Group();

    const bodyMat = new THREE.MeshPhysicalMaterial({
      color: carSpec.colorHex,
      metalness: 0.45,
      roughness: 0.22,
      clearcoat: 0.85,
      clearcoatRoughness: 0.12
    });
    const accentMat = new THREE.MeshStandardMaterial({
      color: carSpec.accentHex,
      metalness: 0.35,
      roughness: 0.3
    });
    const glassMat = new THREE.MeshStandardMaterial({
      color: 0x0f172a,
      metalness: 0.9,
      roughness: 0.08
    });

    group.add(this.createContactShadow());

    const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.95, 0.52, 4.1), bodyMat);
    lowerBody.position.y = 0.56;
    lowerBody.castShadow = true;
    group.add(lowerBody);

    const hood = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.24, 1.35), accentMat);
    hood.position.set(0, 0.84, -1.15);
    hood.rotation.x = 0.08;
    group.add(hood);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.52, 1.85), glassMat);
    cabin.position.set(0, 1.04, 0.15);
    cabin.castShadow = true;
    group.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.1, 1.25), bodyMat);
    roof.position.set(0, 1.31, 0.22);
    group.add(roof);

    const wingLeft = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.35, 0.28), bodyMat);
    wingLeft.position.set(-0.72, 0.98, 1.75);
    group.add(wingLeft);

    const wingRight = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.35, 0.28), bodyMat);
    wingRight.position.set(0.72, 0.98, 1.75);
    group.add(wingRight);

    const spoilerBlade = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.1, 0.38), accentMat);
    spoilerBlade.position.set(0, 1.16, 1.78);
    spoilerBlade.rotation.x = -0.12;
    group.add(spoilerBlade);

    const headLightMat = new THREE.MeshBasicMaterial({ color: 0xfef08a });
    const hlLeft = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.1), headLightMat);
    hlLeft.position.set(-0.65, 0.62, -2.06);
    group.add(hlLeft);

    const hlRight = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.14, 0.1), headLightMat);
    hlRight.position.set(0.65, 0.62, -2.06);
    group.add(hlRight);

    const tailLightMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const tlLeft = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.1), tailLightMat);
    tlLeft.position.set(-0.62, 0.65, 2.06);
    group.add(tlLeft);

    const tlRight = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.1), tailLightMat);
    tlRight.position.set(0.62, 0.65, 2.06);
    group.add(tlRight);

    const flameGeo = new THREE.ConeGeometry(0.22, 1.3, 10);
    flameGeo.rotateX(Math.PI / 2);
    const flameMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });

    this.turboFlameLeft = new THREE.Mesh(flameGeo, flameMat);
    this.turboFlameLeft.position.set(-0.48, 0.42, 2.65);
    this.turboFlameLeft.visible = false;
    group.add(this.turboFlameLeft);

    this.turboFlameRight = new THREE.Mesh(flameGeo, flameMat);
    this.turboFlameRight.position.set(0.48, 0.42, 2.65);
    this.turboFlameRight.visible = false;
    group.add(this.turboFlameRight);

    const wheelPositions: [number, number, number][] = [
      [-0.98, 0.42, -1.25],
      [0.98, 0.42, -1.25],
      [-0.98, 0.42, 1.25],
      [0.98, 0.42, 1.25]
    ];
    wheelPositions.forEach((pos) => {
      const w = this.createWheelMesh();
      w.position.set(...pos);
      group.add(w);
      this.playerWheels.push(w);
    });

    this.playerCarGroup = group;
    this.scene.add(group);
  }

  private buildPoliceCar() {
    const group = new THREE.Group();
    this.policeWheels = [];

    const blackMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.4, roughness: 0.3 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.25, roughness: 0.3 });
    const glassMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.85, roughness: 0.12 });

    group.add(this.createContactShadow());

    const mainBody = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.58, 4.25), blackMat);
    mainBody.position.y = 0.58;
    mainBody.castShadow = true;
    group.add(mainBody);

    const sideDoors = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.54, 1.85), whiteMat);
    sideDoors.position.set(0, 0.59, 0.05);
    group.add(sideDoors);

    const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.56, 2.0), glassMat);
    cabin.position.set(0, 1.1, 0.1);
    group.add(cabin);

    const roof = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.12, 1.65), whiteMat);
    roof.position.set(0, 1.4, 0.1);
    group.add(roof);

    const pushBar = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.45, 0.25), blackMat);
    pushBar.position.set(0, 0.55, -2.2);
    group.add(pushBar);

    const barBase = new THREE.Mesh(new THREE.BoxGeometry(1.25, 0.1, 0.28), blackMat);
    barBase.position.set(0, 1.5, 0.1);
    group.add(barBase);

    this.policeRedMat = new THREE.MeshBasicMaterial({ color: 0xef4444 });
    const redBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.24), this.policeRedMat);
    redBeacon.position.set(-0.32, 1.6, 0.1);
    group.add(redBeacon);

    this.policeBlueMat = new THREE.MeshBasicMaterial({ color: 0x3b82f6 });
    const blueBeacon = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.18, 0.24), this.policeBlueMat);
    blueBeacon.position.set(0.32, 1.6, 0.1);
    group.add(blueBeacon);

    this.policeRedLight = new THREE.PointLight(0xef4444, 3.5, 16);
    this.policeRedLight.position.set(-0.5, 2.2, -0.5);
    group.add(this.policeRedLight);

    this.policeBlueLight = new THREE.PointLight(0x3b82f6, 3.5, 16);
    this.policeBlueLight.position.set(0.5, 2.2, -0.5);
    group.add(this.policeBlueLight);

    const hlMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const hl1 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.1), hlMat);
    hl1.position.set(-0.65, 0.65, -2.14);
    group.add(hl1);

    const hl2 = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.1), hlMat);
    hl2.position.set(0.65, 0.65, -2.14);
    group.add(hl2);

    const wheelPositions: [number, number, number][] = [
      [-1.0, 0.42, -1.3],
      [1.0, 0.42, -1.3],
      [-1.0, 0.42, 1.3],
      [1.0, 0.42, 1.3]
    ];
    wheelPositions.forEach((pos) => {
      const w = this.createWheelMesh();
      w.position.set(...pos);
      group.add(w);
      this.policeWheels.push(w);
    });

    group.position.set(0, 0, 5.8);
    this.policeCarGroup = group;
    this.scene.add(group);
  }

  private createBarrierMesh(): THREE.Group {
    const group = new THREE.Group();
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 0.85, 0.35),
      new THREE.MeshStandardMaterial({ color: 0xef4444, roughness: 0.4 })
    );
    board.position.y = 0.85;
    board.castShadow = true;
    group.add(board);

    const stripe = new THREE.Mesh(
      new THREE.BoxGeometry(2.44, 0.32, 0.38),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.4 })
    );
    stripe.position.y = 0.85;
    group.add(stripe);

    const legGeo = new THREE.BoxGeometry(0.2, 0.9, 0.45);
    const legMat = new THREE.MeshLambertMaterial({ color: 0x334155 });
    const legL = new THREE.Mesh(legGeo, legMat);
    legL.position.set(-0.95, 0.45, 0);
    group.add(legL);

    const legR = new THREE.Mesh(legGeo, legMat);
    legR.position.set(0.95, 0.45, 0);
    group.add(legR);

    return group;
  }

  private createConeMesh(): THREE.Group {
    const group = new THREE.Group();
    const base = new THREE.Mesh(
      new THREE.BoxGeometry(0.9, 0.12, 0.9),
      new THREE.MeshLambertMaterial({ color: 0x1e293b })
    );
    base.position.y = 0.06;
    group.add(base);

    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.38, 1.15, 16),
      new THREE.MeshStandardMaterial({ color: 0xf97316, roughness: 0.35 })
    );
    cone.position.y = 0.65;
    cone.castShadow = true;
    group.add(cone);

    const ring = new THREE.Mesh(
      new THREE.CylinderGeometry(0.21, 0.27, 0.25, 16),
      new THREE.MeshBasicMaterial({ color: 0xffffff })
    );
    ring.position.y = 0.72;
    group.add(ring);

    return group;
  }

  private createQuizGateMesh(pillar: StemPillar): THREE.Group {
    const group = new THREE.Group();
    const meta = PILLAR_META[pillar];
    const labelTexture = this.createPillarLabelTexture(pillar, meta.colorHex);

    const box = new THREE.Mesh(
      new THREE.BoxGeometry(1.55, 1.55, 1.55),
      new THREE.MeshStandardMaterial({
        map: labelTexture,
        emissive: meta.colorHex,
        emissiveIntensity: 0.28,
        metalness: 0.3,
        roughness: 0.2
      })
    );
    box.position.y = 1.25;
    box.castShadow = true;
    group.add(box);

    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.25, 0.09, 10, 28),
      new THREE.MeshBasicMaterial({ color: meta.colorHex })
    );
    ring.position.y = 1.25;
    group.add(ring);

    group.userData = { box, ring };
    return group;
  }

  private spawnFinishBanner(zPos: number) {
    const group = new THREE.Group();
    const poleGeo = new THREE.CylinderGeometry(0.22, 0.22, 5.5, 12);
    const poleMat = new THREE.MeshStandardMaterial({ color: 0xfbbf24, metalness: 0.6, roughness: 0.3 });
    const poleL = new THREE.Mesh(poleGeo, poleMat);
    poleL.position.set(-5.8, 2.75, 0);
    group.add(poleL);

    const poleR = new THREE.Mesh(poleGeo, poleMat);
    poleR.position.set(5.8, 2.75, 0);
    group.add(poleR);

    const banner = new THREE.Mesh(
      new THREE.BoxGeometry(12.2, 1.35, 0.4),
      new THREE.MeshStandardMaterial({
        map: this.createCheckeredTexture(),
        roughness: 0.4
      })
    );
    banner.position.set(0, 5.0, 0);
    group.add(banner);

    const line = new THREE.Mesh(
      new THREE.PlaneGeometry(11.4, 1.8),
      new THREE.MeshBasicMaterial({ map: this.createCheckeredTexture() })
    );
    line.rotation.x = -Math.PI / 2;
    line.position.set(0, 0.03, 0);
    group.add(line);

    group.position.set(0, 0, zPos);
    this.scene.add(group);
    this.finishLineMesh = group;
  }

  private clearAllObstacles() {
    this.activeObstacles.forEach((obs) => this.scene.remove(obs.mesh));
    this.activeObstacles = [];
    if (this.finishLineMesh) {
      this.scene.remove(this.finishLineMesh);
      this.finishLineMesh = null;
    }
  }

  private pickNextStemPillar(): StemPillar {
    if (
      this.learningMode === 'S' ||
      this.learningMode === 'T' ||
      this.learningMode === 'E' ||
      this.learningMode === 'M'
    ) {
      return this.learningMode;
    }
    const pillars: StemPillar[] = ['S', 'T', 'E', 'M'];
    return pillars[this.spawnCounter % pillars.length];
  }

  private spawnWave(zPos: number) {
    this.spawnCounter++;
    const isQuizWave = this.spawnCounter % 3 === 0;

    if (isQuizWave) {
      const quizLane = Math.floor(Math.random() * 3);
      const pillar = this.pickNextStemPillar();
      const qMesh = this.createQuizGateMesh(pillar);
      qMesh.position.set(LANE_X[quizLane], 0, zPos);
      this.scene.add(qMesh);
      this.activeObstacles.push({ mesh: qMesh, type: 'quiz', lane: quizLane, hit: false, pillar });

      const otherLane = (quizLane + 1) % 3;
      const cMesh = this.createConeMesh();
      cMesh.position.set(LANE_X[otherLane], 0, zPos - 4);
      this.scene.add(cMesh);
      this.activeObstacles.push({ mesh: cMesh, type: 'cone', lane: otherLane, hit: false });
    } else {
      const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
      const obstacleCount = Math.random() > 0.45 ? 2 : 1;

      for (let i = 0; i < obstacleCount; i++) {
        const lane = lanes[i];
        const isBarrier = Math.random() > 0.45;
        const mesh = isBarrier ? this.createBarrierMesh() : this.createConeMesh();
        mesh.position.set(LANE_X[lane], 0, zPos);
        this.scene.add(mesh);
        this.activeObstacles.push({
          mesh,
          type: isBarrier ? 'barrier' : 'cone',
          lane,
          hit: false
        });
      }
    }
  }

  private pickQuestionForPillar(pillar?: StemPillar): StemQuestion {
    const pool = filterQuestionsByMode(this.learningMode);
    const pillarPool =
      pillar && this.learningMode === 'ALL_STEM'
        ? pool.filter((q) => q.pillar === pillar)
        : pool;

    const candidates = pillarPool.length > 0 ? pillarPool : pool;
    let unused = candidates.filter((q) => !this.usedQuestionIds.includes(q.id));
    if (unused.length === 0) {
      this.usedQuestionIds = [];
      unused = candidates;
    }

    const chosen = unused[Math.floor(Math.random() * unused.length)];
    this.usedQuestionIds.push(chosen.id);
    return chosen;
  }

  // =========================================================================
  // PUBLIC API FOR REACT UI
  // =========================================================================

  public setSelectedCar(index: number) {
    this.selectedCarIdx = index;
    this.buildPlayerCar(CAR_CATALOG[index]);
  }

  public setLearningMode(mode: LearningMode) {
    this.learningMode = mode;
    this.usedQuestionIds = [];
  }

  public enterSplash() {
    soundEngine.stopSiren();
    this.clearAllObstacles();
    this.sceneState = 'SPLASH';
    this.playerLane = 1;
    if (this.playerCarGroup) {
      this.playerCarGroup.position.set(0, 0, 0);
      this.playerCarGroup.rotation.set(0, 0, 0);
    }
    if (this.policeCarGroup) {
      this.policeCarGroup.position.set(0, 0, 5.8);
      this.policeCarGroup.rotation.set(0, 0, 0);
    }
    if (this.turboFlameLeft && this.turboFlameRight) {
      this.turboFlameLeft.visible = false;
      this.turboFlameRight.visible = false;
    }
  }

  public enterGarage() {
    soundEngine.stopSiren();
    this.clearAllObstacles();
    this.sceneState = 'GARAGE';
    if (this.playerCarGroup) {
      this.playerCarGroup.position.set(0, 0, 0);
      this.playerCarGroup.rotation.set(0, 0, 0);
    }
    if (this.policeCarGroup) {
      this.policeCarGroup.position.set(0, 0, 20);
    }
  }

  public startRace() {
    soundEngine.init();
    soundEngine.playCorrectAndTurbo();
    soundEngine.startSiren();

    this.clearAllObstacles();
    this.buildPlayerCar(CAR_CATALOG[this.selectedCarIdx]);

    this.sceneState = 'PLAYING';
    this.playerLane = 1;
    this.score = 0;
    this.distanceTraveled = 0;
    this.policeDistance = 72;
    this.turboTimer = 0;
    this.slowTimer = 0;
    this.shakeTimer = 0;
    this.elapsedRaceSec = 0;
    this.streak = 0;
    this.usedQuestionIds = [];
    this.spawnCounter = 0;
    this.nextSpawnZ = -48;
    this.currentSpeedMs = CAR_CATALOG[this.selectedCarIdx].baseSpeed;
    this.prevSpeedMs = this.currentSpeedMs;

    if (this.playerCarGroup) {
      this.playerCarGroup.position.set(0, 0, 0);
      this.playerCarGroup.rotation.set(0, 0, 0);
    }
    if (this.policeCarGroup) {
      this.policeCarGroup.position.set(0, 0, 5.5);
      this.policeCarGroup.rotation.set(0, 0, 0);
    }

    for (let i = 0; i < 4; i++) {
      this.spawnWave(this.nextSpawnZ);
      this.nextSpawnZ -= 36;
    }

    this.emitTelemetry(true);
  }

  public moveLane(delta: -1 | 1) {
    if (this.sceneState !== 'PLAYING') return;
    const nextLane = Math.max(0, Math.min(2, this.playerLane + delta));
    if (nextLane !== this.playerLane) {
      this.playerLane = nextLane;
      soundEngine.playLaneSwitch();
    }
  }

  public applyQuizOutcome(isCorrect: boolean) {
    if (isCorrect) {
      this.streak += 1;
      const streakBonus = this.streak > 1 ? (this.streak - 1) * 25 : 0;
      this.score += 100 + streakBonus;
      this.turboTimer = 4.2;
      this.policeDistance = Math.min(100, this.policeDistance + 24);
    } else {
      this.streak = 0;
      this.slowTimer = 2.2;
      this.policeDistance = Math.max(8, this.policeDistance - 16);
    }
    this.emitTelemetry(true);
  }

  public resumeRaceFromQuiz(wasCorrect: boolean) {
    this.sceneState = 'PLAYING';
    this.clock.getDelta(); // reset delta spike after modal pause
    this.emitToast(
      wasCorrect ? 'TURBO BOOST AKTIF! Gaya dorong meningkat.' : 'Waspada! Hambatan meningkat, polisi mendekat.',
      wasCorrect ? 'turbo' : 'danger'
    );
  }

  private emitToast(text: string, tone: HudToastMessage['tone']) {
    this.toastCounter++;
    this.callbacks.onToast({ id: this.toastCounter, text, tone });
  }

  private buildTelemetrySnapshot(): LiveTelemetry {
    const car = CAR_CATALOG[this.selectedCarIdx];
    const vMs = Math.max(0, this.currentSpeedMs * 0.55); // scaled to realistic m/s (approx 23 - 40 m/s -> 83 - 144 km/h)
    const speedKmh = Math.round(vMs * 3.6);
    const accelMs2 = Number(((this.currentSpeedMs - this.prevSpeedMs) * 0.55).toFixed(1));
    // Aerodynamic drag formula: Fd = 0.5 * rho (1.225) * v^2 * Cd * A (2.1 m^2)
    const dragForceN = Math.round(0.5 * 1.225 * vMs * vMs * car.dragCoeff * 2.1);
    // Kinetic energy Ek = 0.5 * m * v^2 (in kJ)
    const kineticEnergyKj = Math.round((0.5 * car.massKg * vMs * vMs) / 1000);

    return {
      score: this.score,
      distanceMeters: Math.min(TARGET_DISTANCE, Math.floor(this.distanceTraveled)),
      targetMeters: TARGET_DISTANCE,
      policeGapPct: Math.max(0, Math.min(100, Math.round(this.policeDistance))),
      speedKmh,
      speedMs: Number(vMs.toFixed(1)),
      accelMs2,
      dragForceN,
      kineticEnergyKj,
      elapsedSec: Number(this.elapsedRaceSec.toFixed(1)),
      turboRemaining: Math.max(0, Number(this.turboTimer.toFixed(1))),
      slowRemaining: Math.max(0, Number(this.slowTimer.toFixed(1))),
      streak: this.streak
    };
  }

  private emitTelemetry(force = false) {
    const now = performance.now();
    if (!force && now - this.lastTelemetryEmit < 80) return;
    this.lastTelemetryEmit = now;
    this.callbacks.onTelemetry(this.buildTelemetrySnapshot());
  }

  // =========================================================================
  // MAIN RENDER LOOP (WITH SOFTWARE WEBGL PACING)
  // =========================================================================

  private startLoop() {
    this.tick();
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    if (!gl || typeof gl.fenceSync !== 'function') {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) return;
      const state = sync ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;

    if (!this.contextLost) {
      const dt = Math.min(this.clock.getDelta(), 0.05);
      const elapsed = this.clock.getElapsedTime();
      this.updateScene(dt, elapsed);
      this.renderer.render(this.scene, this.camera);
    }

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  private updateScene(dt: number, elapsed: number) {
    // Police siren flash
    const sirenFlash = Math.sin(elapsed * 14) > 0;
    if (this.policeRedLight && this.policeBlueLight && this.policeRedMat && this.policeBlueMat) {
      this.policeRedLight.intensity = sirenFlash ? 4.5 : 0.2;
      this.policeBlueLight.intensity = sirenFlash ? 0.2 : 4.5;
      this.policeRedMat.color.setHex(sirenFlash ? 0xff2a2a : 0x450a0a);
      this.policeBlueMat.color.setHex(sirenFlash ? 0x172554 : 0x3b82f6);
    }

    if (!this.playerCarGroup || !this.policeCarGroup) return;

    if (this.sceneState === 'SPLASH') {
      const demoSpeed = 32;
      this.scrollWorld(demoSpeed, dt);
      this.spinWheels(demoSpeed, dt);

      this.playerCarGroup.position.x = Math.sin(elapsed * 1.3) * 2.2;
      this.playerCarGroup.rotation.z = -Math.cos(elapsed * 1.3) * 0.05;

      this.policeCarGroup.position.x = Math.sin(elapsed * 1.3 - 0.5) * 2.2;
      this.policeCarGroup.position.z = 5.4 + Math.sin(elapsed * 2.5) * 0.6;
      this.policeCarGroup.rotation.z = -Math.cos(elapsed * 1.3 - 0.5) * 0.06;

      _targetCamPos.set(3.8, 4.4, 10.5);
      this.camera.position.lerp(_targetCamPos, 1 - Math.exp(-4 * dt));
      _lookAtPos.set(0, 1.1, -3);
      this.camera.lookAt(_lookAtPos);
    } else if (this.sceneState === 'GARAGE') {
      _targetCamPos.set(0, 0, 0);
      this.playerCarGroup.position.lerp(_targetCamPos, 1 - Math.exp(-6 * dt));
      this.playerCarGroup.rotation.y += 0.85 * dt;
      this.playerCarGroup.rotation.z = 0;

      _targetCamPos.set(0, 3.0, 6.6);
      this.camera.position.lerp(_targetCamPos, 1 - Math.exp(-5 * dt));
      _lookAtPos.set(0, 0.85, 0);
      this.camera.lookAt(_lookAtPos);
    } else if (this.sceneState === 'PLAYING') {
      const carSpec = CAR_CATALOG[this.selectedCarIdx];
      this.elapsedRaceSec += dt;

      let targetSpeed = carSpec.baseSpeed;
      if (this.turboTimer > 0) {
        this.turboTimer = Math.max(0, this.turboTimer - dt);
        targetSpeed += carSpec.turboBonus;
        if (this.turboFlameLeft && this.turboFlameRight) {
          this.turboFlameLeft.visible = true;
          this.turboFlameRight.visible = true;
          this.turboFlameLeft.scale.setScalar(0.85 + Math.random() * 0.45);
          this.turboFlameRight.scale.setScalar(0.85 + Math.random() * 0.45);
        }
      } else if (this.turboFlameLeft && this.turboFlameRight) {
        this.turboFlameLeft.visible = false;
        this.turboFlameRight.visible = false;
      }

      if (this.slowTimer > 0) {
        this.slowTimer = Math.max(0, this.slowTimer - dt);
        targetSpeed *= 0.62;
      }

      this.prevSpeedMs = this.currentSpeedMs;
      this.currentSpeedMs = THREE.MathUtils.damp(this.currentSpeedMs, targetSpeed, 6.5, dt);

      this.scrollWorld(this.currentSpeedMs, dt);
      this.spinWheels(this.currentSpeedMs, dt);

      this.distanceTraveled += this.currentSpeedMs * dt * 0.55;
      this.score += Math.floor(this.currentSpeedMs * dt * 0.4);

      if (this.turboTimer <= 0) {
        this.policeDistance -= (this.slowTimer > 0 ? 7.5 : 2.3) * dt;
      }

      const targetX = LANE_X[this.playerLane];
      const prevX = this.playerCarGroup.position.x;
      this.playerCarGroup.position.x = THREE.MathUtils.damp(
        prevX,
        targetX,
        carSpec.laneLerpSpeed,
        dt
      );
      const tilt = (prevX - this.playerCarGroup.position.x) * 0.25;
      this.playerCarGroup.rotation.z = THREE.MathUtils.clamp(tilt, -0.22, 0.22);
      this.playerCarGroup.rotation.y = THREE.MathUtils.clamp(tilt * 0.5, -0.15, 0.15);

      const desiredPoliceZ = 3.6 + (this.policeDistance / 100) * 6.5;
      this.policeCarGroup.position.z = THREE.MathUtils.damp(
        this.policeCarGroup.position.z,
        desiredPoliceZ,
        4,
        dt
      );
      this.policeCarGroup.position.x = THREE.MathUtils.damp(
        this.policeCarGroup.position.x,
        this.playerCarGroup.position.x + Math.sin(elapsed * 4) * 0.35,
        5.5,
        dt
      );
      this.policeCarGroup.rotation.z =
        (this.policeCarGroup.position.x - this.playerCarGroup.position.x) * -0.08;

      this.updateObstaclesAndCollisions(this.currentSpeedMs, dt, elapsed);

      this.nextSpawnZ += this.currentSpeedMs * dt;
      if (this.nextSpawnZ >= -135 && this.distanceTraveled < TARGET_DISTANCE - 90) {
        this.spawnWave(-175);
        this.nextSpawnZ = -175;
      }

      if (this.distanceTraveled >= TARGET_DISTANCE - 75 && !this.finishLineMesh) {
        this.spawnFinishBanner(-155);
      }
      if (this.finishLineMesh) {
        this.finishLineMesh.position.z += this.currentSpeedMs * dt;
      }

      const targetFov = this.turboTimer > 0 ? 72 : 60;
      this.camera.fov = THREE.MathUtils.damp(this.camera.fov, targetFov, 5, dt);
      this.camera.updateProjectionMatrix();

      let shakeX = 0;
      let shakeY = 0;
      if (this.shakeTimer > 0) {
        this.shakeTimer = Math.max(0, this.shakeTimer - dt);
        shakeX = (Math.random() - 0.5) * 0.45;
        shakeY = (Math.random() - 0.5) * 0.45;
      }

      _targetCamPos.set(this.playerCarGroup.position.x * 0.55 + shakeX, 5.8 + shakeY, 10.6);
      this.camera.position.lerp(_targetCamPos, 1 - Math.exp(-7 * dt));
      _lookAtPos.set(this.playerCarGroup.position.x * 0.4, 1.1, -6);
      this.camera.lookAt(_lookAtPos);

      this.emitTelemetry();

      if (this.policeDistance <= 0) {
        this.sceneState = 'GAMEOVER';
        soundEngine.stopSiren();
        soundEngine.playGameOver();
        if (this.turboFlameLeft && this.turboFlameRight) {
          this.turboFlameLeft.visible = false;
          this.turboFlameRight.visible = false;
        }
        this.callbacks.onGameOver(this.buildTelemetrySnapshot());
      } else if (this.distanceTraveled >= TARGET_DISTANCE) {
        this.sceneState = 'VICTORY';
        soundEngine.stopSiren();
        soundEngine.playVictory();
        if (this.turboFlameLeft && this.turboFlameRight) {
          this.turboFlameLeft.visible = false;
          this.turboFlameRight.visible = false;
        }
        this.score += 250;
        this.callbacks.onVictory(this.buildTelemetrySnapshot());
      }
    } else if (this.sceneState === 'GAMEOVER') {
      _targetCamPos.set(this.playerCarGroup.position.x + 1.8, 0, 1.2);
      this.policeCarGroup.position.lerp(_targetCamPos, 1 - Math.exp(-4 * dt));
      this.policeCarGroup.rotation.y = THREE.MathUtils.damp(this.policeCarGroup.rotation.y, 0.35, 4, dt);

      _targetCamPos.set(this.playerCarGroup.position.x + 4.5, 4.5, 7.5);
      this.camera.position.lerp(_targetCamPos, 1 - Math.exp(-3 * dt));
      _lookAtPos.set(this.playerCarGroup.position.x, 0.8, 0);
      this.camera.lookAt(_lookAtPos);
    } else if (this.sceneState === 'VICTORY') {
      this.spinWheels(25, dt);
      _targetCamPos.set(Math.sin(elapsed) * 4.5, 4.2, 8.2);
      this.camera.position.lerp(_targetCamPos, 1 - Math.exp(-3 * dt));
      _lookAtPos.set(this.playerCarGroup.position.x, 1.0, 0);
      this.camera.lookAt(_lookAtPos);
    }
  }

  private scrollWorld(speed: number, dt: number) {
    const deltaZ = speed * dt;
    for (const line of this.roadLines) {
      line.position.z += deltaZ;
      if (line.position.z > 22) line.position.z -= 240;
    }
    for (const obj of this.sceneryObjects) {
      obj.position.z += deltaZ;
      if (obj.position.z > 22) obj.position.z -= 238;
    }
  }

  private spinWheels(speed: number, dt: number) {
    const rotAmount = speed * dt * 1.4;
    for (const w of this.playerWheels) w.rotation.x -= rotAmount;
    for (const w of this.policeWheels) w.rotation.x -= rotAmount;
  }

  private updateObstaclesAndCollisions(speed: number, dt: number, elapsed: number) {
    if (!this.playerCarGroup) return;
    const playerX = this.playerCarGroup.position.x;

    for (let i = this.activeObstacles.length - 1; i >= 0; i--) {
      const obs = this.activeObstacles[i];
      obs.mesh.position.z += speed * dt;

      if (obs.type === 'quiz' && obs.mesh.userData.box && obs.mesh.userData.ring) {
        obs.mesh.userData.box.rotation.y = elapsed * 2.4;
        obs.mesh.userData.ring.rotation.z = -elapsed * 3.0;
        obs.mesh.userData.box.position.y = 1.25 + Math.sin(elapsed * 4) * 0.18;
      }

      if (!obs.hit) {
        const dz = Math.abs(obs.mesh.position.z - this.playerCarGroup.position.z);
        const dx = Math.abs(obs.mesh.position.x - playerX);

        if (dz < 2.1 && dx < 1.25) {
          obs.hit = true;

          if (obs.type === 'quiz') {
            this.scene.remove(obs.mesh);
            this.activeObstacles.splice(i, 1);
            this.sceneState = 'QUIZ';
            soundEngine.playQuizTrigger();
            const q = this.pickQuestionForPillar(obs.pillar);
            this.callbacks.onTriggerQuiz(q);
            return;
          } else {
            soundEngine.playCrash();
            this.shakeTimer = 0.4;
            this.slowTimer = 1.6;
            this.turboTimer = 0;
            this.streak = 0;
            this.policeDistance = Math.max(0, this.policeDistance - 18);

            obs.mesh.position.y += 1.2;
            obs.mesh.rotation.x = 0.8;

            this.emitToast('Tabrakan Barikade! Kecepatan turun, polisi mendekat.', 'danger');
          }
        }
      }

      if (obs.mesh.position.z > 18) {
        this.scene.remove(obs.mesh);
        this.activeObstacles.splice(i, 1);
      }
    }
  }

  private handleResize = () => {
    if (this.disposed) return;
    const width = Math.max(1, this.container.clientWidth);
    const height = Math.max(1, this.container.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    soundEngine.stopSiren();

    window.removeEventListener('resize', this.handleResize);
    this.renderer.domElement.removeEventListener('webglcontextlost', this.handleContextLost);
    this.renderer.domElement.removeEventListener('webglcontextrestored', this.handleContextRestored);

    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((m) => m.dispose());
        } else {
          mesh.material?.dispose();
        }
      }
    });

    this.envRenderTarget?.dispose();
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
