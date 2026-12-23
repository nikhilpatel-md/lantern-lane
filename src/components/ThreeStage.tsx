"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import {
  CHARACTERS,
  propEmoji,
  type CharacterId,
  type DemoAnimation,
  type PropKind,
} from "@/content/story-lessons";
import { cn } from "@/lib/cn";
import { playBounce, playPop } from "@/lib/sfx";

export type StageMode = "home" | "demo" | "turn" | "celebrate";
export type CharacterPose = "idle" | "talking" | "pointing" | "thinking" | "celebrating";

export interface ThreeStageProps {
  mode: StageMode;
  host?: CharacterId;
  pose?: CharacterPose;
  propKind?: PropKind;
  /** Number of 3D props shown on stage (0..12). */
  propCount?: number;
  /** Exact indices of props currently lit/active. */
  litIndices?: number[];
  /** For takeaway scenes: props at index >= dimmedFromIndex gently float off to the side. */
  dimmedFromIndex?: number;
  /** Group A size for addition scenes (slides together with Group B in demo). */
  groupASize?: number;
  /** Demo animation style when mode === "demo". */
  demoAnimation?: DemoAnimation;
  /** Optional 3D Tens & Ones builder mode (renders 3D 10-lantern bundles + 1-diyas). */
  tensCount?: number;
  onesCount?: number;
  /** Key that restarts the 3D demo animation when incremented. */
  demoReplayKey?: number;
  /** Key that triggers a warm golden sequential re-demonstration pulse on a miss. */
  hintPulseKey?: number;
  /** Number of target props to highlight during hintPulseKey wave. */
  hintTargetCount?: number;
  /** Optional wearable from Star Shop ("wear-sunhat" | "wear-crown" | etc.). */
  wearable?: string;
  onTapCharacter?: (id: CharacterId) => void;
  onTapProp?: (propIndex: number) => void;
  className?: string;
}

/** Creates glossy dark eye + white shine dot + rosy cheek pair + animated mouth on a character head. */
function addCuteFace(
  head: THREE.Group,
  zFront: number,
  yEye = 0.08,
  spacing = 0.18,
  cheekColor = 0xff9eb5,
): THREE.Mesh {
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

  const mouth = new THREE.Mesh(
    new THREE.SphereGeometry(0.062, 10, 10),
    new THREE.MeshStandardMaterial({ color: 0x7a3428, roughness: 0.4 }),
  );
  mouth.scale.set(1.3, 0.45, 0.5);
  mouth.position.set(0, yEye - 0.14, zFront + 0.01);
  head.add(mouth);
  return mouth;
}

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
      new THREE.MeshStandardMaterial({
        color: 0xffd447,
        emissive: 0x664400,
        roughness: 0.25,
        metalness: 0.3,
      }),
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
  leftArm: THREE.Object3D;
  rightArm: THREE.Object3D;
  thinkBulb: THREE.Mesh;
  baseY: number;
  baseX: number;
}

function buildMilo(wearable?: string): CharacterRig {
  const root = new THREE.Group();
  const fur = new THREE.MeshStandardMaterial({ color: 0xeb7e3a, roughness: 0.55 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xfff3de, roughness: 0.65 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x3b2416, roughness: 0.35 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.54, 16, 14), fur);
  body.scale.set(0.95, 1.12, 0.88);
  body.position.y = 0.55;
  root.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.36, 14, 12), cream);
  belly.scale.set(0.92, 1.05, 0.5);
  belly.position.set(0, 0.5, 0.34);
  root.add(belly);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.82, 12), fur);
  tail.rotation.z = -0.85;
  tail.rotation.x = 0.35;
  tail.position.set(-0.56, 0.38, -0.32);
  root.add(tail);

  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 6, 10), fur);
  leftArm.position.set(-0.54, 0.66, 0.14);
  leftArm.rotation.z = 0.55;
  root.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.28, 6, 10), fur);
  rightArm.position.set(0.54, 0.66, 0.14);
  rightArm.rotation.z = -0.55;
  root.add(rightArm);

  const head = new THREE.Group();
  head.position.set(0, 1.28, 0.04);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.47, 16, 14), fur);
  skull.scale.set(1.12, 0.96, 0.98);
  head.add(skull);

  const snout = new THREE.Mesh(new THREE.SphereGeometry(0.2, 12, 10), cream);
  snout.scale.set(1.1, 0.78, 1.15);
  snout.position.set(0, -0.08, 0.38);
  head.add(snout);

  const nose = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 10), dark);
  nose.position.set(0, -0.02, 0.56);
  head.add(nose);

  for (const side of [-1, 1]) {
    const ear = new THREE.Mesh(new THREE.ConeGeometry(0.19, 0.44, 8), fur);
    ear.position.set(side * 0.28, 0.46, 0);
    ear.rotation.z = -side * 0.16;
    head.add(ear);
    const inner = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.28, 8), cream);
    inner.position.set(side * 0.28, 0.43, 0.05);
    inner.rotation.z = -side * 0.16;
    head.add(inner);
  }

  const mouth = addCuteFace(head, 0.43, 0.08, 0.2);
  addWearable(head, wearable, 0.48);
  root.add(head);

  const thinkBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe45e }),
  );
  thinkBulb.position.set(0.62, 1.92, 0.1);
  thinkBulb.visible = false;
  root.add(thinkBulb);

  return { id: "milo", root, head, mouth, leftArm, rightArm, thinkBulb, baseY: 0, baseX: 0 };
}

function buildDipa(wearable?: string): CharacterRig {
  const root = new THREE.Group();
  const glow = new THREE.MeshStandardMaterial({
    color: 0xffc745,
    emissive: 0xd67c18,
    emissiveIntensity: 0.45,
    roughness: 0.35,
  });
  const capMat = new THREE.MeshStandardMaterial({ color: 0xb05b1b, roughness: 0.45 });

  const head = new THREE.Group();
  head.position.set(0, 0.98, 0);
  const lanternBody = new THREE.Mesh(new THREE.SphereGeometry(0.56, 18, 16), glow);
  lanternBody.scale.set(1.0, 1.16, 0.95);
  head.add(lanternBody);

  const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 0.14, 14), capMat);
  topCap.position.y = 0.62;
  head.add(topCap);

  const bottomCap = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.26, 0.12, 14), capMat);
  bottomCap.position.y = -0.62;
  head.add(bottomCap);

  const mouth = addCuteFace(head, 0.52, 0.04, 0.2, 0xff8a7a);
  addWearable(head, wearable, 0.68);
  root.add(head);

  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.24, 6, 10), capMat);
  leftArm.position.set(-0.6, 0.88, 0.12);
  leftArm.rotation.z = 0.7;
  root.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.24, 6, 10), capMat);
  rightArm.position.set(0.6, 0.88, 0.12);
  rightArm.rotation.z = -0.7;
  root.add(rightArm);

  const thinkBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe45e }),
  );
  thinkBulb.position.set(0.65, 1.85, 0.1);
  thinkBulb.visible = false;
  root.add(thinkBulb);

  return { id: "dipa", root, head, mouth, leftArm, rightArm, thinkBulb, baseY: 0.08, baseX: 0 };
}

function buildTara(wearable?: string): CharacterRig {
  const root = new THREE.Group();
  const plum = new THREE.MeshStandardMaterial({ color: 0x7c5cb8, roughness: 0.55 });
  const cream = new THREE.MeshStandardMaterial({ color: 0xf7eedc, roughness: 0.65 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xf5b83d, roughness: 0.35 });

  const body = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 14), plum);
  body.scale.set(1.0, 1.15, 0.9);
  body.position.y = 0.62;
  root.add(body);

  const belly = new THREE.Mesh(new THREE.SphereGeometry(0.4, 14, 12), cream);
  belly.scale.set(0.95, 1.05, 0.45);
  belly.position.set(0, 0.56, 0.36);
  root.add(belly);

  const leftArm = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), plum);
  leftArm.scale.set(0.55, 1.3, 0.75);
  leftArm.position.set(-0.56, 0.72, 0.08);
  leftArm.rotation.z = 0.4;
  root.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.SphereGeometry(0.24, 12, 10), plum);
  rightArm.scale.set(0.55, 1.3, 0.75);
  rightArm.position.set(0.56, 0.72, 0.08);
  rightArm.rotation.z = -0.4;
  root.add(rightArm);

  const head = new THREE.Group();
  head.position.set(0, 1.3, 0.02);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.46, 16, 14), plum);
  skull.scale.set(1.08, 0.95, 0.95);
  head.add(skull);

  for (const side of [-1, 1]) {
    const tuft = new THREE.Mesh(new THREE.ConeGeometry(0.13, 0.28, 7), plum);
    tuft.position.set(side * 0.32, 0.4, 0);
    tuft.rotation.z = -side * 0.32;
    head.add(tuft);
  }

  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 8), gold);
  beak.rotation.x = Math.PI / 2;
  beak.position.set(0, -0.02, 0.47);
  head.add(beak);

  const mouth = addCuteFace(head, 0.42, 0.1, 0.21, 0xffa8c5);
  addWearable(head, wearable, 0.48);
  root.add(head);

  const thinkBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe45e }),
  );
  thinkBulb.position.set(0.62, 1.92, 0.1);
  thinkBulb.visible = false;
  root.add(thinkBulb);

  return { id: "tara", root, head, mouth, leftArm, rightArm, thinkBulb, baseY: 0, baseX: 0 };
}

function buildPip(wearable?: string): CharacterRig {
  const root = new THREE.Group();
  const green = new THREE.MeshStandardMaterial({ color: 0x4ba870, roughness: 0.5 });
  const shellMat = new THREE.MeshStandardMaterial({ color: 0x26734d, roughness: 0.45 });
  const rimMat = new THREE.MeshStandardMaterial({ color: 0xe6b647, roughness: 0.45 });

  const shell = new THREE.Mesh(new THREE.SphereGeometry(0.56, 16, 14), shellMat);
  shell.scale.set(1.05, 0.92, 1.0);
  shell.position.set(0, 0.58, -0.08);
  root.add(shell);

  const rim = new THREE.Mesh(new THREE.TorusGeometry(0.52, 0.08, 10, 18), rimMat);
  rim.rotation.x = Math.PI / 2;
  rim.position.set(0, 0.46, -0.04);
  root.add(rim);

  const leftArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 6, 10), green);
  leftArm.position.set(-0.56, 0.56, 0.18);
  leftArm.rotation.z = 0.65;
  root.add(leftArm);

  const rightArm = new THREE.Mesh(new THREE.CapsuleGeometry(0.11, 0.24, 6, 10), green);
  rightArm.position.set(0.56, 0.56, 0.18);
  rightArm.rotation.z = -0.65;
  root.add(rightArm);

  const head = new THREE.Group();
  head.position.set(0, 1.18, 0.16);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), green);
  skull.scale.set(1.06, 0.95, 1.02);
  head.add(skull);

  const mouth = addCuteFace(head, 0.39, 0.06, 0.18, 0xffa6b8);
  addWearable(head, wearable, 0.44);
  root.add(head);

  const thinkBulb = new THREE.Mesh(
    new THREE.SphereGeometry(0.13, 12, 12),
    new THREE.MeshBasicMaterial({ color: 0xffe45e }),
  );
  thinkBulb.position.set(0.62, 1.82, 0.1);
  thinkBulb.visible = false;
  root.add(thinkBulb);

  return { id: "pip", root, head, mouth, leftArm, rightArm, thinkBulb, baseY: 0, baseX: 0 };
}

function buildCharacter(id: CharacterId, wearable?: string): CharacterRig {
  const rig =
    id === "milo"
      ? buildMilo(wearable)
      : id === "dipa"
        ? buildDipa(wearable)
        : id === "tara"
          ? buildTara(wearable)
          : buildPip(wearable);
  rig.root.userData.characterId = id;
  rig.root.traverse((obj) => {
    obj.userData.characterId = id;
  });
  return rig;
}

/** Builds a 5-pointed star geometry for 3D star props. */
function createStarGeometry(outerR = 0.23, innerR = 0.105): THREE.ExtrudeGeometry {
  const shape = new THREE.Shape();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 + Math.PI / 2;
    const x = Math.cos(angle) * r;
    const y = Math.sin(angle) * r;
    if (i === 0) shape.moveTo(x, y);
    else shape.lineTo(x, y);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, { depth: 0.08, bevelEnabled: true, bevelThickness: 0.025, bevelSize: 0.02, bevelSegments: 2 });
  geo.center();
  return geo;
}

/** Creates a single recognizable, charming 3D prop matching the lesson's story. */
function createSingleProp(kind: PropKind, index: number): THREE.Group {
  const g = new THREE.Group();

  if (kind === "diyas") {
    // Authentic terracotta clay diya saucer + pinched spout + golden oil + flickering flame!
    const clayMat = new THREE.MeshStandardMaterial({ color: 0xc95f32, roughness: 0.65 });
    const trimMat = new THREE.MeshStandardMaterial({ color: 0xe68b45, roughness: 0.5 });
    const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.14, 0.12, 16), clayMat);
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.23, 0.028, 8, 18), trimMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.055;
    const spout = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.18, 8), clayMat);
    spout.rotation.x = Math.PI / 2;
    spout.position.set(0, 0.03, 0.22);
    const oil = new THREE.Mesh(
      new THREE.CylinderGeometry(0.19, 0.19, 0.02, 14),
      new THREE.MeshStandardMaterial({ color: 0xd99226, roughness: 0.3, metalness: 0.1 }),
    );
    oil.position.y = 0.045;

    // Animated flame group (lights up when tapped / demonstrated!)
    const flameGroup = new THREE.Group();
    flameGroup.name = "flame";
    flameGroup.position.set(0, 0.15, 0.14);
    const outerFlame = new THREE.Mesh(
      new THREE.SphereGeometry(0.078, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xff8c1a }),
    );
    outerFlame.scale.set(0.85, 1.9, 0.85);
    const innerFlame = new THREE.Mesh(
      new THREE.SphereGeometry(0.045, 8, 8),
      new THREE.MeshBasicMaterial({ color: 0xfff399 }),
    );
    innerFlame.scale.set(0.8, 1.6, 0.8);
    innerFlame.position.y = -0.02;
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(0.17, 10, 10),
      new THREE.MeshBasicMaterial({ color: 0xffd15c, transparent: true, opacity: 0.32 }),
    );
    flameGroup.add(outerFlame, innerFlame, halo);
    g.add(bowl, rim, spout, oil, flameGroup);
  } else if (kind === "rotlis") {
    // Gleaming brass thali tray + warm golden rotli flatbread with toasted spots
    const tray = new THREE.Mesh(
      new THREE.CylinderGeometry(0.29, 0.25, 0.045, 18),
      new THREE.MeshStandardMaterial({ color: 0xdba948, metalness: 0.38, roughness: 0.32 }),
    );
    const rotli = new THREE.Mesh(
      new THREE.CylinderGeometry(0.235, 0.235, 0.042, 18),
      new THREE.MeshStandardMaterial({ color: 0xf4cf84, roughness: 0.72 }),
    );
    rotli.position.y = 0.045;
    // Cute toasted golden-brown spots on the rotli
    const spotMat = new THREE.MeshStandardMaterial({ color: 0xc98a42, roughness: 0.8 });
    for (const [sx, sz, r] of [[-0.08, 0.05, 0.04], [0.09, -0.04, 0.035], [0.01, 0.1, 0.03]]) {
      const spot = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.008, 8), spotMat);
      spot.position.set(sx, 0.068, sz);
      g.add(spot);
    }
    g.add(tray, rotli);
  } else if (kind === "mangoes") {
    const mango = new THREE.Mesh(
      new THREE.SphereGeometry(0.2, 14, 12),
      new THREE.MeshStandardMaterial({ color: 0xffa62b, emissive: 0x6b3200, emissiveIntensity: 0.12, roughness: 0.4 }),
    );
    mango.scale.set(1.18, 0.92, 0.92);
    mango.rotation.z = 0.25;
    mango.position.y = 0.12;
    const leaf = new THREE.Mesh(
      new THREE.SphereGeometry(0.09, 10, 8),
      new THREE.MeshStandardMaterial({ color: 0x3da854, roughness: 0.55 }),
    );
    leaf.scale.set(1.5, 0.3, 0.7);
    leaf.position.set(0.06, 0.3, 0);
    leaf.rotation.z = 0.4;
    g.add(mango, leaf);
  } else if (kind === "ladoos") {
    const dish = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.2, 0.035, 16),
      new THREE.MeshStandardMaterial({ color: 0xdba948, metalness: 0.35, roughness: 0.35 }),
    );
    const ladoo = new THREE.Mesh(
      new THREE.SphereGeometry(0.18, 14, 14),
      new THREE.MeshStandardMaterial({ color: 0xf59e1d, emissive: 0x6b3800, emissiveIntensity: 0.15, roughness: 0.55 }),
    );
    ladoo.position.y = 0.16;
    g.add(dish, ladoo);
  } else if (kind === "lotus") {
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(0.28, 0.28, 0.03, 18),
      new THREE.MeshStandardMaterial({ color: 0x3ca364, roughness: 0.6 }),
    );
    const petalMat = new THREE.MeshStandardMaterial({ color: 0xff85b3, emissive: 0x6b183a, emissiveIntensity: 0.15, roughness: 0.45 });
    for (let p = 0; p < 6; p++) {
      const a = (p * Math.PI * 2) / 6;
      const petal = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), petalMat);
      petal.scale.set(0.7, 1.35, 0.45);
      petal.position.set(Math.cos(a) * 0.12, 0.12, Math.sin(a) * 0.12);
      petal.rotation.y = -a;
      petal.rotation.z = 0.45;
      g.add(petal);
    }
    const center = new THREE.Mesh(
      new THREE.SphereGeometry(0.08, 10, 10),
      new THREE.MeshStandardMaterial({ color: 0xffd54f, roughness: 0.4 }),
    );
    center.position.y = 0.13;
    g.add(pad, center);
  } else if (kind === "stars") {
    const star = new THREE.Mesh(
      createStarGeometry(),
      new THREE.MeshStandardMaterial({ color: 0xffd447, emissive: 0x8a5800, emissiveIntensity: 0.22, roughness: 0.3 }),
    );
    star.position.y = 0.18;
    g.add(star);
  } else if (kind === "blocks") {
    const palette = [0xff8c6b, 0x6bc5ff, 0xffd166, 0x76d69a, 0xc49bff];
    const block = new THREE.Mesh(
      new THREE.BoxGeometry(0.4, 0.4, 0.4),
      new THREE.MeshStandardMaterial({ color: palette[index % palette.length], roughness: 0.42 }),
    );
    block.position.y = 0.18;
    block.rotation.y = (index % 2 === 0 ? 1 : -1) * 0.12;
    g.add(block);
  } else if (kind === "stones") {
    const palette = [0x5fd1c5, 0xffc857, 0xa892ff, 0x6bd68a, 0xff9d76];
    const stone = new THREE.Mesh(
      new THREE.CylinderGeometry(0.24, 0.28, 0.18, 6),
      new THREE.MeshStandardMaterial({ color: palette[index % palette.length], roughness: 0.4 }),
    );
    stone.position.y = 0.09;
    g.add(stone);
  } else {
    // Festive ribbed paper lantern with gold caps & hanging tassel
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(0.22, 14, 12),
      new THREE.MeshStandardMaterial({
        color: 0xffb830,
        emissive: 0x994c00,
        emissiveIntensity: 0.28,
        roughness: 0.35,
      }),
    );
    body.scale.set(1, 1.16, 1);
    body.position.y = 0.2;
    const capMat = new THREE.MeshStandardMaterial({ color: 0xa65317, roughness: 0.4 });
    const topCap = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 0.055, 10), capMat);
    topCap.position.y = 0.45;
    const botCap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.1, 0.05, 10), capMat);
    botCap.position.y = -0.04;
    const tassel = new THREE.Mesh(
      new THREE.ConeGeometry(0.05, 0.14, 8),
      new THREE.MeshStandardMaterial({ color: 0xe85545, roughness: 0.5 }),
    );
    tassel.position.y = -0.13;
    g.add(body, topCap, botCap, tassel);
  }

  // Soft glowing base ring shown when lit or highlighted
  const ring = new THREE.Mesh(
    new THREE.RingGeometry(0.24, 0.32, 20),
    new THREE.MeshBasicMaterial({ color: 0xffe26a, side: THREE.DoubleSide, transparent: true, opacity: 0.0 }),
  );
  ring.name = "glowRing";
  ring.rotation.x = -Math.PI / 2;
  ring.position.y = -0.03;
  g.add(ring);

  return g;
}

interface PropEntry {
  group: THREE.Group;
  index: number;
  baseX: number;
  baseY: number;
  baseZ: number;
  /** Initial separated X for addition slide-together demos. */
  startX: number;
  isGone: boolean;
}

/** Center of the prop area (right of the host) and how far apart the two groups start in the add demo. */
const PROP_AREA_CENTER = 0.92;
const DEMO_SPLIT = 0.32;
/** Host position in lesson modes. */
const HOST_X = -1.62;

function buildStageProps(
  kind: PropKind,
  count: number,
  groupASize?: number,
  dimmedFromIndex?: number,
  isDemoAdd?: boolean,
): PropEntry[] {
  const entries: PropEntry[] = [];
  const safeCount = Math.max(0, Math.min(12, count));
  const cols = safeCount <= 5 ? Math.max(1, safeCount) : safeCount <= 10 ? 5 : 6;

  for (let i = 0; i < safeCount; i++) {
    const g = createSingleProp(kind, i);
    const row = Math.floor(i / cols);
    const col = i % cols;
    const rowCount = row === 0 ? Math.min(safeCount, cols) : safeCount - cols;
    const spacing = safeCount > 8 ? 0.56 : 0.64;
    const centerOffset = ((rowCount - 1) * spacing) / 2;

    // v8.2: keep every prop in the open area right of the character, including the
    // separated start positions of the addition demo, so the host never covers a prop.
    const compactSpacing = safeCount > 8 ? 0.46 : 0.5;
    const baseX = PROP_AREA_CENTER + col * compactSpacing - ((rowCount - 1) * compactSpacing) / 2;
    const baseY = row === 0 ? 0.38 : 0.05;
    const baseZ = row === 0 ? -0.1 : 0.58;

    let startX = baseX;
    if (isDemoAdd && groupASize && groupASize > 0 && groupASize < safeCount) {
      startX = i < groupASize ? baseX - DEMO_SPLIT : baseX + DEMO_SPLIT;
    } else if (groupASize && groupASize > 0 && groupASize < safeCount && safeCount <= 10) {
      // Gentle visual group separation in turn mode for A + B
      const gap = i < groupASize ? -0.16 : 0.22;
      startX = baseX + gap;
    }

    const isGone = dimmedFromIndex !== undefined && i >= dimmedFromIndex;
    g.position.set(isGone ? baseX + 0.45 : startX, isGone ? baseY + 0.48 : baseY, baseZ);
    g.userData.propIndex = i;
    g.traverse((obj) => {
      obj.userData.propIndex = i;
    });

    entries.push({ group: g, index: i, baseX: isDemoAdd ? baseX : startX, baseY, baseZ, startX, isGone });
  }
  return entries;
}

/** Builds 3D Tens-Lantern Bundles + Ones-Diyas for 2-digit place-value building. */
function buildTensOnesProps(tensCount: number, onesCount: number): THREE.Group[] {
  const groups: THREE.Group[] = [];
  const safeTens = Math.max(0, Math.min(9, tensCount));
  const safeOnes = Math.max(0, Math.min(9, onesCount));

  // Tens bundles on the left side of the tray (tall glowing golden lantern stacks)
  for (let i = 0; i < safeTens; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const stack = new THREE.Group();
    const l1 = createSingleProp("lanterns", i);
    const l2 = createSingleProp("lanterns", i);
    l2.position.y = 0.46;
    l2.scale.setScalar(0.88);
    stack.add(l1, l2);
    stack.position.set(-0.22 + col * 0.48, 0.08 + row * 0.04, -0.3 + row * 0.42);
    stack.scale.setScalar(0.82);
    groups.push(stack);
  }

  // Ones diyas on the right side of the tray (all lit!)
  for (let i = 0; i < safeOnes; i++) {
    const col = i % 3;
    const row = Math.floor(i / 3);
    const diya = createSingleProp("diyas", i);
    diya.position.set(1.25 + col * 0.46, 0.08 + row * 0.03, -0.25 + row * 0.44);
    diya.scale.setScalar(0.88);
    groups.push(diya);
  }

  return groups;
}

export function ThreeStage({
  mode,
  host = "milo",
  pose = "talking",
  propKind = "diyas",
  propCount = 5,
  litIndices,
  dimmedFromIndex,
  groupASize,
  demoAnimation = "count",
  tensCount,
  onesCount,
  demoReplayKey = 0,
  hintPulseKey = 0,
  hintTargetCount = 0,
  wearable,
  onTapCharacter,
  onTapProp,
  className,
}: ThreeStageProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const [fallback, setFallback] = useState(false);

  const poseRef = useRef<CharacterPose>(pose);
  const litSetRef = useRef<Set<number>>(new Set(litIndices ?? []));
  const hintStartRef = useRef<number>(-999);
  const hintTargetRef = useRef<number>(hintTargetCount);
  const onTapCharacterRef = useRef(onTapCharacter);
  const onTapPropRef = useRef(onTapProp);

  useEffect(() => {
    poseRef.current = pose;
  }, [pose]);

  useEffect(() => {
    litSetRef.current = new Set(litIndices ?? []);
  }, [litIndices]);

  useEffect(() => {
    hintTargetRef.current = hintTargetCount;
  }, [hintTargetCount]);

  useEffect(() => {
    onTapCharacterRef.current = onTapCharacter;
    onTapPropRef.current = onTapProp;
  }, [onTapCharacter, onTapProp]);

  useEffect(() => {
    if (hintPulseKey > 0) {
      hintStartRef.current = performance.now() / 1000;
    }
  }, [hintPulseKey]);

  const isTensOnes = tensCount !== undefined || onesCount !== undefined;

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
    const height = container.clientHeight || 320;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(width, height);
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    container.innerHTML = "";
    container.appendChild(renderer.domElement);

    const scene = new THREE.Scene();
    const isNight = mode === "home" || mode === "celebrate";
    scene.background = new THREE.Color(isNight ? 0x1d1c44 : 0xfff5de);

    const aspect = width / Math.max(1, height);
    const camera = new THREE.PerspectiveCamera(40, aspect, 0.1, 50);
    const applyCamera = (w: number, h: number) => {
      const asp = w / Math.max(1, h);
      const portraitPull = asp < 1.25 ? 1.25 / Math.max(0.76, asp) : 1.0;
      if (mode === "home" || mode === "celebrate") {
        camera.position.set(0, 2.05 + (portraitPull - 1) * 0.4, 5.95 * portraitPull);
        camera.lookAt(0, 0.92, 0);
      } else {
        camera.position.set(0.08, 2.35 + (portraitPull - 1) * 0.55, 5.65 * portraitPull);
        camera.lookAt(0.1, 0.78, 0);
      }
      camera.aspect = asp;
      camera.updateProjectionMatrix();
    };
    applyCamera(width, height);

    // Warm storybook lighting
    scene.add(new THREE.AmbientLight(isNight ? 0xb4b8e8 : 0xfff4e0, isNight ? 1.05 : 1.15));
    const keyLight = new THREE.DirectionalLight(0xfff1cc, 1.25);
    keyLight.position.set(3.5, 5.5, 4.5);
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(isNight ? 0x8090ff : 0xffd2a6, 0.6);
    fillLight.position.set(-4, 3, 2);
    scene.add(fillLight);

    // Cozy storybook stage island
    const grass = new THREE.Mesh(
      new THREE.CylinderGeometry(4.4, 4.7, 0.45, 28),
      new THREE.MeshStandardMaterial({ color: isNight ? 0x2c5c4a : 0x62a86f, roughness: 0.85 }),
    );
    grass.position.y = -0.35;
    scene.add(grass);

    const matDisc = new THREE.Mesh(
      new THREE.CylinderGeometry(2.9, 3.0, 0.14, 24),
      new THREE.MeshStandardMaterial({ color: isNight ? 0xc29e69 : 0xe9cf9e, roughness: 0.8 }),
    );
    matDisc.position.y = -0.07;
    scene.add(matDisc);

    // Background scenery for home & celebrate
    if (isNight) {
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(0.42, 16, 16),
        new THREE.MeshBasicMaterial({ color: 0xfff2ad }),
      );
      moon.position.set(2.35, 3.15, -3.5);
      scene.add(moon);

      const treeMat = new THREE.MeshStandardMaterial({ color: 0x27634d, roughness: 0.8 });
      for (const [tx, tz, s] of [[-2.9, -2.1, 1.0], [2.9, -2.2, 0.92]]) {
        const tree = new THREE.Mesh(new THREE.ConeGeometry(0.65 * s, 1.75 * s, 8), treeMat);
        tree.position.set(tx, 0.72, tz);
        scene.add(tree);
      }

      const house = new THREE.Group();
      house.position.set(0, 0.45, -2.55);
      const wall = new THREE.Mesh(
        new THREE.BoxGeometry(1.4, 0.95, 0.9),
        new THREE.MeshStandardMaterial({ color: 0xf7dca8, roughness: 0.7 }),
      );
      const roof = new THREE.Mesh(
        new THREE.ConeGeometry(1.15, 0.75, 4),
        new THREE.MeshStandardMaterial({ color: 0xd96834, roughness: 0.65 }),
      );
      roof.position.y = 0.82;
      roof.rotation.y = Math.PI / 4;
      house.add(wall, roof);
      scene.add(house);
    }

    // Characters
    const rigs: CharacterRig[] = [];
    if (mode === "home" || mode === "celebrate") {
      const lineup: { id: CharacterId; x: number; z: number }[] = [
        { id: "milo", x: -1.68, z: 0.15 },
        { id: "dipa", x: -0.56, z: 0.35 },
        { id: "tara", x: 0.56, z: 0.35 },
        { id: "pip", x: 1.68, z: 0.15 },
      ];
      for (const item of lineup) {
        const rig = buildCharacter(item.id, item.id === host ? wearable : undefined);
        rig.baseX = item.x;
        rig.root.position.set(item.x, rig.baseY, item.z);
        rig.root.scale.setScalar(0.86);
        scene.add(rig.root);
        rigs.push(rig);
      }
    } else {
      const rig = buildCharacter(host, wearable);
      rig.baseX = HOST_X;
      rig.root.position.set(HOST_X, rig.baseY, 0.12);
      rig.root.scale.setScalar(0.9);
      rig.root.rotation.y = 0.28;
      scene.add(rig.root);
      rigs.push(rig);
    }

    // Interactive 3D Props
    let propEntries: PropEntry[] = [];
    let tensOnesGroups: THREE.Group[] = [];
    if (mode === "demo" || mode === "turn") {
      if (isTensOnes) {
        tensOnesGroups = buildTensOnesProps(tensCount ?? 0, onesCount ?? 0);
        for (const g of tensOnesGroups) scene.add(g);
      } else if (propCount > 0) {
        propEntries = buildStageProps(
          propKind,
          propCount,
          groupASize,
          dimmedFromIndex,
          mode === "demo" && demoAnimation === "add",
        );
        for (const entry of propEntries) scene.add(entry.group);
      }
    }

    // Floating celebration / firefly sparkles
    const sparkles: THREE.Mesh[] = [];
    if (isNight) {
      const colors = [0xffe066, 0xff8fab, 0x80ed99, 0x72efdd];
      for (let i = 0; i < 16; i++) {
        const sp = new THREE.Mesh(
          new THREE.OctahedronGeometry(0.08, 0),
          new THREE.MeshBasicMaterial({ color: colors[i % colors.length] }),
        );
        sp.position.set((Math.random() - 0.5) * 5.2, 0.8 + Math.random() * 2.5, (Math.random() - 0.5) * 2.2);
        sp.userData.phase = Math.random() * Math.PI * 2;
        scene.add(sp);
        sparkles.push(sp);
      }
    }

    // Raycaster for direct 3D tapping on characters & props
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    const handlePointerDown = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(scene.children, true);
      for (const hit of hits) {
        const pIdx = hit.object.userData.propIndex as number | undefined;
        if (typeof pIdx === "number" && mode === "turn") {
          playPop();
          onTapPropRef.current?.(pIdx);
          return;
        }
        const cid = hit.object.userData.characterId as CharacterId | undefined;
        if (cid) {
          playBounce();
          onTapCharacterRef.current?.(cid);
          return;
        }
      }
    };
    renderer.domElement.addEventListener("pointerdown", handlePointerDown);

    const onResize = () => {
      if (!container) return;
      const w = container.clientWidth || 360;
      const h = container.clientHeight || 320;
      applyCamera(w, h);
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", onResize);

    let rafId = 0;
    const startSec = performance.now() / 1000;

    const animate = () => {
      rafId = requestAnimationFrame(animate);
      const nowSec = performance.now() / 1000;
      const t = nowSec - startSec;
      const curPose = poseRef.current;

      // Animate characters with expressive nodding, arm gestures, and bounce!
      for (let i = 0; i < rigs.length; i++) {
        const r = rigs[i];
        const phase = i * 1.1;
        if (mode === "celebrate" || curPose === "celebrating") {
          r.root.position.y = r.baseY + Math.abs(Math.sin(t * 5.8 + phase)) * 0.36;
          r.leftArm.rotation.z = 0.8 + Math.sin(t * 10 + phase) * 0.5;
          r.rightArm.rotation.z = -0.8 - Math.sin(t * 10 + phase) * 0.5;
          r.head.rotation.z = Math.sin(t * 6 + phase) * 0.14;
          r.head.rotation.x = 0;
          r.mouth.scale.y = 0.85;
          r.thinkBulb.visible = false;
        } else if (curPose === "thinking") {
          r.root.position.y = r.baseY + Math.sin(t * 2.2 + phase) * 0.03;
          r.head.rotation.z = Math.sin(t * 2.5) * 0.16;
          r.head.rotation.x = -0.05;
          r.leftArm.rotation.z = 0.5;
          r.rightArm.rotation.z = -0.95 + Math.sin(t * 3) * 0.12;
          r.mouth.scale.y = 0.35;
          r.thinkBulb.visible = true;
          r.thinkBulb.position.y = 1.92 + Math.sin(t * 5) * 0.06;
        } else if (curPose === "talking" || curPose === "pointing") {
          // Lively conversational nodding, arm gesturing, and mouth movement
          r.root.position.y = r.baseY + Math.abs(Math.sin(t * 4.2 + phase)) * 0.075;
          r.head.rotation.x = Math.sin(t * 5.5 + phase) * 0.1;
          r.head.rotation.z = Math.sin(t * 2.6 + phase) * 0.07;
          r.mouth.scale.y = 0.38 + Math.abs(Math.sin(t * 11 + phase)) * 0.62;
          r.leftArm.rotation.z = 0.55 + Math.sin(t * 5.5 + phase) * 0.25;
          r.rightArm.rotation.z =
            curPose === "pointing"
              ? -1.25 + Math.sin(t * 6) * 0.22
              : -0.55 - Math.cos(t * 5.5 + phase) * 0.28;
          r.thinkBulb.visible = false;
        } else {
          r.root.position.y = r.baseY + Math.sin(t * 2.2 + phase) * 0.04;
          r.head.rotation.z = Math.sin(t * 1.4 + phase) * 0.04;
          r.head.rotation.x = 0;
          r.leftArm.rotation.z = 0.55 + Math.sin(t * 2 + phase) * 0.06;
          r.rightArm.rotation.z = -0.55 - Math.sin(t * 2 + phase) * 0.06;
          r.mouth.scale.y = 0.42;
          r.thinkBulb.visible = false;
        }
      }

      // Warm golden hint pulse wave on miss
      const hintAge = nowSec - hintStartRef.current;
      const hintActive = hintAge >= 0 && hintAge < 3.2;

      // Animate stage props
      for (const entry of propEntries) {
        const { group: p, index: i, baseX, baseY, startX, isGone } = entry;
        let isLit = false;
        let popScale = 1.0;

        if (mode === "demo") {
          // One-by-one appearance as character counts/demonstrates
          const appearAt = 0.25 + i * 0.38;
          const localAge = t - appearAt;
          if (localAge < 0) {
            popScale = 0.001;
          } else if (localAge < 0.3) {
            const k = localAge / 0.3;
            popScale = Math.min(1.18, k * 1.25);
          } else {
            popScale = 1.0 + Math.sin(t * 3 + i) * 0.03;
            isLit = true;
          }

          // Slide two groups together for addition demo!
          if (demoAnimation === "add") {
            const slideStart = 0.5 + propEntries.length * 0.38;
            const slideProg = Math.max(0, Math.min(1, (t - slideStart) / 0.95));
            const ease = slideProg * slideProg * (3 - 2 * slideProg);
            p.position.x = startX + (baseX - startX) * ease;
          } else if (demoAnimation === "takeaway" && groupASize && i >= groupASize - 2) {
            // Take-away items float gently up & aside after pause
            const fadeStart = 0.8 + propEntries.length * 0.32;
            const fadeProg = Math.max(0, Math.min(1, (t - fadeStart) / 0.9));
            p.position.y = baseY + fadeProg * 0.55;
            p.position.x = baseX + fadeProg * 0.55;
            isLit = fadeProg < 0.4;
          } else {
            p.position.y = baseY + (isLit ? Math.sin(t * 3.5 + i) * 0.05 : 0);
          }
        } else {
          // Interactive turn mode
          isLit = litSetRef.current.has(i);
          const hintWaveIdx = Math.floor(hintAge / 0.35);
          const inHintWave =
            hintActive && !isGone && i < Math.max(1, hintTargetRef.current) && i <= hintWaveIdx;

          if (inHintWave) {
            isLit = true;
            popScale = 1.16 + Math.sin(t * 9 + i) * 0.06;
          } else if (isLit) {
            popScale = 1.12;
          } else if (isGone) {
            popScale = 0.72;
          } else {
            // Subtle inviting pulse on unlit props
            popScale = 0.96 + Math.sin(t * 3 + i * 0.7) * 0.03;
          }

          if (!isGone) {
            p.position.y = baseY + (isLit ? 0.1 + Math.sin(t * 4.5 + i) * 0.04 : 0);
          }
        }

        p.scale.setScalar(popScale);

        // Update diya flame & glow ring smoothly
        const flame = p.getObjectByName("flame");
        if (flame) {
          if (isLit && !isGone) {
            flame.scale.set(
              1 + Math.sin(t * 15 + i) * 0.08,
              1 + Math.sin(t * 19 + i * 1.3) * 0.14,
              1 + Math.cos(t * 14 + i) * 0.08,
            );
          } else {
            flame.scale.setScalar(0.001);
          }
        }
        const ring = p.getObjectByName("glowRing") as THREE.Mesh | undefined;
        if (ring && ring.material instanceof THREE.MeshBasicMaterial) {
          ring.material.opacity = isLit && !isGone ? 0.55 + Math.sin(t * 5 + i) * 0.15 : 0.0;
        }
      }

      // Gentle float on tens/ones builder props
      for (let i = 0; i < tensOnesGroups.length; i++) {
        const g = tensOnesGroups[i];
        const flame = g.getObjectByName("flame");
        if (flame) {
          flame.scale.set(1, 1 + Math.sin(t * 18 + i) * 0.12, 1);
        }
      }

      for (const sp of sparkles) {
        sp.rotation.y = t * 2;
        sp.position.y += Math.sin(t * 2.5 + sp.userData.phase) * 0.003;
      }

      renderer.render(scene, camera);
    };
    animate();

    return () => {
      cancelAnimationFrame(rafId);
      window.removeEventListener("resize", onResize);
      renderer.domElement.removeEventListener("pointerdown", handlePointerDown);
      renderer.dispose();
    };
  }, [mode, host, propKind, propCount, groupASize, dimmedFromIndex, demoAnimation, isTensOnes, tensCount, onesCount, demoReplayKey, wearable]);

  // Accessible 2D WebGL fallback matching exact story props
  if (fallback) {
    const info = CHARACTERS[host];
    const emoji = propEmoji(propKind);
    const litSet = new Set(litIndices ?? []);
    return (
      <div
        className={cn(
          "relative flex h-full w-full flex-col items-center justify-end overflow-hidden rounded-3xl border-2 border-amber-300/60 bg-gradient-to-b from-amber-50 via-orange-50 to-emerald-100 p-4",
          className,
        )}
      >
        <div className="flex w-full items-end justify-around gap-3 pb-2">
          <button
            type="button"
            onClick={() => onTapCharacter?.(host)}
            className="flex flex-col items-center gap-1 rounded-2xl bg-white/85 px-4 py-3 shadow-sm active:scale-95"
          >
            <span className="text-5xl">{info.emoji}</span>
            <span className="text-xs font-extrabold text-ink">{info.name}</span>
          </button>
          <div className="flex max-w-[65%] flex-wrap justify-center gap-2">
            {Array.from({ length: Math.min(12, propCount) }).map((_, i) => {
              const isLit = litSet.has(i);
              return (
                <button
                  key={i}
                  type="button"
                  onClick={() => onTapProp?.(i)}
                  className={cn(
                    "flex h-11 w-11 items-center justify-center rounded-full border-2 text-2xl transition active:scale-90",
                    isLit ? "border-amber-400 bg-amber-100 shadow-md" : "border-amber-200 bg-white/80 opacity-80",
                  )}
                >
                  {emoji}
                </button>
              );
            })}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="three-stage"
      data-stage-mode={mode}
      data-prop-kind={propKind}
      className={cn("relative h-full w-full touch-manipulation select-none overflow-hidden", className)}
    />
  );
}
