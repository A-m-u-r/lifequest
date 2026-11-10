/* eslint react/no-unknown-property: "off" */
import { Suspense, useEffect, useMemo, useState } from "react";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { Canvas, useFrame, useLoader } from "@react-three/fiber";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { AnimationMixer } from "three";
import { classNames } from "../../libs/class-names";
import css from "./scene.module.css";

export type SceneVariant =
  | "default"
  | "subtle"
  | "muted"
  | "primary"
  | "success"
  | "warning"
  | "error"
  | "info";

export interface SceneProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "children"
> {
  /** URL or imported asset path to a .glb/.gltf file. */
  src?: string;
  /** Additional React Three Fiber nodes rendered alongside the model. */
  children?: ReactNode;
  variant?: SceneVariant;
  height?: CSSProperties["height"];
  cameraPosition?: [number, number, number];
  cameraFov?: number;
  modelScale?: number | [number, number, number];
  modelPosition?: [number, number, number];
  modelRotation?: [number, number, number];
  /** Selected animation clip. When omitted, the first clip is played. */
  animation?: string;
  /** Initial animation clip for uncontrolled use. */
  defaultAnimation?: string;
  onAnimationChange?: (animation: string) => void;
  animationLabel?: string;
  /** Shown when the browser cannot create a WebGL context. */
  fallback?: ReactNode;
}

function LoadedModel({
  src,
  scale,
  position,
  rotation,
  animation,
  onAnimationsAvailable,
}: {
  src: string;
  scale: number | [number, number, number];
  position: [number, number, number];
  rotation: [number, number, number];
  animation: string;
  onAnimationsAvailable: (animations: string[]) => void;
}) {
  const gltf = useLoader(GLTFLoader, src);
  const model = useMemo(() => clone(gltf.scene), [gltf.scene]);
  const mixer = useMemo(() => new AnimationMixer(model), [model]);

  useEffect(() => {
    onAnimationsAvailable(gltf.animations.map((clip) => clip.name));
  }, [gltf.animations, onAnimationsAvailable]);

  useEffect(() => {
    const clip = gltf.animations.find((item) => item.name === animation);
    if (!clip) return;

    const action = mixer.clipAction(clip, model);
    action.reset().fadeIn(0.2).play();

    return () => {
      action.fadeOut(0.2);
    };
  }, [animation, gltf.animations, mixer, model]);

  useFrame((_, delta) => mixer.update(delta));

  return (
    <primitive
      object={model}
      scale={scale}
      position={position}
      rotation={rotation}
    />
  );
}

export function Scene({
  src,
  children,
  variant = "default",
  height = 320,
  cameraPosition = [0, 0, 5],
  cameraFov = 45,
  modelScale = 1,
  modelPosition = [0, 0, 0],
  modelRotation = [0, 0, 0],
  animation,
  defaultAnimation,
  onAnimationChange,
  animationLabel = "Model animation",
  fallback,
  className,
  style,
  ...rest
}: SceneProps) {
  const [availableAnimations, setAvailableAnimations] = useState<string[]>([]);
  const [internalAnimation, setInternalAnimation] = useState(defaultAnimation);
  const selectedAnimation =
    animation ?? internalAnimation ?? availableAnimations[0] ?? "";

  return (
    <div
      className={classNames(css.scene, { [css[variant]]: true }, [className])}
      style={{ ...style, height }}
      {...rest}
    >
      <Canvas
        className={css.canvas}
        camera={{ position: cameraPosition, fov: cameraFov }}
        fallback={fallback}
        dpr={[1, 2]}
        gl={{ alpha: true, antialias: true }}
      >
        <ambientLight intensity={1.5} />
        <directionalLight position={[4, 5, 6]} intensity={2} />
        <Suspense fallback={null}>
          {src ? (
            <LoadedModel
              src={src}
              scale={modelScale}
              position={modelPosition}
              rotation={modelRotation}
              animation={selectedAnimation}
              onAnimationsAvailable={setAvailableAnimations}
            />
          ) : null}
          {children}
        </Suspense>
      </Canvas>
      {src && availableAnimations.length > 1 ? (
        <select
          aria-label={animationLabel}
          className={css.animationSelect}
          value={selectedAnimation}
          onChange={(event) => {
            const nextAnimation = event.currentTarget.value;
            if (animation === undefined) setInternalAnimation(nextAnimation);
            onAnimationChange?.(nextAnimation);
          }}
        >
          {availableAnimations.map((name) => (
            <option key={name} value={name}>
              {name}
            </option>
          ))}
        </select>
      ) : null}
    </div>
  );
}
