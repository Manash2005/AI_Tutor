"use client";

// "Mira", a small stylised 3D teacher built from three.js primitives (no external model files).
// Pure presentation: her mood is derived from app state and never affects the tutoring flow.
import { Canvas, useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export type Mood = "wave" | "idle" | "listening" | "thinking" | "hint" | "curious" | "redirect" | "celebrate" | "explain" | "encourage";

type Arm = { x: number; z: number };
type Pose = { lean: number; tilt: number; look: number; l: Arm; r: Arm; brow: number; smile: boolean };

const POSES: Record<Mood, Pose> = {
  idle: { lean: 0, tilt: 0, look: 0, l: { x: -0.1, z: -0.12 }, r: { x: -0.15, z: 0.12 }, brow: 0, smile: true },
  wave: { lean: 0, tilt: 0.08, look: 0, l: { x: -0.1, z: -0.12 }, r: { x: -0.2, z: 2.5 }, brow: 0.02, smile: true },
  listening: { lean: 0.12, tilt: 0.16, look: 0.05, l: { x: -0.8, z: 0.35 }, r: { x: -0.8, z: -0.35 }, brow: 0.015, smile: true },
  thinking: { lean: 0, tilt: 0.2, look: -0.18, l: { x: -2.1, z: 0.45 }, r: { x: -0.55, z: -0.3 }, brow: 0.02, smile: false },
  hint: { lean: 0.05, tilt: -0.06, look: 0.04, l: { x: -0.2, z: -0.15 }, r: { x: -1.3, z: 0.65 }, brow: 0.015, smile: true },
  curious: { lean: 0.06, tilt: -0.3, look: 0, l: { x: -0.2, z: -0.15 }, r: { x: -1.7, z: 0.2 }, brow: 0.03, smile: false },
  redirect: { lean: 0, tilt: 0, look: 0, l: { x: -0.6, z: -0.55 }, r: { x: -0.6, z: 0.55 }, brow: -0.01, smile: false },
  celebrate: { lean: -0.05, tilt: 0, look: -0.1, l: { x: -0.3, z: -2.6 }, r: { x: -0.3, z: 2.6 }, brow: 0.03, smile: true },
  explain: { lean: 0.04, tilt: -0.08, look: 0, l: { x: -0.9, z: -0.1 }, r: { x: -0.35, z: 1.5 }, brow: 0.01, smile: true },
  encourage: { lean: 0.06, tilt: 0.1, look: 0, l: { x: -0.2, z: -0.15 }, r: { x: -1.55, z: 0.3 }, brow: 0.02, smile: true },
};

const C = {
  skin: "#b9785a",
  hair: "#231b17",
  cardigan: "#11403b",
  shirt: "#e4f3e7",
  frame: "#112121",
  pointer: "#f6af65",
  lectern: "#0b2e2a",
  trim: "#6ed190",
  book: "#f6af65",
};

const toon = (color: string) => new THREE.MeshToonMaterial({ color });
const damp = (a: number, b: number, k: number, dt: number) => THREE.MathUtils.damp(a, b, k, dt);

function Mira({ mood, still }: { mood: Mood; still: boolean }) {
  const m = useMemo(
    () => ({
      skin: toon(C.skin), hair: toon(C.hair), cardigan: toon(C.cardigan), shirt: toon(C.shirt),
      frame: toon(C.frame), pointer: toon(C.pointer), lectern: toon(C.lectern), trim: toon(C.trim),
      book: toon(C.book), eye: new THREE.MeshBasicMaterial({ color: "#0c1919" }), cheek: toon("#d98f7a"),
    }),
    [],
  );
  const root = useRef<THREE.Group>(null);
  const body = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const lArm = useRef<THREE.Group>(null);
  const rArm = useRef<THREE.Group>(null);
  const eyes = useRef<THREE.Group>(null);
  const browL = useRef<THREE.Mesh>(null);
  const browR = useRef<THREE.Mesh>(null);
  const smile = useRef<THREE.Mesh>(null);
  const flat = useRef<THREE.Mesh>(null);
  const bubbles = useRef<THREE.Group>(null);
  const sparkles = useRef<THREE.Group>(null);
  const since = useRef({ mood, t: 0 });
  const blink = useRef(2.5);

  useFrame((state, dt) => {
    dt = Math.min(dt, 0.05);
    const t = state.clock.elapsedTime;
    if (since.current.mood !== mood) since.current = { mood, t };
    const age = t - since.current.t;
    const p = POSES[mood];
    const k = still ? 100 : 7;

    // Pose targets plus mood-specific motion that fades after a few seconds.
    const fade = (d: number) => Math.max(0, 1 - age / d);
    const wave = mood === "wave" ? Math.sin(t * 9) * 0.35 * fade(3.5) : 0;
    const shake = mood === "redirect" ? Math.sin(t * 14) * 0.22 * fade(1.4) : 0;
    const nod = mood === "hint" || mood === "explain" || mood === "encourage" ? Math.sin(t * 5) * 0.06 * fade(2) : 0;
    const jump = mood === "celebrate" ? Math.abs(Math.sin(t * 7)) * 0.12 * fade(3) : 0;
    const breathe = still ? 0 : Math.sin(t * 1.8) * 0.008;

    if (root.current) root.current.position.y = damp(root.current.position.y, jump, 12, dt);
    if (body.current) {
      body.current.rotation.x = damp(body.current.rotation.x, p.lean, k, dt);
      body.current.scale.y = 1 + breathe;
    }
    if (head.current) {
      head.current.rotation.z = damp(head.current.rotation.z, p.tilt, k, dt);
      head.current.rotation.x = damp(head.current.rotation.x, p.look + nod, k, dt);
      head.current.rotation.y = damp(head.current.rotation.y, shake, 18, dt);
    }
    if (lArm.current) {
      lArm.current.rotation.x = damp(lArm.current.rotation.x, p.l.x, k, dt);
      lArm.current.rotation.z = damp(lArm.current.rotation.z, p.l.z, k, dt);
    }
    if (rArm.current) {
      rArm.current.rotation.x = damp(rArm.current.rotation.x, p.r.x, k, dt);
      rArm.current.rotation.z = damp(rArm.current.rotation.z, p.r.z + wave, k, dt);
    }
    for (const [b, side] of [[browL, 1], [browR, -1]] as const) {
      if (!b.current) continue;
      b.current.position.y = damp(b.current.position.y, 0.115 + p.brow, k, dt);
      b.current.rotation.z = damp(b.current.rotation.z, mood === "curious" ? side * 0.25 : mood === "redirect" ? -side * 0.15 : 0, k, dt);
    }
    if (smile.current) smile.current.visible = p.smile;
    if (flat.current) flat.current.visible = !p.smile;

    // Blink every few seconds.
    blink.current -= dt;
    if (eyes.current) eyes.current.scale.y = blink.current < 0.12 && !still ? 0.1 : 1;
    if (blink.current < 0) blink.current = 2.5 + Math.random() * 2.5;

    if (bubbles.current) {
      bubbles.current.visible = mood === "thinking";
      bubbles.current.children.forEach((c, i) => (c.position.y = 0.05 * i + Math.sin(t * 3 + i) * (still ? 0 : 0.02)));
    }
    if (sparkles.current) {
      const show = mood === "celebrate" && age < 3.2;
      sparkles.current.visible = show;
      sparkles.current.rotation.y = t * 1.5;
      const s = show ? 0.6 + age * 0.4 : 0;
      sparkles.current.scale.setScalar(s);
    }
  });

  return (
    <group ref={root}>
      {/* Lectern */}
      <mesh position={[0, 0.33, 0.3]} material={m.lectern}>
        <boxGeometry args={[0.95, 0.62, 0.32]} />
      </mesh>
      <mesh position={[0, 0.66, 0.3]} material={m.trim}>
        <boxGeometry args={[1.0, 0.04, 0.36]} />
      </mesh>
      <mesh position={[-0.22, 0.7, 0.32]} rotation={[0, 0.3, 0]} material={m.book}>
        <boxGeometry args={[0.24, 0.05, 0.18]} />
      </mesh>

      <group ref={body} position={[0, 0.55, 0]}>
        {/* Torso: cardigan over a mint shirt */}
        <mesh position={[0, 0.32, 0]} material={m.cardigan}>
          <capsuleGeometry args={[0.3, 0.38, 6, 16]} />
        </mesh>
        <mesh position={[0, 0.52, 0.2]} rotation={[0.35, 0, 0]} material={m.shirt}>
          <coneGeometry args={[0.12, 0.2, 3]} />
        </mesh>
        <mesh position={[0, 0.66, 0]} material={m.skin}>
          <cylinderGeometry args={[0.07, 0.08, 0.12, 12]} />
        </mesh>

        {/* Head */}
        <group ref={head} position={[0, 0.88, 0]}>
          <mesh material={m.skin}>
            <sphereGeometry args={[0.25, 32, 32]} />
          </mesh>
          <mesh position={[0, 0.04, -0.02]} rotation={[-0.35, 0, 0]} material={m.hair}>
            <sphereGeometry args={[0.265, 32, 32, 0, Math.PI * 2, 0, Math.PI * 0.55]} />
          </mesh>
          <mesh position={[0, 0.16, -0.22]} material={m.hair}>
            <sphereGeometry args={[0.1, 20, 20]} />
          </mesh>
          <group ref={eyes}>
            <mesh position={[-0.085, 0.03, 0.225]} material={m.eye}>
              <sphereGeometry args={[0.026, 12, 12]} />
            </mesh>
            <mesh position={[0.085, 0.03, 0.225]} material={m.eye}>
              <sphereGeometry args={[0.026, 12, 12]} />
            </mesh>
          </group>
          <mesh ref={browL} position={[-0.085, 0.115, 0.232]} material={m.hair}>
            <boxGeometry args={[0.075, 0.016, 0.01]} />
          </mesh>
          <mesh ref={browR} position={[0.085, 0.115, 0.232]} material={m.hair}>
            <boxGeometry args={[0.075, 0.016, 0.01]} />
          </mesh>
          {/* Glasses */}
          {[-0.085, 0.085].map((x) => (
            <mesh key={x} position={[x, 0.03, 0.245]} material={m.frame}>
              <torusGeometry args={[0.052, 0.008, 8, 24]} />
            </mesh>
          ))}
          <mesh position={[0, 0.035, 0.25]} rotation={[0, 0, Math.PI / 2]} material={m.frame}>
            <cylinderGeometry args={[0.006, 0.006, 0.07, 6]} />
          </mesh>
          {[-0.14, 0.14].map((x) => (
            <mesh key={x} position={[x, -0.04, 0.2]} material={m.cheek}>
              <sphereGeometry args={[0.03, 10, 10]} />
            </mesh>
          ))}
          {/* Mouth: smile or flat */}
          <mesh ref={smile} position={[0, -0.075, 0.23]} rotation={[0.2, 0, Math.PI]} material={m.eye}>
            <torusGeometry args={[0.045, 0.01, 8, 16, Math.PI]} />
          </mesh>
          <mesh ref={flat} position={[0, -0.09, 0.235]} rotation={[0, 0, Math.PI / 2]} material={m.eye} visible={false}>
            <capsuleGeometry args={[0.009, 0.05, 4, 8]} />
          </mesh>
          {/* Thought bubbles */}
          <group ref={bubbles} position={[0.26, 0.26, 0.05]} visible={false}>
            {[0.022, 0.032, 0.045].map((r, i) => (
              <mesh key={i} position={[i * 0.06, i * 0.05, 0]} material={m.shirt}>
                <sphereGeometry args={[r, 12, 12]} />
              </mesh>
            ))}
          </group>
        </group>

        {/* Arms pivot at the shoulders */}
        <group ref={lArm} position={[-0.34, 0.5, 0]}>
          <mesh position={[0, -0.2, 0]} material={m.cardigan}>
            <capsuleGeometry args={[0.075, 0.28, 4, 12]} />
          </mesh>
          <mesh position={[0, -0.42, 0]} material={m.skin}>
            <sphereGeometry args={[0.07, 14, 14]} />
          </mesh>
        </group>
        <group ref={rArm} position={[0.34, 0.5, 0]}>
          <mesh position={[0, -0.2, 0]} material={m.cardigan}>
            <capsuleGeometry args={[0.075, 0.28, 4, 12]} />
          </mesh>
          <mesh position={[0, -0.42, 0]} material={m.skin}>
            <sphereGeometry args={[0.07, 14, 14]} />
          </mesh>
          {/* Pointer stick held in the right hand */}
          <mesh position={[0, -0.62, 0.02]} material={m.frame}>
            <cylinderGeometry args={[0.012, 0.012, 0.4, 8]} />
          </mesh>
          <mesh position={[0, -0.83, 0.02]} material={m.pointer}>
            <sphereGeometry args={[0.025, 10, 10]} />
          </mesh>
        </group>
      </group>

      {/* Celebration sparkles */}
      <group ref={sparkles} position={[0, 1.55, 0]} visible={false}>
        {Array.from({ length: 8 }, (_, i) => {
          const a = (i / 8) * Math.PI * 2;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.55, Math.sin(i * 1.7) * 0.12, Math.sin(a) * 0.25]} material={i % 2 ? m.trim : m.pointer}>
              <octahedronGeometry args={[0.04]} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
}

export default function TeacherScene({ mood, still }: { mood: Mood; still: boolean }) {
  return (
    <Canvas
      dpr={[1, 1.75]}
      camera={{ position: [0, 1.2, 3.4], fov: 32 }}
      onCreated={({ camera }) => camera.lookAt(0, 1.0, 0)}
      gl={{ antialias: true, alpha: true, powerPreference: "low-power" }}
      frameloop={still ? "demand" : "always"}
    >
      <ambientLight intensity={1.4} />
      <directionalLight position={[2, 3, 4]} intensity={1.8} />
      <directionalLight position={[-3, 1, -2]} intensity={0.5} color="#aff2c6" />
      <Mira mood={mood} still={still} />
    </Canvas>
  );
}
