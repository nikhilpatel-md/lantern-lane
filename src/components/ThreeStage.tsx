"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { CHARACTERS, type CharacterId, type PropKind } from "@/content/story-lessons";
import { cn } from "@/lib/cn";
import { playBounce, playPop } from "@/lib/sfx";

export type StageMode = "home" | "demo" | "turn" | "celebrate";
export type CharacterPose = "idle" | "talking" | "pointing" | "thinking" | "celebrating";

export interface ThreeStageProps {
  mode: StageMode;
  host?: CharacterId;
  pose?: CharacterPose;
  propKind?: PropKind;
  /** Number of 3D props shown on stage (e.g. 6 diyas, 4 rotlis, 4 blocks, 5 stones). */
  propCount?: number;
  /** How many props are highlighted/lit in demo mode or during a hint. */
  highlightCount?: number;
  /** Key that restarts the 3D demo animation when incremented. */
  demoReplayKey?: number;
  /** Optional wearable from Star Shop ("wear-sunhat" | "wear-crown" | etc.). */
  wearable?: string;
  onTapCharacter?: (id: CharacterId) => void;
  onTapProp?: (propIndex: number, totalLit: number) => void;
  className?: string;
}

/** Creates glossy dark eye + white shine dot + rosy cheek pair on a character head. */
function addCuteFace(head: THREE.Group, zFront: number, yEye = 0.08, spacing = 0.18, cheekColor = 0xff9eb5): THREE.Mesh {
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x2b1d14, roughness: 0.2 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
  const cheekMat = new THREE.MeshStandardMaterial({ color: cheekColor, roughness: 0.6 });

  for (const side of [-1, 1]) {
    const eye = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), eyeMat);
    eye.position.set(side * spacing, yEye, zFront);
    head.add(eye);

    const shine = new THREE.Mesh(new THREE.SphereGeometry(0.024, 8, 8), shineMat);
    shine.position.set(side * spacing + 0.02, yEye + 0.022, zFront + 0.055);
    head.add(shine);

    const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), cheekMat);
    cheek.scale.set(1.2, 0.7, 0.5);
    cheek.position.set(side * (spacing + 0.1), yEye - 0.1, zFront - 0.02);
    head.add(cheek);
  }

  // Talking smile / mouth
  const mouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.062, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x7a3428, roughness: 0.4 }),
  );
  mouth.scale.set(1.3, 0.45, 0.5);
  mouth.position.set(0, yEye - 0.14, zFront + 0.01);
  head.add(mouth);
  return mouth;
}

/** Optional Star Shop hat/crown placed on top of a character's head. */
function addWearable(head: THREE.Group, wearable?: string, yTop = 0.46) {
  if (wearable === "wear-sunhat") {
    const brim = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.5, 0.06, 16),
      new THREE.MeshStandardMaterial({ color: 0xf6c85f, roughness: 0.55 }),
    );
    brim.position.y = yTop;
    head.add(brim);
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.3, 14, 10, 0, Math.PI * 2, 0, Math.PI / 2),
      new THREE.MeshStandardMaterial({ color: 0xf8d678, roughness: 0.55 }),
    );
    dome.position.y = yTop + 0.02;
    head.add(dome);
  } else if (wearable === "wear-crown") {
    const crown = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.22, 0.22, 6),
      new THREE.MeshStandardMaterial({ color: 0xffd447, emissive: 0x664400, roughness: 0.25, metalness: 0.3 }),
    );
    crown.position.y = yTop + 0.1;
    head.add(crown);
  }
}

interface CharacterRig {
  id: CharacterId;
  root: THREE.Group;
  head: THREE.Group;
  mouth: THREE.Mesh;
  rightArm: THREE.Object3D;
  lightbulb: THREE.Group;
  baseY: number;
  jumpTime: number;
}

function buildCharacter(id: CharacterId, wearable?: string): CharacterRig {
  const root = new THREE.Group();
  root.userData.characterId = id;
  const head = new THREE.Group();
  let mouth: THREE.Mesh;
  let rightArm: THREE.Object3D = new THREE.Group();

  if (id === "milo") {
    // Milo the Fox (warm orange, cream belly, pointy ears, fluffy tail)
    const orange = new THREE.MeshStandardMaterial({ color: 0xee7f38, roughness: 0.5 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xfff1d6, roughness: 0.6 });
    const dark = new THREE.MeshStandardMaterial({ color: 0x4a2c1a, roughness: 0.4 });

    const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.38, 0.34, 8, 14), orange);
    body.position.y = 0.56;
    root.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.29, 12, 12), cream);
    belly.position.set(0, 0.52, 0.18);
    root.add(belly);

    head.position.set(0, 1.22, 0);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 14, 14), orange);
    head.add(skull);

    const snout = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.22, 10), cream);
    snout.rotation.x = Math.PI / 2;
    snout.position.set(0, -0.05, 0.4);
    head.add(snout);

    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), dark);
    nose.position.set(0, -0.03, 0.5);
    head.add(nose);

    for (const s of [-1, 1]) {
      const ear = new THREE.Mesh(new THREE.ConeGeometry(0.17, 0.36, 6), orange);
      ear.position.set(s * 0.25, 0.42, 0);
      ear.rotation.z = -s * 0.22;
      head.add(ear);
      const inner = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.22, 6), cream);
      inner.position.set(s * 0.25, 0.4, 0.06);
      inner.rotation.z = -s * 0.22;
      head.add(inner);
    }

    mouth = addCuteFace(head, 0.36, 0.09, 0.16);
    addWearable(head, wearable, 0.42);
    root.add(head);

    const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.26, 6, 8), orange);
    leftArm.position.set(-0.44, 0.62, 0.05);
    leftArm.rotation.z = 0.45;
    root.add(leftArm);

    rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.26, 6, 8), orange);
    rightArm.position.set(0.44, 0.66, 0.08);
    rightArm.rotation.z = -0.55;
    root.add(rightArm);

    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.14, 0.42, 6, 10), orange);
    tail.position.set(-0.26, 0.38, -0.36);
    tail.rotation.set(0.7, 0, 0.5);
    root.add(tail);
  } else if (id === "tara") {
    // Tara the Owl (cozy plum-lavender, cream heart belly, golden eyes, flapping wings)
    const plum = new THREE.MeshStandardMaterial({ color: 0x7b5cb8, roughness: 0.5 });
    const cream = new THREE.MeshStandardMaterial({ color: 0xfff5e4, roughness: 0.6 });
    const gold = new THREE.MeshStandardMaterial({ color: 0xffb830, roughness: 0.35 });

    const body = new THREE.Mesh(new THREE.SphereGeometry(0.46, 14, 14), plum);
    body.scale.set(1, 1.15, 0.95);
    body.position.y = 0.62;
    root.add(body);

    const belly = new THREE.Mesh(new THREE.SphereGeometry(0.35, 12, 12), cream);
    belly.position.set(0, 0.58, 0.22);
    root.add(belly);

    head.position.set(0, 1.16, 0);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 14), plum);
    head.add(skull);

    for (const s of [-1, 1]) {
      const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.24, 5), plum);
      tuft.position.set(s * 0.26, 0.36, 0);
      tuft.rotation.z = -s * 0.3;
      head.add(tuft);
    }

    const beak = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 6), gold);
    beak.rotation.x = Math.PI / 2;
    beak.position.set(0, -0.02, 0.42);
    head.add(beak);

    mouth = addCuteFace(head, 0.35, 0.1, 0.16);
    addWearable(head, wearable, 0.4);
    root.add(head);

    const leftWing = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), plum);
    leftWing.scale.set(0.5, 1.3, 0.8);
    leftWing.position.set(-0.48, 0.68, 0.04);
    leftWing.rotation.z = 0.35;
    root.add(leftWing);

    rightArm = new THREE.Mesh(new THREE.SphereGeometry(0.22, 10, 10), plum);
    rightArm.scale.set(0.5, 1.3, 0.8);
    rightArm.position.set(0.48, 0.72, 0.04);
    rightArm.rotation.z = -0.45;
    root.add(rightArm);
  } else if (id === "pip") {
    // Pip the Turtle (cheerful emerald shell, golden ridge, mint head)
    const shellMat = new THREE.MeshStandardMaterial({ color: 0x2e8b57, roughness: 0.45 });
    const mintMat = new THREE.MeshStandardMaterial({ color: 0x7fd69e, roughness: 0.55 });
    const rimMat = new THREE.MeshStandardMaterial({ color: 0xf4c552, roughness: 0.4 });

    const shell = new THREE.Mesh(new THREE.SphereGeometry(0.48, 14, 12), shellMat);
    shell.scale.set(1.05, 0.9, 1.0);
    shell.position.set(0, 0.56, -0.06);
    root.add(shell);

    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 8, 18), rimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.set(0, 0.44, -0.06);
    root.add(rim);

    head.position.set(0, 1.12, 0.16);
    const skull = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 14), mintMat);
    head.add(skull);
    mouth = addCuteFace(head, 0.32, 0.06, 0.14);
    addWearable(head, wearable, 0.36);
    root.add(head);

    const leftFlipper = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 6, 8), mintMat);
    leftFlipper.position.set(-0.46, 0.5, 0.14);
    leftFlipper.rotation.z = 0.6;
    root.add(leftFlipper);

    rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.22, 6, 8), mintMat);
    rightArm.position.set(0.46, 0.56, 0.14);
    rightArm.rotation.z = -0.6;
    root.add(rightArm);
  } else {
    // Dipa the Glowing Paper Lantern Buddy!
    const lanternMat = new THREE.MeshStandardMaterial({
      color: 0xffc145,
      emissive: 0xd67c10,
      emissiveIntensity: 0.45,
      roughness: 0.35,
    });
    const capMat = new THREE.MeshStandardMaterial({ color: 0xb8611a, roughness: 0.4 });

    head.position.set(0, 0.92, 0);
    const globe = new THREE.Mesh(new THREE.SphereGeometry(0.48, 16, 16), lanternMat);
    globe.scale.set(1, 1.15, 1);
    head.add(globe);

    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.1, 12), capMat);
    topCap.position.y = 0.54;
    head.add(topCap);

    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.22, 0.1, 12), capMat);
    botCap.position.y = -0.54;
    head.add(botCap);

    mouth = addCuteFace(head, 0.44, 0.06, 0.16);
    addWearable(head, wearable, 0.58);
    root.add(head);

    rightArm = new THREE.Mesh(new THREE.SphereGeometry(0.1, 8, 8), lanternMat);
    rightArm.position.set(0.54, 0.9, 0.08);
    root.add(rightArm);
  }

  // Thinking glowing lightbulb floating beside head (shown when pose === "thinking")
  const lightbulb = new THREE.Group();
  const bulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.14, 12, 12),
    new THREE.MeshStandardMaterial({ color: 0xffe566, emissive: 0xffb800, emissiveIntensity: 0.8 }),
  );
  const base = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.08, 8),
    new THREE.MeshStandardMaterial({ color: 0x996622 }),
  );
  base.position.y = -0.14;
  lightbulb.add(bulb, base);
  lightbulb.position.set(0.58, 1.62, 0.15);
  lightbulb.visible = false;
  root.add(lightbulb);

  // Tag all child meshes so raycasting finds the character easily
  root.traverse((obj) => {
    obj.userData.characterId = id;
  });

  return { id, root, head, mouth, rightArm, lightbulb, baseY: 0, jumpTime: 0 };
}

/** Builds interactive 3D props on the right/center of the learning stage. */
function buildProps(kind: PropKind, count: number): THREE.Group[] {
  const props: THREE.Group[] = [];
  const safeCount = Math.max(2, Math.min(10, count));

  for (let i = 0; i < safeCount; i++) {
    const g = new THREE.Group();
    const cols = safeCount <= 5 ? safeCount : 5;
    const row = Math.floor(i / cols);
    const col = i % cols;
    const x = -0.25 + col * 0.62 - ((Math.min(safeCount, cols) - 1) * 0.31) + 0.95;
    const y = row === 0 ? 0.56 : 0.08;
    const z = row * 0.42;

    if (kind === "rotlis") {
      // 3D Brass tray + warm golden rotli disc
      const tray = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.24, 0.05, 16),
        new THREE.MeshStandardMaterial({ color: 0xd9a84e, metalness: 0.35, roughness: 0.35 }),
      );
      const rotli = new THREE.Mesh(
        new THREE.CylinderGeometry(0.23, 0.23, 0.045, 16),
        new THREE.MeshStandardMaterial({ color: 0xf4cf84, roughness: 0.65 }),
      );
      rotli.position.y = 0.05;
      g.add(tray, rotli);
    } else if (kind === "blocks") {
      const palette = [0xff8c6b, 0x6bc5ff, 0xffd166, 0x76d69a, 0xc49bff];
      const block = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 0.44, 0.44),
        new THREE.MeshStandardMaterial({ color: palette[i % palette.length], roughness: 0.4 }),
      );
      block.rotation.y = (i % 2 === 0 ? 1 : -1) * 0.14;
      g.add(block);
    } else if (kind === "stones") {
      const palette = [0x6fd3c8, 0xffc857, 0x6fd3c8, 0xffc857, 0x6fd3c8];
      const stone = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.29, 0.18, 7),
        new THREE.MeshStandardMaterial({ color: palette[i % palette.length], roughness: 0.5 }),
      );
      g.add(stone);
    } else {
      // Glowing 3D festival lanterns / diyas
      const body = new THREE.Mesh(
        new THREE.SphereGeometry(0.21, 14, 14),
        new THREE.MeshStandardMaterial({ color: 0xffb830, emissive: 0x8a4500, emissiveIntensity: 0.35, roughness: 0.35 }),
      );
      body.scale.set(1, 1.15, 1);
      const cap = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.13, 0.06, 10),
        new THREE.MeshStandardMaterial({ color: 0x9c4f18 }),
      );
      cap.position.y = 0.24;
      g.add(body, cap);
    }

    g.position.set(x, y, z);
    g.userData.propIndex = i;
    g.userData.baseY = y;
    g.traverse((obj) => {
      obj.userData.propIndex = i;
    });
    props.push(g);
  }
  return props;
}

export function ThreeStage({
  mode,
  host = "milo",
  pose = "talking",
  propKind = "lanterns",
  propCount = 6,
  highlightCount = 0,
  demoReplayKey = 0,
  wearable,
  onTapCharacter,
  onTapProp,
  className,
}: ThreeStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);
  const [tappedProps, setTappedProps] = useState<Set<number>>(() => new Set());
  const poseRef = useRef<CharacterPose>(pose);
  const highlightRef = useRef<number>(highlightCount);
  const tappedRef = useRef<Set<number>>(tappedProps);

  useEffect(() => {
    poseRef.current = pose;
  }, [pose]);

  useEffect(() => {
    highlightRef.current = highlightCount;
  }, [highlightCount]);

  useEffect(() => {
    tappedRef.current = tappedProps;
  }, [tappedProps]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setTappedProps(new Set());
  }, [mode, propKind, propCount, demoReplayKey]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false, powerPreference: "low-power" });
    } catch {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setFallback(true);
      return;
    }

    const width = container.clientWidth || 360;
    const height = container.clientHeight || 240;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const isHome = mode === "home" || mode === "celebrate";
    scene.background = new THREE.Color(isHome ? 0x2a235e : 0xfef0d2);

    const camera = new THREE.PerspectiveCamera(38, width / height, 0.1, 60);
    camera.position.set(0, 1.85, isHome ? 5.6 : 5.2);
    camera.lookAt(0, 0.85, 0);

    // Warm storybook lighting
    const hemi = new THREE.HemisphereLight(isHome ? 0xffe9b8 : 0xffffff, 0x3b7a57, isHome ? 1.15 : 1.35);
    scene.add(hemi);
    const key = new THREE.DirectionalLight(0xfff4d6, isHome ? 1.1 : 1.25);
    key.position.set(3, 6, 5);
    scene.add(key);
    const warmPoint = new THREE.PointLight(0xffbe42, isHome ? 1.4 : 0.7, 12);
    warmPoint.position.set(0, 2.2, 2.2);
    scene.add(warmPoint);

    // Rolling 3D green meadow hill
    const hill = new THREE.Mesh(
      new THREE.CylinderGeometry(5.5, 6.2, 1.2, 28),
      new THREE.MeshStandardMaterial({ color: isHome ? 0x276b56 : 0x5ab57a, roughness: 0.8 }),
    );
    hill.position.y = -0.6;
    scene.add(hill);

    // Warm wooden stage / path disc
    const path = new THREE.Mesh(
      new THREE.CylinderGeometry(2.7, 2.8, 0.08, 28),
      new THREE.MeshStandardMaterial({ color: isHome ? 0xd8b174 : 0xf5d69c, roughness: 0.7 }),
    );
    path.position.y = 0.01;
    scene.add(path);

    // Background 3D storybook touches (trees, moon, glowing stars)
    if (isHome) {
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xffe9a3 }),
      );
      moon.position.set(2.8, 2.9, -3.8);
      scene.add(moon);

      // Cute low-poly trees
      for (const [tx, tz] of [[-2.6, -2.0], [2.7, -2.2]]) {
        const trunk = new THREE.Mesh(
          new THREE.CylinderGeometry(0.12, 0.16, 0.8, 8),
          new THREE.MeshStandardMaterial({ color: 0x7a4c28 }),
        );
        trunk.position.set(tx, 0.4, tz);
        const foliage = new THREE.Mesh(
          new THREE.ConeGeometry(0.65, 1.4, 7),
          new THREE.MeshStandardMaterial({ color: 0x237352, roughness: 0.7 }),
        );
        foliage.position.set(tx, 1.25, tz);
        scene.add(trunk, foliage);
      }

      // Cozy glowing bakery cottage silhouette behind friends
      const cottage = new THREE.Mesh(
        new THREE.BoxGeometry(1.5, 1.05, 1.1),
        new THREE.MeshStandardMaterial({ color: 0xf0cfa2, roughness: 0.7 }),
      );
      cottage.position.set(0, 0.52, -2.5);
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(1.25, 0.8, 4),
        new THREE.MeshStandardMaterial({ color: 0xc95a2b, roughness: 0.6 }),
      );
      roof.rotation.y = Math.PI / 4;
      roof.position.set(0, 1.44, -2.5);
      const win = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 0.34, 0.05),
        new THREE.MeshBasicMaterial({ color: 0xffe26b }),
      );
      win.position.set(0, 0.62, -1.93);
      scene.add(cottage, roof, win);
    }

    // Characters on stage
    const rigs: CharacterRig[] = [];
    if (mode === "home" || mode === "celebrate") {
      const lineup: { id: CharacterId; x: number; z: number; scale: number }[] = [
        { id: "milo", x: -1.45, z: 0.1, scale: 0.96 },
        { id: "dipa", x: -0.45, z: 0.38, scale: 0.94 },
        { id: "tara", x: 0.55, z: 0.25, scale: 0.94 },
        { id: "pip", x: 1.5, z: 0.08, scale: 0.94 },
      ];
      for (const item of lineup) {
        const rig = buildCharacter(item.id, item.id === "dipa" || item.id === "milo" ? wearable : undefined);
        rig.root.position.set(item.x, 0, item.z);
        rig.root.scale.setScalar(item.scale);
        rig.root.rotation.y = -item.x * 0.14;
        scene.add(rig.root);
        rigs.push(rig);
      }
    } else {
      const rig = buildCharacter(host, wearable);
      rig.root.position.set(-1.35, 0, 0.25);
      rig.root.rotation.y = 0.38;
      scene.add(rig.root);
      rigs.push(rig);
    }

    // Interactive 3D Props in demo / turn mode
    const props: THREE.Group[] = mode === "demo" || mode === "turn" ? buildProps(propKind, propCount) : [];
    for (const p of props) scene.add(p);

    // Floating celebration sparkles
    const sparkles: THREE.Mesh[] = [];
    const sparkGeo = new THREE.OctahedronGeometry(0.08, 0);
    const sparkColors = [0xffe066, 0xff9eb5, 0x7dd3fc, 0x86efac];
    for (let i = 0; i < 16; i++) {
      const sp = new THREE.Mesh(
        sparkGeo,
        new THREE.MeshBasicMaterial({ color: sparkColors[i % sparkColors.length] }),
      );
      sp.position.set((Math.random() - 0.5) * 4.4, 0.5 + Math.random() * 2.2, (Math.random() - 0.5) * 1.8);
      sp.visible = mode === "celebrate" || mode === "home";
      scene.add(sp);
      sparkles.push(sp);
    }

    // Raycaster for tapping 3D characters & 3D props
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();

    const handleClick = (ev: MouseEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);

      if (props.length > 0) {
        const propHits = raycaster.intersectObjects(props, true);
        if (propHits.length > 0) {
          const idx = propHits[0].object.userData.propIndex as number | undefined;
          if (idx !== undefined) {
            playPop();
            const next = new Set(tappedRef.current);
            if (next.has(idx)) next.delete(idx);
            else next.add(idx);
            setTappedProps(next);
            onTapProp?.(idx, next.size);
            return;
          }
        }
      }

      const charRoots = rigs.map((r) => r.root);
      const charHits = raycaster.intersectObjects(charRoots, true);
      if (charHits.length > 0) {
        const cid = charHits[0].object.userData.characterId as CharacterId | undefined;
        if (cid) {
          playBounce();
          const rig = rigs.find((r) => r.id === cid);
          if (rig) rig.jumpTime = 0.55;
          onTapCharacter?.(cid);
        }
      }
    };

    renderer.domElement.addEventListener("click", handleClick);

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 240;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    // Smooth animation loop
    let rafId = 0;
    const clock = new THREE.Clock();

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const t = clock.elapsedTime;
      const curPose = poseRef.current;

      for (let i = 0; i < rigs.length; i++) {
        const rig = rigs[i];
        const phaseOffset = i * 1.1;
        let yOffset = Math.sin(t * 2.4 + phaseOffset) * 0.05;

        if (rig.jumpTime > 0) {
          rig.jumpTime = Math.max(0, rig.jumpTime - dt);
          yOffset += Math.sin((rig.jumpTime / 0.55) * Math.PI) * 0.45;
        }

        if (mode === "celebrate" || curPose === "celebrating") {
          yOffset += Math.abs(Math.sin(t * 6.5 + phaseOffset)) * 0.28;
          rig.rightArm.rotation.z = -1.2 + Math.sin(t * 10 + phaseOffset) * 0.35;
          rig.head.rotation.z = Math.sin(t * 5 + phaseOffset) * 0.12;
          rig.mouth.scale.y = 1.0;
          rig.lightbulb.visible = false;
        } else if (curPose === "thinking") {
          rig.head.rotation.z = 0.18 + Math.sin(t * 2) * 0.05;
          rig.rightArm.rotation.z = -0.3;
          rig.mouth.scale.y = 0.4;
          rig.lightbulb.visible = true;
          rig.lightbulb.position.y = 1.62 + Math.sin(t * 3.5) * 0.06;
        } else if (curPose === "talking" || curPose === "pointing") {
          rig.head.rotation.z = Math.sin(t * 3.2) * 0.07;
          rig.rightArm.rotation.z = -0.75 + Math.sin(t * 7.5) * 0.32;
          rig.mouth.scale.y = 0.45 + Math.abs(Math.sin(t * 11)) * 0.65;
          rig.lightbulb.visible = false;
        } else {
          rig.head.rotation.z = Math.sin(t * 1.8 + phaseOffset) * 0.05;
          rig.rightArm.rotation.z = -0.5 + Math.sin(t * 2.2 + phaseOffset) * 0.12;
          rig.mouth.scale.y = 0.45;
          rig.lightbulb.visible = false;
        }

        rig.root.position.y = rig.baseY + yOffset;
      }

      // Animate 3D props: sequential light-up in demo mode, or interactive glow when tapped/highlighted
      const demoLit = mode === "demo" ? Math.min(props.length, Math.floor(t * 1.6) + 1) : highlightRef.current;
      for (let i = 0; i < props.length; i++) {
        const p = props[i];
        const isLit = i < demoLit || tappedRef.current.has(i);
        const baseY = (p.userData.baseY as number) ?? 0.3;
        p.position.y = baseY + (isLit ? 0.1 + Math.sin(t * 4 + i) * 0.05 : Math.sin(t * 1.5 + i) * 0.02);
        p.scale.setScalar(isLit ? 1.14 : 0.94);
        p.rotation.y = isLit ? Math.sin(t * 2.2 + i) * 0.25 : 0;
      }

      // Animate sparkles
      const showSparks = mode === "celebrate" || curPose === "celebrating" || mode === "home";
      for (let i = 0; i < sparkles.length; i++) {
        const sp = sparkles[i];
        sp.visible = showSparks;
        if (showSparks) {
          sp.rotation.y += dt * 2.4;
          sp.position.y += dt * (mode === "home" ? 0.18 : 0.65);
          if (sp.position.y > 2.9) sp.position.y = 0.4;
        }
      }

      renderer.render(scene, camera);
    };

    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("click", handleClick);
      renderer.dispose();
    };
  }, [mode, host, propKind, propCount, demoReplayKey, wearable, onTapCharacter, onTapProp]);

  if (fallback) {
    const info = CHARACTERS[host];
    return (
      <div
        data-testid="three-stage-fallback"
        className={cn(
          "flex h-56 w-full flex-col items-center justify-center rounded-[24px] border-2 border-edge bg-gradient-to-b from-[#FFF3D1] to-[#E5F7EC] p-4 text-center sm:h-64",
          className,
        )}
      >
        <div className="text-6xl bob">{info.emoji}</div>
        <p className="head mt-2 text-lg text-ink">{info.name} is ready!</p>
      </div>
    );
  }

  return (
    <div
      data-testid="three-stage"
      data-stage-mode={mode}
      data-stage-host={host}
      className={cn(
        "relative h-56 w-full overflow-hidden rounded-[24px] border-2 border-[#D9B072] shadow-md sm:h-64",
        className,
      )}
    >
      <div ref={mountRef} className="h-full w-full cursor-pointer" />
      {mode === "turn" && tappedProps.size > 0 && (
        <div
          data-testid="three-tap-counter"
          className="pointer-events-none absolute top-2.5 right-2.5 rounded-full border-2 border-head bg-marigold px-3 py-1 text-xs font-black text-ink shadow-sm"
        >
          Counted: {tappedProps.size}
        </div>
      )}
      {mode === "home" && (
        <div className="pointer-events-none absolute bottom-2 left-1/2 -translate-x-1/2 rounded-full bg-black/40 px-3 py-1 text-[11px] font-extrabold text-amber-100 backdrop-blur-xs">
          Tap Milo, Dipa, Tara, or Pip to say hi!
        </div>
      )}
    </div>
  );
}
