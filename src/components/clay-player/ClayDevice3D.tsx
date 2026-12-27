import { ListMusic, Volume2, VolumeX, Play, Pause } from 'lucide-react';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { CSS3DRenderer, CSS3DObject } from 'three/examples/jsm/renderers/CSS3DRenderer.js';
import {
  createClayNoiseBumpTexture,
  createContactBlobTexture,
  createWheelLabelsTexture,
} from './clayTextures';
import { createBBEmbossedGroup } from './bbEmboss';

export type ActiveButton =
  | 'menu'
  | 'prev'
  | 'next'
  | 'play'
  | 'center'
  | 'seek-back'
  | 'mute'
  | 'list'
  | 'seek-fwd'
  | 'vol-up'
  | 'vol-down'
  | 'hold'
  | null;

interface ClayDevice3DProps {
  volume: number;
  isPlaying: boolean;
  isMuted: boolean;
  isHoldLocked: boolean;
  isPluggedIn: boolean;
  onTogglePlug: () => void;
  onToggleHold: () => void;
  onPressButton: (
    btn:
      | 'menu'
      | 'prev'
      | 'next'
      | 'play'
      | 'center'
      | 'seek-back'
      | 'mute'
      | 'list'
      | 'seek-fwd'
      | 'vol-up'
      | 'vol-down'
  ) => void;
  onWheelStep: (direction: 1 | -1) => void;
  onFastSeekStep: (deltaSec: number) => void;
  activeButton: ActiveButton;
  children: React.ReactNode; // Rendered inside exact 341x245 CSS3DObject
}

const SCREEN_PX_W = 341;
const SCREEN_PX_H = 245;
const CSS3D_SCALE = 1 / 120; // 341/120 = 2.8417, 245/120 = 2.0417

const WHEEL_RADIUS = 1.15;
const WHEEL_PX = Math.round(WHEEL_RADIUS * 2 * 120); // 276px -> 2.30 units

const SCREEN_Y = 1.62;
const KEYS_Y = 0.24;
const WHEEL_Y = -1.24;
const BB_FRONT_Y = -2.675;

const REST_ROT_X = 0.105;
const REST_ROT_Y = -0.46;
const STEP_RAD = (24 * Math.PI) / 180; // 24 degrees per click wheel step!

function makeRoundedRectShape(w: number, h: number, r: number): THREE.Shape {
  const s = new THREE.Shape();
  const x = -w / 2;
  const y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  return s;
}

function makeRoundedRectPath(w: number, h: number, r: number): THREE.Path {
  const p = new THREE.Path();
  const x = -w / 2;
  const y = -h / 2;
  p.moveTo(x + r, y);
  p.lineTo(x + w - r, y);
  p.quadraticCurveTo(x + w, y, x + w, y + r);
  p.lineTo(x + w, y + h - r);
  p.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  p.lineTo(x + r, y + h);
  p.quadraticCurveTo(x, y + h, x, y + h - r);
  p.lineTo(x, y + r);
  p.quadraticCurveTo(x, y, x + r, y);
  return p;
}

declare global {
  interface Window {
    __BB_SET_VIEW__?: (mode: 'default' | 'front' | 'left30' | 'right30' | 'back') => void;
  }
}

export const ClayDevice3D: React.FC<ClayDevice3DProps> = ({
  volume, isPlaying,
  isMuted,
  isHoldLocked,
  isPluggedIn,
  onTogglePlug,
  onToggleHold,
  onPressButton,
  onWheelStep,
  onFastSeekStep,
  activeButton,
  children,
}) => {
  const volumeRef = useRef(volume);
  volumeRef.current=volume;
  const turn = useRef(0);
  const plugRef=useRef<HTMLButtonElement>(null);
  const dialRef=useRef<HTMLButtonElement>(null);
  const rockerRef=useRef<HTMLDivElement>(null);
  const cableDrag=useRef<{index:number;x:number;y:number}|null>(null);
  const pickCable=useRef<(x:number,y:number)=>boolean>(()=>false);
  const fastSeek=useRef(onFastSeekStep);
  fastSeek.current=onFastSeekStep;
  const rootRef = useRef<HTMLDivElement>(null);
  const webglMountRef = useRef<HTMLDivElement>(null);
  const css3dMountRef = useRef<HTMLDivElement>(null);
  const screenDomRef = useRef<HTMLDivElement>(null);
  const keysDomRef = useRef<HTMLDivElement>(null);
  const wheelDomRef = useRef<HTMLDivElement>(null);
  const holdDomRef = useRef<HTMLDivElement>(null);
  const [webglOk, setWebglOk] = useState(true);

  const isPlayingRef = useRef(isPlaying);
  const isHoldRef = useRef(isHoldLocked);
  const isPluggedRef = useRef(isPluggedIn);
  const activeBtnRef = useRef<ActiveButton>(activeButton);
  isPlayingRef.current = isPlaying;
  isHoldRef.current = isHoldLocked;
  isPluggedRef.current = isPluggedIn;
  activeBtnRef.current = activeButton;

  // Dynamic texture ref for updating Play/Pause wheel label
  const wheelLabelMatRef = useRef<THREE.MeshBasicMaterial | null>(null);

  // Target/current rotation + pointer/drag state
  const viewOverrideRef = useRef<{ x: number; y: number } | null>(null);
  const pointerTiltRef = useRef({ x: 0, y: 0 });
  const dragOffsetRef = useRef({ x: 0, y: 0 });
  const currentRotRef = useRef({ x: REST_ROT_X, y: REST_ROT_Y });
  const bodyDragRef = useRef({ active: false, startX: 0, startY: 0, baseX: 0, baseY: 0 });

  // 24° click wheel drag & drag-suppress-click tracking
  const wheelDragRef = useRef({ active: false, lastAngle: 0, accum: 0, didDrag: false, startX: 0, startY: 0 });

  // Hold-to-fast-forward / rewind timers (without also skipping!)
  const holdTimerRef = useRef<number | null>(null);
  const holdRepeatRef = useRef<number | null>(null);
  const didHoldSeekRef = useRef(false);

  const clearHoldSeek = () => {
    if (holdTimerRef.current) {
      window.clearTimeout(holdTimerRef.current);
      holdTimerRef.current = null;
    }
    if (holdRepeatRef.current) {
      window.clearInterval(holdRepeatRef.current);
      holdRepeatRef.current = null;
    }
  };

  const startHoldSeek = (dir: -1 | 1) => {
    if (isHoldLocked) return;
    clearHoldSeek();
    didHoldSeekRef.current = false;
    holdTimerRef.current = window.setTimeout(() => {
      didHoldSeekRef.current = true;
      fastSeek.current(dir * 3);
      holdRepeatRef.current = window.setInterval(() => {
        fastSeek.current(dir * 3);
      }, 220);
    }, 450);
  };

  // Update play/pause label on the 3D amber wheel whenever playback toggles
  useEffect(()=>{
    if (isHoldLocked) clearHoldSeek();
    return clearHoldSeek;
  },[isHoldLocked]);
  useEffect(() => {
    if (!wheelLabelMatRef.current) return;
    const oldMap = wheelLabelMatRef.current.map;
    const newMap = createWheelLabelsTexture(isPlaying);
    wheelLabelMatRef.current.map = newMap;
    wheelLabelMatRef.current.needsUpdate = true;
    oldMap?.dispose();
  }, [isPlaying]);

  useEffect(() => {
    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    const webglMount = webglMountRef.current;
    const css3dMount = css3dMountRef.current;
    const screenEl = screenDomRef.current;
    const keysEl = keysDomRef.current;
    const wheelEl = wheelDomRef.current;
    const holdEl = holdDomRef.current;
    if (!webglMount || !css3dMount || !screenEl || !keysEl || !wheelEl || !holdEl) return;

    // Check URL debug view param (?view=front|left30|right30|back)
    const params = new URLSearchParams(window.location.search);
    const initialView = params.get('view');
    if (initialView === 'front') viewOverrideRef.current = { x: 0, y: 0 };
    else if (initialView === 'left30') viewOverrideRef.current = { x: -0.05, y: 0.52 };
    else if (initialView === 'right30') viewOverrideRef.current = { x: -0.05, y: -0.52 };
    else if (initialView === 'back') viewOverrideRef.current = { x: 0, y: Math.PI };

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglOk(false);
      return;
    }

    const w0 = webglMount.clientWidth || window.innerWidth;
    const h0 = webglMount.clientHeight || window.innerHeight;

    // ── Section 5: Exact Renderer & Colour Management ──
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NeutralToneMapping;
    renderer.toneMappingExposure = 1.0;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(w0, h0);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    webglMount.innerHTML = '';
    webglMount.appendChild(renderer.domElement);

    // ── Section 3: Exact CSS3DRenderer (same camera & size) ──
    const cssRenderer = new CSS3DRenderer();
    cssRenderer.setSize(w0, h0);
    cssRenderer.domElement.style.position = 'absolute';
    cssRenderer.domElement.style.top = '0';
    cssRenderer.domElement.style.left = '0';
    cssRenderer.domElement.style.pointerEvents = 'none';
    css3dMount.innerHTML = '';
    css3dMount.appendChild(cssRenderer.domElement);

    // ── Scenes & Camera (Section 1) ──
    const scene = new THREE.Scene();
    const cssScene = new THREE.Scene();

    const camera = new THREE.PerspectiveCamera(28, w0 / h0, 0.1, 100);
    camera.position.set(0, 0.4, 17);
    camera.lookAt(0, 0, 0);

    // ── Environment (RoomEnvironment via PMREMGenerator, intensity 0.4) ──
    const pmrem = new THREE.PMREMGenerator(renderer);
    const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envRT.texture;
    scene.environmentIntensity = 0.4;
    pmrem.dispose();

    // ── Section 5: Exact Studio Lighting ──
    const keyLamp = new THREE.DirectionalLight(0xfff5e5, 2.22);
    keyLamp.position.set(-6, 4, 7);
    keyLamp.castShadow = true;
    keyLamp.shadow.mapSize.set(2048, 2048);
    keyLamp.shadow.camera.near = 1;
    keyLamp.shadow.camera.far = 28;
    keyLamp.shadow.camera.left = -8;
    keyLamp.shadow.camera.right = 8;
    keyLamp.shadow.camera.top = 7;
    keyLamp.shadow.camera.bottom = -7;
    keyLamp.shadow.radius=5;
    keyLamp.shadow.bias = -0.0004;
    keyLamp.shadow.normalBias = 0.02;
    scene.add(keyLamp);

    const fillHemi = new THREE.HemisphereLight(0xc9f2ff, 0x7492aa, 0.52);
    scene.add(fillHemi);

    const rimWindow = new THREE.DirectionalLight(0x8adfff, 1.8);
    rimWindow.position.set(5, 3, -4);
    scene.add(rimWindow);

    // ── Section 4: Exact Clay Materials ──
    const bumpTex = createClayNoiseBumpTexture();
    const makeClayMat = (colorHex: number) =>
      new THREE.MeshPhysicalMaterial({
        color: colorHex,
        metalness: 0,
        roughness: 0.55,
        clearcoat: 0.17,
        clearcoatRoughness: 0.6,
        sheen: 0.35,
        sheenColor: new THREE.Color(0xfffaf3),
        bumpMap: bumpTex,
        bumpScale: 0.022,
      });

    const bodyMat = makeClayMat(0xfffcf4);
    // Baked occlusion in local coordinates around the raised hardware.
    const shellMat=bodyMat.clone();
    shellMat.onBeforeCompile = shader => {
      shader.vertexShader='varying vec3 shell;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nshell=position;');
      shader.fragmentShader='varying vec3 shell;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 p=shell.xy;
        float grain=fract(sin(dot(floor(p*162.),vec2(12.9898,78.233)))*43758.5453);
        diffuseColor.rgb*=.955+.09*grain;
        float wheel=length(p-vec2(.03,-1.30))-1.175;
        vec2 q=abs(p-vec2(.03,1.58))-vec2(1.37,.96);
        float bezel=length(max(q,0.))-.23;
        float shade=1.-.4*smoothstep(-1.,2.5,p.x*.67-p.y*.32);
        shade-=.46*exp(-max(0.,min(bezel,wheel))*15.)*step(.4,shell.z);
        diffuseColor.rgb*=mix(vec3(.76,.88,.94),vec3(1.),shade)*max(.27,shade);
      `);
    };
    const wheelMat = makeClayMat(0xff7104);
    wheelMat.sheen=.09;
    wheelMat.roughness=.44;
    wheelMat.clearcoat=.32;
    wheelMat.clearcoatRoughness=.4;
    wheelMat.onBeforeCompile = shader=>{
      shader.vertexShader='varying vec3 wheelPoint;\n'+shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nwheelPoint=position;');
      shader.fragmentShader='varying vec3 wheelPoint;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 p = wheelPoint.xy;
        float d=length(p);
        float light=clamp(.9+.28*(p.y-p.x),.5,1.3);
        diffuseColor.rgb *= light*(.68+.32*smoothstep(.51,.64,d));
        diffuseColor.g *= light;
      `);
    };
    const centerMat = makeClayMat(0xfffcf4);
    const sideMat = makeClayMat(0xff7006);
    const cableMat = makeClayMat(0xfff6e5);
    const bbMat = makeClayMat(0x143f4c); // subtle recessed-tone clay relief
    const teal = new THREE.MeshPhysicalMaterial({
      color: 0x102c36,
      metalness: 0,
      roughness: 0.42,
      clearcoat: 0.2,
      clearcoatRoughness: 0.45,
    });
    bbMat.sheen=.07;
    teal.roughness=.6;
    const metalPinMat = new THREE.MeshStandardMaterial({
      color: 0xe0eef0,
      metalness: 0.82,
      roughness: 0.24,
    });

    // ── Ground plane & contact blob (y = -3.15) ──
    const groundShadow = new THREE.Mesh(
      new THREE.PlaneGeometry(36, 28),
      new THREE.ShadowMaterial({ opacity: 0.35 })
    );
    groundShadow.rotation.x = -Math.PI / 2;
    groundShadow.position.y = -3.15;
    groundShadow.receiveShadow = true;
    scene.add(groundShadow);

    const blobTex = createContactBlobTexture();
    const contactBlob = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.8),
      new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.92 })
    );
    contactBlob.rotation.x = -Math.PI / 2;
    contactBlob.position.y = -3.12;
    scene.add(contactBlob);

    // Subtle soft grounding blobs under each earbud & splitter so nothing floats
    const budShadowMat = new THREE.MeshBasicMaterial({ map: blobTex, transparent: true, depthWrite: false, opacity: 0.72 });
    const budShadowL = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.75), budShadowMat);
    budShadowL.rotation.x = -Math.PI / 2;
    const budShadowR = new THREE.Mesh(new THREE.PlaneGeometry(1.1, 0.75), budShadowMat);
    budShadowR.rotation.x = -Math.PI / 2;
    const splitterShadow = new THREE.Mesh(new THREE.PlaneGeometry(0.9, 0.6), budShadowMat);
    splitterShadow.rotation.x = -Math.PI / 2;
    scene.add(budShadowL, budShadowR, splitterShadow);

    // ── Main Device Group (WebGL + synced CSS3D mirror group) ──
    const deviceGroup = new THREE.Group();
    scene.add(deviceGroup);

    const cssDeviceGroup = new THREE.Group();
    cssScene.add(cssDeviceGroup);

    // 1. BODY: 3.24 x 5.64, corner r 0.52, depth 0.6, bevel 0.18, segs 12, curveSegs 64 -> 3.6 x 6.0 x 0.96
    const bodyShape = makeRoundedRectShape(3.24, 5.64, 0.52);
    const bodyGeo = new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.6,
      bevelEnabled: true,
      bevelSize: 0.18,
      bevelThickness: 0.18,
      bevelSegments: 12,
      curveSegments: 64,
    });
    bodyGeo.center();
    const bodyMesh = new THREE.Mesh(bodyGeo, shellMat);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    deviceGroup.add(bodyMesh);

    // 2. SCREEN RIM: 3.16 x 2.36 with hole 2.84 x 2.04, depth 0.08, small bevel, centre y=1.62
    const rimShape = makeRoundedRectShape(3.16, 2.36, 0.24);
    rimShape.holes.push(makeRoundedRectPath(2.84, 2.04, 0.12));
    const rimGeo = new THREE.ExtrudeGeometry(rimShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelSize: 0.02,
      bevelThickness: 0.015,
      bevelSegments: 4,
      curveSegments: 48,
    });
    rimGeo.center();
    const rimMesh = new THREE.Mesh(rimGeo, teal);
    rimMesh.position.set(0, SCREEN_Y, 0.495);
    rimMesh.castShadow = true;
    rimMesh.receiveShadow = true;
    deviceGroup.add(rimMesh);

    // 3. SCREEN GLASS: rounded rect 2.84 x 2.04, #0E2632 at (0, 1.62, 0.49)
    const glassGeo = new THREE.ShapeGeometry(makeRoundedRectShape(2.84, 2.04, 0.117), 32);
    const glassMesh = new THREE.Mesh(glassGeo, teal);
    glassMesh.position.set(0, SCREEN_Y, 0.49);
    deviceGroup.add(glassMesh);

    // 3B. FOUR TACTILE AMBER KEYS BELOW SCREEN: −5s, Mute, List, +5s (real 3D clay keys!)
    const keyMeshes: Record<string, THREE.Mesh> = {};
    const keyGeo = new RoundedBoxGeometry(0.614, 0.31, 0.17, 6, 0.081);
    const keySpecs = [
      { id: 'seek-back', x: -1.08 },
      { id: 'mute', x: -0.36 },
      { id: 'list', x: 0.36 },
      { id: 'seek-fwd', x: 1.08 },
    ];
    for (const ks of keySpecs) {
      const m = new THREE.Mesh(keyGeo, bbMat);
      m.position.set(ks.x, KEYS_Y, 0.495);
      m.castShadow = true;
      m.receiveShadow = true;
      deviceGroup.add(m);
      keyMeshes[ks.id] = m;
    }

    // 4. FRONT BB MARK: shallow embossed 3D shape, BELOW the wheel at (0, -2.66, 0.49)
    const frontBB = createBBEmbossedGroup(0.36, bbMat);
    frontBB.position.set(0, BB_FRONT_Y, 0.49);
    deviceGroup.add(frontBB);

    // 5. CLICK WHEEL: smooth ring outer 1.15, inner 0.46, curveSegments 128, at (0, -1.24, 0.48)
    const wheelGroup = new THREE.Group();
    wheelGroup.position.set(0, WHEEL_Y, 0.48);
    deviceGroup.add(wheelGroup);

    const wheelRingShape = new THREE.Shape();
    wheelRingShape.absarc(0, 0, WHEEL_RADIUS, 0, Math.PI * 2, false);
    const wheelInnerHole = new THREE.Path();
    wheelInnerHole.absarc(0, 0, 0.535, 0, Math.PI * 2, true);
    wheelRingShape.holes.push(wheelInnerHole);

    const wheelGeo = new THREE.ExtrudeGeometry(wheelRingShape, {
      depth: 0.158,
      bevelEnabled: true,
      bevelSize: 0.064,
      bevelThickness: 0.065,
      bevelSegments: 8,
      curveSegments: 128,
    });
    wheelGeo.center();
    const wheelMesh = new THREE.Mesh(wheelGeo, wheelMat);
    wheelMesh.castShadow = true;
    wheelMesh.receiveShadow = true;
    wheelGroup.add(wheelMesh);

    // Crisp wheel labels at radius ~0.81 right on top of the amber wheel surface
    const wheelLabelsTex = createWheelLabelsTexture(isPlayingRef.current);
    const wheelLabelsMat = new THREE.MeshBasicMaterial({
      map: wheelLabelsTex,
      transparent: true,
      depthWrite: false,
    });
    wheelLabelMatRef.current = wheelLabelsMat;
    const wheelLabelsPlane = new THREE.Mesh(
      new THREE.PlaneGeometry(WHEEL_RADIUS * 2, WHEEL_RADIUS * 2),
      wheelLabelsMat
    );
    wheelLabelsPlane.position.set(0, 0, 0.15);
    wheelGroup.add(wheelLabelsPlane);

    // 6. CENTRE BUTTON: SphereGeometry(0.45, 64, 32, 0, 2π, 0, π/2), rotateX(+π/2), scale z 0.4
    const centerGeo = new THREE.SphereGeometry(0.45, 64, 32, 0, Math.PI * 2, 0, Math.PI / 2);
    centerGeo.rotateX(Math.PI / 2);
    centerGeo.scale(1, 1, 0.55);
    const centerMesh = new THREE.Mesh(centerGeo, centerMat);
    centerMesh.position.set(0, WHEEL_Y, 0.5);
    centerMesh.castShadow = true;
    centerMesh.receiveShadow = true;
    deviceGroup.add(centerMesh);

    // 7. VOLUME ROCKER: Rounded box 0.14 x 0.9 x 0.36, half sunk into left body at (-1.8, 1.0, 0)
    const volGeo = new RoundedBoxGeometry(0.14, 0.9, 0.36, 6, 0.055);
    const volMesh = new THREE.Mesh(volGeo, sideMat);
    volMesh.position.set(1.805, 1.0, 0);
    volMesh.castShadow = true;
    volMesh.receiveShadow = true;
    deviceGroup.add(volMesh);

    // Subtle divider groove across volume rocker
    const volGroove = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.02, 0.32), teal);
    volGroove.position.set(1.87, 1.0, 0);
    deviceGroup.add(volGroove);

    // 8. JACK & PLUG at (-0.9, 3.0 upward, 0)
    const collarMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.08, 48), teal);
    collarMesh.position.set(-0.9, 3.01, 0);
    deviceGroup.add(collarMesh);

    const plugGroup = new THREE.Group();
    plugGroup.position.set(-0.9, 3.05, 0);
    deviceGroup.add(plugGroup);

    const plugPin = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.24, 32), metalPinMat);
    plugPin.position.y = -0.1;
    plugGroup.add(plugPin);

    const plugBody = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.4, 48), sideMat);
    plugBody.position.y = 0.2;
    plugBody.castShadow = true;
    plugGroup.add(plugBody);

    // Rounded shoulder cap + tapered strain relief up to plug tip (-0.9, 3.35..3.55, 0)
    const plugCap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 32, 16, 0, Math.PI * 2, 0, Math.PI / 2), sideMat);
    plugCap.position.y = 0.4;
    plugGroup.add(plugCap);

    const strainRelief = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.095, 0.22, 32), cableMat);
    strainRelief.position.y = 0.56;
    strainRelief.castShadow = true;
    plugGroup.add(strainRelief);

    const strainAnchorLocal = new THREE.Vector3(0, 0.65, 0); // Exact cable attachment point!

    // 9. HOLD SWITCH: small rounded slider in a groove at (0.9, 3.0, 0)
    const holdGroove = new THREE.Mesh(new RoundedBoxGeometry(0.61, 0.15, 0.25, 4, 0.03), teal);
    holdGroove.position.set(0.14, 3.035, 0.2);
    deviceGroup.add(holdGroove);

    const holdSlider = new THREE.Mesh(new RoundedBoxGeometry(0.25, 0.19, 0.21, 4, 0.04), sideMat);
    holdSlider.position.set(0.0, 3.105, 0.2);
    holdSlider.castShadow = true;
    deviceGroup.add(holdSlider);

    // 10. SPEAKER: 2 rows of 6 dark dimples on bottom face (y = -3.0)
    const dimpleGeo = new THREE.CylinderGeometry(0.052, 0.052, 0.04, 24);
    for (let row = 0; row < 2; row++) {
      const zPos = row === 0 ? -0.14 : 0.14;
      for (let col = 0; col < 6; col++) {
        const xPos = -0.82 + col * 0.328;
        const dimple = new THREE.Mesh(dimpleGeo, teal);
        dimple.position.set(xPos, -2.99, zPos);
        deviceGroup.add(dimple);
      }
    }

    // 11. BACK: closed body + embossed "BB" + clay belt clip at z = -0.48
    const backBB = createBBEmbossedGroup(0.92, bbMat);
    backBB.position.set(0, 1.35, -0.49);
    backBB.rotation.y = Math.PI;
    deviceGroup.add(backBB);

    // Sculpted clay belt clip anchored flush at top back (y = 0.2..-2.1)
    const clipTop = new THREE.Mesh(new RoundedBoxGeometry(1.16, 0.36, 0.18, 5, 0.05), sideMat);
    clipTop.position.set(0, 0.08, -0.54);
    clipTop.castShadow = true;
    deviceGroup.add(clipTop);

    const clipArm = new THREE.Mesh(new RoundedBoxGeometry(1.16, 2.05, 0.1, 6, 0.045), bodyMat);
    clipArm.position.set(0, -0.82, -0.62);
    clipArm.castShadow = true;
    clipArm.receiveShadow = true;
    deviceGroup.add(clipArm);

    const clipLip = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.18, 0.14, 4, 0.04), sideMat);
    clipLip.position.set(0, -1.78, -0.58);
    clipLip.castShadow = true;
    deviceGroup.add(clipLip);

    // ── CSS3D Objects (exact 1/120 scale inside cssDeviceGroup) ──
    // Split shell seam, rubber wheel seat, machined edges and radio hardware.
    const part = (geo: THREE.BufferGeometry, mat: THREE.Material, x:number, y:number, z:number, parent=deviceGroup) => {
      const mesh = new THREE.Mesh(geo, mat);
      mesh.position.set(x,y,z);
      mesh.castShadow = mesh.receiveShadow = true;
      parent.add(mesh);
      return mesh;
    };
    const cylinder = (r:number, h:number) => new THREE.CylinderGeometry(r,r,h,64);
    const ring = (r:number, tube:number) => new THREE.TorusGeometry(r,tube,16,144);
    const seam = new THREE.ExtrudeGeometry(makeRoundedRectShape(3.61,6.01,.70), {depth:.045, bevelEnabled:false,curveSegments:48});
    seam.center();
    part(seam,teal,0,0,-.07);
    part(seam,sideMat,0,0,-.14);
    const seat = makeClayMat(0x8fadb0);
    part(cylinder(1.245,.034),seat,0,WHEEL_Y,.49).rotation.x=Math.PI/2;
    part(ring(1.19,.038),teal,0,WHEEL_Y,.512);
    part(ring(.468,.052),teal,0,WHEEL_Y,.546);
    part(ring(.45,.017),metalPinMat,0,WHEEL_Y,.59);
    const ribs = (n:number,r:number,width:number,height:number,depth:number) => {
      const pieces = Array.from({length:n},(_,i)=>new THREE.BoxGeometry(width,height,depth)
        .translate(0,0,r).rotateY(i*2*Math.PI/n));
      const geo=mergeGeometries(pieces);
      pieces.forEach(g=>g.dispose());
      return geo;
    };
    const grip = part(ribs(120,1.202,.022,.123,.032),sideMat,0,0,.019,wheelGroup);
    grip.rotation.x=Math.PI/2;
    part(ring(1.088,.009),makeClayMat(0xff9f50),0,0,.144,wheelGroup);
    for (const {x} of keySpecs) part(new RoundedBoxGeometry(.66,.35,.055,4,.027),seat,x,KEYS_Y,.481);
    // Knurled volume dial and flexible antenna.
    const dial=new THREE.Group();
    dial.position.set(.81,3,0);
    deviceGroup.add(dial);
    part(cylinder(.265,.13),teal,0,.03,0,dial);
    part(cylinder(.23,.245),sideMat,0,.21,0,dial);
    part(ribs(27,.232,.024,.2,.024),sideMat,0,.21,0,dial);
    part(cylinder(.212,.026),bodyMat,0,.34,0,dial);
    part(new THREE.BoxGeometry(.037,.15,.023),teal,0,.22,.24,dial);
    const pole = new THREE.Group();
    pole.position.set(1.32,2.91,-.06);
    deviceGroup.add(pole);
    part(cylinder(.146,.21),teal,0,.1,0,pole);
    part(cylinder(.125,.07),sideMat,0,.225,0,pole);
    part(new THREE.CylinderGeometry(.071,.107,.60,40),teal,0,.55,0,pole);
    part(cylinder(.077,.055),sideMat,0,.83,0,pole);
    part(new THREE.SphereGeometry(.078,32,16),teal,0,.88,0,pole);
    for(let i=0;i<4;i++){
      part(cylinder(.112-i*.003,.023),bbMat,0,.28+.045*i,0,pole);
      part(cylinder(.116,.016),bodyMat,0,.09+i*.045,0,plugGroup);
    }
    part(cylinder(.12,.049),metalPinMat,0,.035,0,plugGroup);
    const led = new THREE.MeshBasicMaterial({color:0xff8132});
    part(ring(.051,.019),teal,-1.455,-.21,.49);
    part(new THREE.SphereGeometry(.05,24,14),led,-1.455,-.21,.49);
    for(const sign of [-1,1]){
      for(let i=0;i<6;i++){
        const x=sign*(.79+.113*i);
        part(new RoundedBoxGeometry(.055,.135+i*.032,.027,4,.013),bbMat,x,-2.57,.481);
      }
      for(let i=0;i<5;i++){
        part(new RoundedBoxGeometry(.08,.066,.49,3,.032),bbMat,sign*1.787,-1.89+i*.142,0);
      }
    }
    const screenObj = new CSS3DObject(screenEl);
    screenObj.scale.set(CSS3D_SCALE, CSS3D_SCALE, CSS3D_SCALE);
    screenObj.position.set(0, SCREEN_Y, 0.50);
    cssDeviceGroup.add(screenObj);

    const keysObj = new CSS3DObject(keysEl);
    keysObj.scale.set(CSS3D_SCALE, CSS3D_SCALE, CSS3D_SCALE);
    keysObj.position.set(0, KEYS_Y, 0.57);
    cssDeviceGroup.add(keysObj);

    const wheelObj = new CSS3DObject(wheelEl);
    wheelObj.scale.set(CSS3D_SCALE, CSS3D_SCALE, CSS3D_SCALE);
    wheelObj.position.set(0, WHEEL_Y, 0.585);
    cssDeviceGroup.add(wheelObj);

    const holdObj = new CSS3DObject(holdEl);
    holdObj.scale.set(CSS3D_SCALE, CSS3D_SCALE, CSS3D_SCALE);
    holdObj.position.set(0.14, 3.1, 0.26);
    cssDeviceGroup.add(holdObj);

    // ── Responsive Device Position & Camera Framing ──
    let baseDeviceX = 3.2;
    let baseDeviceY = 0;

    const applyLayout = () => {
      const w = webglMount.clientWidth || window.innerWidth;
      const h = webglMount.clientHeight || window.innerHeight;
      const aspect = w / h;
      const isDesktop = w>=1024 && aspect>=1.2;
      const height = isDesktop ? Math.max(8.86, 10.25/aspect) : Math.max(10.6,4.97/aspect);
      baseDeviceX = isDesktop ? .235*height*aspect : .29;
      baseDeviceY = 0;
      camera.position.set(0,.4,height/(2*Math.tan(14*Math.PI/180)));
      // Offset the frame to leave room for the header above the jack.
      camera.setViewOffset(w,h,0,-h*(isDesktop?.06:.043),w,h);
      camera.aspect = aspect;
      camera.lookAt(0, 0, 0);
      camera.updateProjectionMatrix();

      deviceGroup.position.set(baseDeviceX, baseDeviceY, 0);
      cssDeviceGroup.position.set(baseDeviceX, baseDeviceY, 0);
      contactBlob.position.set(baseDeviceX, -3.14, 0);

      renderer.setSize(w, h);
      cssRenderer.setSize(w, h);
    };

    applyLayout();

    // ── Section 6: World-Space Verlet Cable (40 points, 8 constraint passes) ──
    const compact = () => baseDeviceX < 1;
    const getControlPtsWorld = () => compact() ? [
      new THREE.Vector3(baseDeviceX-.9,3.7,0),
      new THREE.Vector3(-1.08,3.97,0),
      new THREE.Vector3(-1.79,3.57,.2),
      new THREE.Vector3(-1.94,1,.27),
      new THREE.Vector3(-1.83,-1.9,.24),
      new THREE.Vector3(-1.77,-3.06,.83),
      new THREE.Vector3(-1.51,-3.08,1.2),
    ] : [
      new THREE.Vector3(baseDeviceX - 0.9, baseDeviceY + 3.7, 0),
      new THREE.Vector3(baseDeviceX - 1.49, baseDeviceY + 4.04, 0),
      new THREE.Vector3(baseDeviceX - 2.2, baseDeviceY + 3.4, 0.2),
      new THREE.Vector3(baseDeviceX - 2.52, baseDeviceY + 1.0, 0.3),
      new THREE.Vector3(baseDeviceX - 2.15, baseDeviceY - 1.8, 0.5),
      new THREE.Vector3(baseDeviceX - 2.7, baseDeviceY - 3.05, 0.8),
      new THREE.Vector3(baseDeviceX - 3.1, baseDeviceY - 3.08, 0.9),
    ];

    const CABLE_PTS = 40;
    const initCurve = new THREE.CatmullRomCurve3(getControlPtsWorld(), false, 'centripetal');
    const cablePts = initCurve.getSpacedPoints(CABLE_PTS - 1);
    const projected = new THREE.Vector3();
    const project=(p:THREE.Vector3)=>{
      projected.copy(p).project(camera);
      return {x:(1+projected.x)*webglMount.clientWidth/2, y:(1-projected.y)*webglMount.clientHeight/2};
    };
    const place=(el:HTMLElement|null,mesh:THREE.Object3D)=>{
      if(!el)return;
      const {x,y}=project(mesh.getWorldPosition(projected));
      el.style.transform='translate(-50%,-50%) translate('+x+'px,'+y+'px)';
    };
    pickCable.current=(x,y)=>{
      if(prefersReduced)return false;
      let distance=22, index=-1;
      cablePts.forEach((p,i)=>{
        const pt=project(p);
        const d=Math.hypot(x-pt.x,y-pt.y);
        if(d<distance){distance=d;index=i;}
      });
      if(index<0)return false;
      cableDrag.current={index,x,y};
      return true;
    };
    const cablePrev = cablePts.map((p) => p.clone());
    let segLen = initCurve.getLength()/(CABLE_PTS-1);

    const mainCableGeo = new THREE.TubeGeometry(initCurve, 160, 0.055, 12, false);
    const mainCableMesh = new THREE.Mesh(mainCableGeo, cableMat);
    mainCableMesh.castShadow = false;
    mainCableMesh.receiveShadow = true;
    mainCableMesh.frustumCulled = false;
    scene.add(mainCableMesh);

    // Splitter bead at end of main cable
    const splitterMesh = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.14, 0.16, 4, 0.055), sideMat);
    splitterMesh.castShadow = true;
    splitterMesh.receiveShadow = true;
    scene.add(splitterMesh);

    // Two thinner branch cables from splitter -> earbuds
    const branchLGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(baseDeviceX - 3.1, -3.08, 0.9),
        new THREE.Vector3(baseDeviceX - 3.55, -3.05, 0.95),
        new THREE.Vector3(baseDeviceX - 4.1, -3.0, 1.0),
      ], false, 'centripetal'),
      40,
      0.036,
      10,
      false
    );
    const branchLMesh = new THREE.Mesh(branchLGeo, cableMat);
    branchLMesh.castShadow = true;
    branchLMesh.frustumCulled = false;
    scene.add(branchLMesh);

    const branchRGeo = new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(baseDeviceX - 3.1, -3.08, 0.9),
        new THREE.Vector3(baseDeviceX - 3.35, -3.05, 1.28),
        new THREE.Vector3(baseDeviceX - 3.6, -3.0, 1.6),
      ], false, 'centripetal'),
      40,
      0.036,
      10,
      false
    );
    const branchRMesh = new THREE.Mesh(branchRGeo, cableMat);
    branchRMesh.castShadow = true;
    branchRMesh.frustumCulled = false;
    scene.add(branchRMesh);

    // Earbuds: flattened sphere r 0.24, amber cap, short stem
    const makeEarbud = () => {
      const g = new THREE.Group();
      const shell = new THREE.Mesh(new THREE.SphereGeometry(0.24, 32, 20), bodyMat);
      shell.scale.set(1.0, 0.81, .87);
      shell.castShadow = true;
      shell.receiveShadow = true;

      const cap = part(cylinder(.178,.08),sideMat,0,.03,.185,g);
      cap.rotation.x=Math.PI/2;
      part(ring(.155,.027),sideMat,0,.03,.22,g);
      part(cylinder(.13,.014),teal,0,.03,.23,g).rotation.x=Math.PI/2;
      for(let i=0;i<12;i++){
        const a=i*Math.PI/6;
        part(new THREE.SphereGeometry(.011,8,6),seat,.087*Math.cos(a),.03+.087*Math.sin(a),.239,g);
      }
      part(ring(.072,.015),sideMat,.38,-.02,0,g).rotation.y=Math.PI/2;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.089, 0.32, 20), bodyMat);
      stem.position.set(0.26, -0.02, 0);
      stem.rotation.z = Math.PI / 2;
      stem.castShadow = true;

      g.add(shell, cap, stem);
      return g;
    };

    const earbudL = makeEarbud();
    const earbudR = makeEarbud();
    scene.add(earbudL, earbudR);

    // Expose view helper for exact verification screenshots
    window.__BB_SET_VIEW__ = (mode) => {
      if (mode === 'default') viewOverrideRef.current = null;
      else if (mode === 'front') viewOverrideRef.current = { x: 0, y: 0 };
      else if (mode === 'left30') viewOverrideRef.current = { x: -0.05, y: 0.52 };
      else if (mode === 'right30') viewOverrideRef.current = { x: -0.05, y: -0.52 };
      else if (mode === 'back') viewOverrideRef.current = { x: 0, y: Math.PI };
    };

    const onResize = () => {
      applyLayout();
      // Reset cable rest anchor smoothly on major layout shift
      const fresh = new THREE.CatmullRomCurve3(getControlPtsWorld(), false, 'centripetal').getSpacedPoints(CABLE_PTS - 1);
      for (let i = 0; i < CABLE_PTS; i++) {
        segLen=fresh[10].distanceTo(fresh[11]);
        frameCount=0;
        cablePts[i].copy(fresh[i]);
        cablePrev[i].copy(fresh[i]);
      }
    };
    window.addEventListener('resize', onResize);

    // Temp vectors (zero GC allocations per frame!)
    const plugWorld = new THREE.Vector3();
    const tmpLocal = new THREE.Vector3();
    const tmpDelta = new THREE.Vector3();
    const tmpNormal = new THREE.Vector3();
    const tmpToCam = new THREE.Vector3();
    const tmpQuat = new THREE.Quaternion();
    const tmpInvQuat = new THREE.Quaternion();
    const upAxis = new THREE.Vector3(0, 0, 1);

    let rafId = 0;
    let lastTime=performance.now();
    let frameCount = 0;
    let lastPose='';

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      if (document.hidden) return;

      const now=performance.now();
      const dt = Math.min(.032,(now-lastTime)/1000);
      lastTime=now;
      frameCount++;

      // Target rotation = override OR (resting + pointer tilt + body drag)
      const targetX = viewOverrideRef.current
        ? viewOverrideRef.current.x
        : REST_ROT_X + pointerTiltRef.current.x + dragOffsetRef.current.x;
      const targetY = viewOverrideRef.current
        ? viewOverrideRef.current.y
        : REST_ROT_Y + pointerTiltRef.current.y + dragOffsetRef.current.y;

      const lerp = prefersReduced || viewOverrideRef.current ? 1 : .16;
      led.color.set(isPlayingRef.current ? 0x00efbd : 0xff8132);
      dial.rotation.y = (volumeRef.current-.5)*3;
      grip.rotation.y += (turn.current-grip.rotation.y)*.24;
      currentRotRef.current.x += (targetX - currentRotRef.current.x) * lerp;
      currentRotRef.current.y += (targetY - currentRotRef.current.y) * lerp;

      deviceGroup.rotation.set(currentRotRef.current.x, currentRotRef.current.y, 0);
      cssDeviceGroup.rotation.set(currentRotRef.current.x, currentRotRef.current.y, 0);

      // Side switch & plug animation
      const holdTargetX = isHoldRef.current ? 0.28 : 0;
      holdSlider.position.x += (holdTargetX - holdSlider.position.x) * 0.22;

      const plugTargetY = isPluggedRef.current ? 3.05 : 3.45;
      plugGroup.position.y += (plugTargetY - plugGroup.position.y) * 0.22;

      // Subtle tactile button sink (~4px visual equivalent for wheel, center & 4 amber keys!)
      const wheelZ = activeBtnRef.current && ['menu', 'prev', 'next', 'play'].includes(activeBtnRef.current) ? 0.44 : 0.48;
      wheelGroup.position.z += (wheelZ - wheelGroup.position.z) * 0.38;

      const centerZ = activeBtnRef.current === 'center' ? 0.46 : 0.5;
      centerMesh.position.z += (centerZ - centerMesh.position.z) * 0.38;

      for (const [id, mesh] of Object.entries(keyMeshes)) {
        const targetKZ = activeBtnRef.current === id ? 0.455 : 0.495;
        mesh.position.z += (targetKZ - mesh.position.z) * 0.4;
      }

      // Hide CSS3D screen, keys & wheel overlay when facing away from camera!
      deviceGroup.updateMatrixWorld();
      tmpQuat.copy(deviceGroup.quaternion);
      tmpNormal.copy(upAxis).applyQuaternion(tmpQuat);
      tmpToCam.subVectors(camera.position, deviceGroup.position).normalize();
      const facingFront = tmpNormal.dot(tmpToCam) > 0.04;
      screenEl.style.visibility = facingFront ? 'visible' : 'hidden';
      keysEl.style.visibility = facingFront ? 'visible' : 'hidden';
      wheelEl.style.visibility = facingFront ? 'visible' : 'hidden';

      // ── Verlet Physics for World-Space Cable ──
      plugWorld.copy(strainAnchorLocal).applyMatrix4(plugGroup.matrixWorld);
      cablePts[0].copy(plugWorld);
      cablePrev[0].copy(plugWorld);

      const restCurvePts = getControlPtsWorld();
      restCurvePts[0].copy(plugWorld);
      restCurvePts.splice(1,0,plugWorld.clone().add(new THREE.Vector3(-.109,.196,0)));
      const restCurve = new THREE.CatmullRomCurve3(restCurvePts, false, 'centripetal');
      segLen=restCurve.getLength()/(CABLE_PTS-1);
      const restSamples = restCurve.getSpacedPoints(CABLE_PTS - 1);

      const drag=cableDrag.current;
      if (drag) {
        const target=new THREE.Vector3(2*drag.x/webglMount.clientWidth-1,1-2*drag.y/webglMount.clientHeight,0).unproject(camera);
        target.sub(camera.position).normalize();
        target.multiplyScalar((cablePts[drag.index].z-camera.position.z)/target.z).add(camera.position);
        target.x=Math.min(baseDeviceX-2.06,target.x);
        target.y=THREE.MathUtils.clamp(target.y,-3.08,4.05);
        const delta=target.sub(restSamples[drag.index]).clampLength(0,1);
        restSamples.forEach((sample,i)=>{if(i>3 && i<39)sample.addScaledVector(delta,Math.exp(-(((i-drag.index)/5)**2)));});
      }
      const gravityY = -9.8;
      const damp = 0.9;
      const bodyHalfX = 1.8 + 0.15;
      const bodyHalfY = 3.0 + 0.15;
      const bodyHalfZ = 0.48 + 0.15;
      tmpInvQuat.copy(tmpQuat).invert();

      let maxMoved = 0;
      for (let i = 1; i < CABLE_PTS; i++) {
        const p = cablePts[i];
        const prev = cablePrev[i];
        const vx = THREE.MathUtils.clamp((p.x - prev.x) * damp, -0.08, 0.08);
        const vy = THREE.MathUtils.clamp((p.y - prev.y) * damp, -0.08, 0.08);
        const vz = THREE.MathUtils.clamp((p.z - prev.z) * damp, -0.08, 0.08);
        prev.copy(p);

        if (prefersReduced) {
          p.copy(restSamples[i]);
        } else {
          // Light shaping pull toward resting desk curve so cable stays elegant & never tangles behind body
          const pull = i < 6 || i >= CABLE_PTS - 8 ? 0.35 : 0.085;
          p.x += vx + (restSamples[i].x - p.x) * pull;
          p.y += vy + gravityY * dt * dt * 0.25 + (restSamples[i].y - p.y) * pull;
          p.z += vz + (restSamples[i].z - p.z) * pull;
        }
      }

      // 8 constraint passes
      for (let pass = 0; pass < 8; pass++) {
        cablePts[0].copy(plugWorld);
        // Gently pin end splitter onto the desk
        const endRest = restSamples[CABLE_PTS - 1];
        cablePts[CABLE_PTS - 1].lerp(endRest, 0.35);

        for (let i = 1; i < CABLE_PTS; i++) {
          tmpDelta.subVectors(cablePts[i], cablePts[i - 1]);
          const dist = tmpDelta.length();
          if (dist < 0.0001) continue;
          const diff = (dist - segLen) / dist;
          if (i === 1) {
            cablePts[i].addScaledVector(tmpDelta, -diff);
          } else {
            cablePts[i].addScaledVector(tmpDelta, -diff * 0.5);
            cablePts[i - 1].addScaledVector(tmpDelta, diff * 0.5);
          }
        }

        // Floor & device body-box + 0.15 collisions
        for (let i = 1; i < CABLE_PTS; i++) {
          const p = cablePts[i];
          if (p.y < -3.08) p.y = -3.08;

          // Check inside rotated body box + 0.15
          tmpLocal.subVectors(p, deviceGroup.position).applyQuaternion(tmpInvQuat);
          if (
            Math.abs(tmpLocal.x) < bodyHalfX &&
            Math.abs(tmpLocal.y) < bodyHalfY &&
            Math.abs(tmpLocal.z) < bodyHalfZ
          ) {
            // Push out along shortest axis (prefer -X side for cable!)
            tmpLocal.x = Math.sign(tmpLocal.x)*bodyHalfX;
            p.copy(tmpLocal).applyQuaternion(tmpQuat).add(deviceGroup.position);
          }
        }
      }

      for (let i = 1; i < CABLE_PTS; i++) {
        maxMoved = Math.max(maxMoved, cablePts[i].distanceTo(cablePrev[i]));
      }

      // Rebuild main cable tube when moving (or first 3 frames)
      if (maxMoved > 0.0004 || frameCount <= 3) {
        const liveCurve = new THREE.CatmullRomCurve3(cablePts, false, 'centripetal');
        const nextGeo = new THREE.TubeGeometry(liveCurve, 160, 0.055, 12, false);
        mainCableMesh.geometry.dispose();
        mainCableMesh.geometry = nextGeo;
      }

      // Position splitter, visible Y-branch cables & grounded earbuds clearly separated!
      const splitterPt = cablePts[CABLE_PTS - 1];
      splitterMesh.position.copy(splitterPt);
      splitterShadow.position.set(splitterPt.x + 0.04, -3.12, splitterPt.z);

      const budLPos = compact()? new THREE.Vector3(-.85,-2.955,2.25) : new THREE.Vector3(baseDeviceX - 4.67, -2.94, 0.58);
      const budRPos = compact()? new THREE.Vector3(.02,-2.95,3.45) : new THREE.Vector3(baseDeviceX - 3.93, -2.94, 1.48);

      // Update earbud grounding shadows
      budShadowL.position.set(budLPos.x + 0.04, -3.12, budLPos.z);
      budShadowR.position.set(budRPos.x + 0.04, -3.12, budRPos.z);

      if (frameCount <= 3 || maxMoved > 0.001) {
        const cL = new THREE.CatmullRomCurve3([
          splitterPt.clone(),
          compact()? new THREE.Vector3(-1.43,-3.06,1.88): new THREE.Vector3(splitterPt.x - .56, -3.08, .4),
          new THREE.Vector3(budLPos.x + (compact()?-.32:.32), -3.02, budLPos.z),
        ], false, 'centripetal');
        branchLMesh.geometry.dispose();
        branchLMesh.geometry = new THREE.TubeGeometry(cL, 48, 0.042, 10, false);

        const cR = new THREE.CatmullRomCurve3([
          splitterPt.clone(),
          compact()?new THREE.Vector3(-1.16,-3.08,3.34):new THREE.Vector3(splitterPt.x - .18, -3.08, 1.35),
          new THREE.Vector3(budRPos.x + (compact()?-.32:.32), -3.02, budRPos.z + 0.06),
        ], false, 'centripetal');
        branchRMesh.geometry.dispose();
        branchRMesh.geometry = new THREE.TubeGeometry(cR, 48, 0.042, 10, false);
      }

      earbudL.position.copy(budLPos);
      earbudL.rotation.set(-.46, compact()?.4:-.34, compact()?0:-.13);
      earbudR.position.copy(budRPos);
      earbudR.rotation.set(-.22, compact()?-.09:.29,-.09);
      earbudL.scale.x=earbudR.scale.x=compact()?-1:1;

      place(plugRef.current,plugBody);
      place(dialRef.current,dial);
      place(rockerRef.current,volMesh);
      if(rockerRef.current) rockerRef.current.style.visibility=facingFront?'visible':'hidden';
      const pose=[deviceGroup.rotation.x, deviceGroup.rotation.y, wheelGroup.position.z,centerMesh.position.z,holdSlider.position.x,plugGroup.position.y,grip.rotation.y,dial.rotation.y,...Object.values(keyMeshes).map(m=>m.position.z)].map(n=>n.toFixed(4)).join(',')+led.color.getHex();
      if(frameCount>3 && maxMoved<.0004 && pose===lastPose) return;
      lastPose=pose;
      renderer.render(scene, camera);
      cssRenderer.render(cssScene, camera);
    };

    animate();

    return () => {
      scene.traverse(obj=>{
        if(obj instanceof THREE.Mesh){
          obj.geometry.dispose();
          for(const m of [obj.material].flat())m.dispose();
        }
      });
      keyLamp.shadow.dispose();
      cancelAnimationFrame(rafId);
      window.removeEventListener('resize', onResize);
      delete window.__BB_SET_VIEW__;
      // Reparent CSS3D DOM nodes safely back into rootRef before React unmounts
      if (rootRef.current) {
        if (screenEl.parentNode !== rootRef.current) rootRef.current.appendChild(screenEl);
        if (keysEl.parentNode !== rootRef.current) rootRef.current.appendChild(keysEl);
        if (wheelEl.parentNode !== rootRef.current) rootRef.current.appendChild(wheelEl);
        if (holdEl.parentNode !== rootRef.current) rootRef.current.appendChild(holdEl);
      }
      mainCableMesh.geometry.dispose();
      branchLMesh.geometry.dispose();
      branchRMesh.geometry.dispose();
      wheelLabelsMat.map?.dispose();
      bumpTex.dispose();
      blobTex.dispose();
      envRT.dispose();
      renderer.dispose();
    };
  }, []);

  // Pointer tilt (adds max ±0.12 rad Y, ±0.08 rad X)
  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if(cableDrag.current){
      cableDrag.current.x=e.clientX; cableDrag.current.y=e.clientY;
      return;
    }
    if (bodyDragRef.current.active) {
      const dx = e.clientX - bodyDragRef.current.startX;
      const dy = e.clientY - bodyDragRef.current.startY;
      dragOffsetRef.current.y = THREE.MathUtils.clamp(bodyDragRef.current.baseY + dx * 0.008, -Math.PI, Math.PI);
      dragOffsetRef.current.x = THREE.MathUtils.clamp(bodyDragRef.current.baseX + dy * 0.006, -0.45, 0.45);
      return;
    }
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || e.pointerType==='touch') return;
    const nx = (e.clientX / window.innerWidth) * 2 - 1;
    const ny = (e.clientY / window.innerHeight) * 2 - 1;
    pointerTiltRef.current.y = THREE.MathUtils.clamp(nx * 0.12, -0.12, 0.12);
    pointerTiltRef.current.x = THREE.MathUtils.clamp(ny * 0.08, -0.08, 0.08);
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (screenDomRef.current?.contains(e.target as Node) || wheelDomRef.current?.contains(e.target as Node)) return;
    if ((e.target as HTMLElement).closest('button, input, a, [role="slider"]')) return;
    e.currentTarget.setPointerCapture(e.pointerId);
    if(pickCable.current(e.clientX,e.clientY))return;
    viewOverrideRef.current = null;
    bodyDragRef.current = {
      active: true,
      startX: e.clientX,
      startY: e.clientY,
      baseX: dragOffsetRef.current.x,
      baseY: dragOffsetRef.current.y,
    };
  };

  const handlePointerUp = () => {
    cableDrag.current=null;
    bodyDragRef.current.active = false;
    dragOffsetRef.current.x = 0;
    dragOffsetRef.current.y = 0;
  };

  // Click wheel rotational drag: 1 step per 24 degrees; NEVER triggers a button press!
  const handleWheelPointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (isHoldLocked) return;
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    (e.target as Element).closest('button')?.setPointerCapture(e.pointerId);
    if(!(e.target as Element).closest('button'))e.currentTarget.setPointerCapture(e.pointerId);
    wheelDragRef.current = {
      active: true,
      lastAngle: Math.atan2(e.clientY - cy, e.clientX - cx),
      accum: 0,
      didDrag: false,
      startX: e.clientX,
      startY: e.clientY,
    };
  };

  const handleWheelPointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!wheelDragRef.current.active || isHoldLocked) return;
    const distMoved = Math.hypot(
      e.clientX - wheelDragRef.current.startX,
      e.clientY - wheelDragRef.current.startY
    );
    if (distMoved > 8) {
      wheelDragRef.current.didDrag = true;
      clearHoldSeek();
    }
    const rect = e.currentTarget.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    const angle = Math.atan2(e.clientY - cy, e.clientX - cx);
    let delta = angle - wheelDragRef.current.lastAngle;
    if (delta > Math.PI) delta -= Math.PI * 2;
    if (delta < -Math.PI) delta += Math.PI * 2;
    wheelDragRef.current.lastAngle = angle;

    wheelDragRef.current.accum += delta;
    while (wheelDragRef.current.accum >= STEP_RAD) {
      wheelDragRef.current.accum -= STEP_RAD;
      turn.current-=STEP_RAD; onWheelStep(1); // clockwise = down / louder
    }
    while (wheelDragRef.current.accum <= -STEP_RAD) {
      wheelDragRef.current.accum += STEP_RAD;
      turn.current+=STEP_RAD; onWheelStep(-1); // counter-clockwise = up / quieter
    }
  };

  const handleWheelPointerUp = () => {
    wheelDragRef.current.active = false;
    clearHoldSeek();
  };

  const fireWheelButton = (
    btn: 'menu' | 'prev' | 'next' | 'play' | 'center',
    e: React.MouseEvent<HTMLButtonElement>
  ) => {
    e.currentTarget.blur();
    // Never fire a click after a rotational drag or hold-to-fast-seek!
    if (e.detail && wheelDragRef.current.didDrag) {
      wheelDragRef.current.didDrag = false;
      return;
    }
    if (e.detail && (btn === 'prev' || btn === 'next') && didHoldSeekRef.current) {
      didHoldSeekRef.current = false;
      return;
    }
    onPressButton(btn);
  };

  const dialDrag=useRef({y:0,moved:false});
  if (!webglOk) {
    return (
      <div className="fixed inset-0 flex items-center justify-center p-4 pointer-events-auto">
        <div className="w-[341px] rounded-[42px] bg-[#FFF9EE] p-5 shadow-2xl flex flex-col items-center gap-4">
          <div className="w-[341px] max-w-full h-[245px] overflow-hidden rounded-[14px]">{children}</div>
          <div className="relative w-[200px] h-[200px] rounded-full bg-[#FF8439] flex items-center justify-center shadow-inner">
            <button type="button" onClick={() => onPressButton('menu')} className="absolute top-3 text-xs font-bold text-[#0E2632]">MENU</button>
            <button type="button" onClick={() => onPressButton('prev')} className="absolute left-3 text-sm font-bold text-[#0E2632]">⏮</button>
            <button type="button" onClick={() => onPressButton('next')} className="absolute right-3 text-sm font-bold text-[#0E2632]">⏭</button>
            <button type="button" onClick={() => onPressButton('play')} className="absolute bottom-3 text-sm font-bold text-[#0E2632]">⏯</button>
            <button type="button" onClick={() => onPressButton('center')} className="w-[82px] h-[82px] rounded-full bg-[#FFF9EE]" aria-label="Select" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={rootRef}
      onPointerMove={handlePointerMove}
      onPointerDown={handlePointerDown}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
      className="fixed inset-0 z-10 w-screen h-[100dvh] select-none touch-pan-y cursor-grab active:cursor-grabbing"
      aria-label="3D clay MP3 player stage"
    >
      {/* Full-hero WebGL Canvas */}
      <div ref={webglMountRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Synced CSS3DRenderer Overlay */}
      <div ref={css3dMountRef} className="absolute inset-0 w-full h-full pointer-events-none" />

      {/* Screen DOM Node moved into CSS3DObject by Three.js */}
      <div
        ref={screenDomRef} className="touch-pan-y"
        style={{
          width: `${SCREEN_PX_W}px`,
          height: `${SCREEN_PX_H}px`,
          overflow: 'hidden',
          borderRadius: '14px',
          boxSizing: 'border-box',
          pointerEvents: 'auto',
          backfaceVisibility: 'hidden',
        }}
      >
        {children}
      </div>

      {/* Four Tactile Amber Keys DOM Node moved into CSS3DObject (−5s, Mute, List, +5s) */}
      {/* Exact 1:1 3D X coords: -1.08, -0.36, +0.36, +1.08 * 120px = -129.6, -43.2, +43.2, +129.6 */}
      <div
        ref={keysDomRef}
        style={{
          width: '360px',
          height: '44px',
          position: 'relative',
          pointerEvents: 'auto',
          backfaceVisibility: 'hidden',
        }}
      >
        {(
          [
            { id: 'seek-back', x: -1.08, label: '−5s', aria: 'Rewind 5 seconds' },
            { id: 'mute', x: -0.36, label: isMuted ? 'Unmute' : 'Mute', aria: isMuted ? 'Unmute audio' : 'Mute audio' },
            { id: 'list', x: 0.36, label: 'List', aria: 'Open playlist' },
            { id: 'seek-fwd', x: 1.08, label: '+5s', aria: 'Forward 5 seconds' },
          ] as const
        ).map((k) => {
          const pressed = activeButton === k.id;
          return (
            <button
              key={k.id}
              type="button"
              disabled={isHoldLocked}
              aria-label={k.aria}
              onClick={(e) => {
                e.currentTarget.blur();
                onPressButton(k.id);
              }}
              style={{
                position: 'absolute',
                left: `calc(50% + ${k.x * 120}px)`,
                top: '50%',
              }}
              className={`w-[80px] h-[68px] -translate-x-1/2 -translate-y-1/2 rounded-[10px] text-[18px] font-extrabold text-white flex items-center justify-center transition-transform duration-100 cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-[#FFF3DA] disabled:opacity-50 ${
                pressed ? 'translate-y-[calc(-50%+4px)]' : 'hover:brightness-105'
              }`}
            >
              {k.id==='mute' ? (isMuted ? <VolumeX/> : <Volume2/>) : k.id==='list' ? <ListMusic/> : k.label}
            </button>
          );
        })}
      </div>

      {/* Hold Switch Accessible Hit Target moved into CSS3DObject */}
      <div
        ref={holdDomRef}
        style={{ width: '74px', height: '66px', pointerEvents: 'auto' }}
      >
        <button
          type="button"
          onClick={(e) => {
            e.currentTarget.blur();
            onToggleHold();
          }}
          aria-label={isHoldLocked ? 'Unlock hold switch' : 'Lock hold switch'}
          aria-pressed={isHoldLocked}
          title={isHoldLocked ? 'Hold ON (click or press H)' : 'Hold OFF (click or press H)'}
          className="w-full h-full rounded-full opacity-0 hover:opacity-100 focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[#FFF3DA] bg-[#0E2632]/85 text-[#FF8439] text-[9px] font-bold flex items-center justify-center cursor-pointer"
        >
          {isHoldLocked ? 'LOCK' : 'HOLD'}
        </button>
      </div>

      {/* Accessible Interactive Click Wheel Hit Targets moved into CSS3DObject */}
      <div
        ref={wheelDomRef} className="touch-none"
        onPointerDown={handleWheelPointerDown}
        onPointerMove={handleWheelPointerMove}
        onPointerUp={handleWheelPointerUp}
        onPointerCancel={handleWheelPointerUp}
        style={{
          width: `${WHEEL_PX}px`,
          height: `${WHEEL_PX}px`,
          borderRadius: '9999px',
          pointerEvents: 'auto',
          position: 'relative',
          backfaceVisibility: 'hidden',
        }}
      >
        <button
          type="button"
          onClick={(e) => fireWheelButton('menu', e)}
          aria-label="Menu"
          disabled={isHoldLocked}
          className="absolute top-2 left-1/2 -translate-x-1/2 w-[84px] h-[60px] rounded-full opacity-0 focus:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[#FFF3DA] cursor-pointer"
        />
        <button
          type="button"
          onPointerDown={() => startHoldSeek(-1)}
          onPointerUp={clearHoldSeek}
          onPointerLeave={clearHoldSeek}
          onClick={(e) => fireWheelButton('prev', e)}
          aria-label="Previous song or rewind"
          disabled={isHoldLocked}
          className="absolute left-2 top-1/2 -translate-y-1/2 w-[60px] h-[84px] rounded-full opacity-0 focus:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[#FFF3DA] cursor-pointer"
        />
        <button
          type="button"
          onPointerDown={() => startHoldSeek(1)}
          onPointerUp={clearHoldSeek}
          onPointerLeave={clearHoldSeek}
          onClick={(e) => fireWheelButton('next', e)}
          aria-label="Next song or fast forward"
          disabled={isHoldLocked}
          className="absolute right-2 top-1/2 -translate-y-1/2 w-[60px] h-[84px] rounded-full opacity-0 focus:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[#FFF3DA] cursor-pointer"
        />
        <button
          type="button"
          onClick={(e) => fireWheelButton('play', e)}
          aria-label={isPlaying ? 'Pause' : 'Play'}
          disabled={isHoldLocked}
          className="absolute bottom-2 left-1/2 -translate-x-1/2 w-[84px] h-[60px] rounded-full opacity-0 focus:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[#FFF3DA] cursor-pointer"
        />
        <button
          type="button"
          onClick={(e) => fireWheelButton('center', e)}
          aria-label="Select"
          disabled={isHoldLocked}
          className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[100px] h-[100px] grid place-items-center text-[#153946] rounded-full focus:outline-none focus-visible:opacity-100 focus-visible:ring-2 focus-visible:ring-[#FFF3DA] cursor-pointer"
        >{isPlaying ? <Pause fill="currentColor" size={34}/> : <Play fill="currentColor" size={34}/>}</button>
      </div>

      <button type="button" ref={plugRef} className="hardware plug"
        title={isPluggedIn?'Unplug headphones':'Reconnect headphones'}
        aria-label={isPluggedIn?'Unplug headphone cable':'Plug in headphone cable'}
        onPointerDown={e=>e.currentTarget.setPointerCapture(e.pointerId)}
        onClick={onTogglePlug}/>
      <button type="button" ref={dialRef} className="hardware dial" disabled={isHoldLocked}
        title="Drag to adjust volume · Click to mute" aria-label="Volume dial" aria-pressed={isMuted}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);dialDrag.current={y:e.clientY,moved:false}}}
        onPointerMove={e=>{
          if(!e.currentTarget.hasPointerCapture(e.pointerId))return;
          const delta=e.clientY-dialDrag.current.y;
          if(Math.abs(delta)>=6){
            dialDrag.current={y:e.clientY,moved:true};
            onPressButton(delta<0?'vol-up':'vol-down');
          }
        }}
        onClick={e=>{if(!e.detail||!dialDrag.current.moved)onPressButton('mute')}}/>
      <div className="hardware rocker" ref={rockerRef}>
        <button aria-label="Volume up" title="Volume up" disabled={isHoldLocked} onClick={()=>onPressButton('vol-up')}/>
        <button aria-label="Volume down" title="Volume down" disabled={isHoldLocked} onClick={()=>onPressButton('vol-down')}/>
      </div>
    </div>
  );
};
