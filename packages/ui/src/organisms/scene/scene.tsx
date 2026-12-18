/* eslint react/no-unknown-property: "off" */
import { Suspense, useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, HTMLAttributes, ReactNode } from "react";
import { Canvas, useFrame, useLoader, useThree } from "@react-three/fiber";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";
import { AnimationMixer, LoopOnce, LoopRepeat } from "three";
import type { BufferGeometry, Material, Mesh, Object3D, Texture } from "three";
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
  rotationAtTime?: (seconds: number) => [number, number, number];
  /** Selected animation clip. When omitted, the first clip is played. */
  animation?: string;
  /** Initial animation clip for uncontrolled use. */
  defaultAnimation?: string;
  /** Выбрать первый клип с таким префиксом до начала воспроизведения. */
  defaultAnimationPrefix?: string;
  onAnimationChange?: (animation: string) => void;
  animationLabel?: string;
  /** Скрыть встроенный селектор клипов (своя альтернатива снаружи). */
  hideAnimationSelect?: boolean;
  loop?: boolean;
  onClipFinished?: () => void;
  onModelClick?: () => void;
  paused?: boolean;
  exposure?: number;
  onModelReady?: (animations: string[]) => void;
  /** Shown when the browser cannot create a WebGL context. */
  fallback?: ReactNode;
}

function LoadedModel({
  src,
  scale,
  position,
  rotation,
  rotationAtTime,
  animation,
  paused,
  loop,
  onClipFinished,
  onModelClick,
  onAnimationsAvailable,
}: {
  src: string;
  scale: number | [number, number, number];
  position: [number, number, number];
  rotation: [number, number, number];
  rotationAtTime?: SceneProps["rotationAtTime"];
  animation: string;
  paused: boolean;
  loop: boolean;
  onClipFinished?: () => void;
  onModelClick?: () => void;
  onAnimationsAvailable: (animations: string[]) => void;
}) {
  const invalidate = useThree((state) => state.invalidate);
  const gl = useThree((state) => state.gl);
  const gltf = useLoader(GLTFLoader, src);
  // Кэш загрузчика держит исходный GLTF в памяти между монтированиями —
  // при размонтировании сцены освобождаем его, чтобы не копить модели.
  // Исходную сцену и текстуры использует каждый следующий клип-маунт,
  // поэтому dispose вешаем на собственный рендерерный Canvas, а не здесь.
  useEffect(
    () => () => {
      useLoader.clear(GLTFLoader, src);
    },
    [src],
  );
  // Клон сцены и mixer создаются один раз: AnimationMixer мутирует сцену
  // каждый кадр, а useMemo-deps пересоздали бы их на каждом переключении
  // клипа — это давало лавину GPU-объектов при свитче анимации.
  const modelRef = useRef<Object3D | null>(null);
  if (!modelRef.current) modelRef.current = clone(gltf.scene);
  const model = modelRef.current;
  const [mixer] = useState(() => new AnimationMixer(model));

  useEffect(() => {
    onAnimationsAvailable(gltf.animations.map((clip) => clip.name));
  }, [gltf.animations, onAnimationsAvailable]);

  // Освобождение GPU-памяти при размонтировании сцены (смена спутника,
  // конец фокус-сессии): иначе каждый Canvas оставляет текстуры и буферы,
  // и память растёт с каждым открытым 3D-блоком.
  useEffect(
    () => () => {
      mixer.stopAllAction();
      const geometries = new Set<BufferGeometry>();
      const materials = new Set<Material>();
      const textures = new Set<Texture>();
      model.traverse((node) => {
        const mesh = node as Mesh;
        if (!mesh.isMesh) return;
        if (mesh.geometry) geometries.add(mesh.geometry);
        const list = Array.isArray(mesh.material)
          ? mesh.material
          : [mesh.material];
        for (const material of list) {
          if (!material) continue;
          materials.add(material);
          for (const value of Object.values(material)) {
            if (value && typeof value === "object" && "isTexture" in value) {
              textures.add(value as Texture);
            }
          }
        }
      });
      for (const texture of textures) texture.dispose();
      for (const material of materials) material.dispose();
      for (const geometry of geometries) geometry.dispose();
      // Отрисованные текстуры живут в GPU-кэше рендерера отдельно
      // от disposal material-текстур — чистим его на случай клона.
      gl.renderLists.dispose();
    },
    [model, mixer, gl],
  );

  useEffect(() => {
    const clip = gltf.animations.find((item) => item.name === animation);
    if (!clip) return;

    const action = mixer.clipAction(clip, model);
    const finished = () => onClipFinished?.();
    mixer.addEventListener("finished", finished);
    // Удерживаем последнюю позу, пока React переключает клип после finished.
    action.clampWhenFinished = !loop && Boolean(onClipFinished);
    action.setLoop(loop ? LoopRepeat : LoopOnce, loop ? Infinity : 1);
    mixer.time = 0;
    action.reset().play();
    mixer.update(0);
    invalidate();

    return () => {
      mixer.removeEventListener("finished", finished);
      action.stop();
    };
  }, [
    animation,
    gltf.animations,
    mixer,
    model,
    invalidate,
    loop,
    onClipFinished,
  ]);

  useFrame((_, delta) => {
    if (!paused) mixer.update(Math.min(delta, 0.1));
    model.rotation.set(...(rotationAtTime?.(mixer.time) ?? rotation));
  });

  return (
    <primitive
      object={model}
      onClick={onModelClick}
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
  rotationAtTime,
  animation,
  defaultAnimation,
  defaultAnimationPrefix,
  onAnimationChange,
  loop = true,
  onClipFinished,
  onModelClick,
  paused = false,
  exposure = 1,
  onModelReady,
  animationLabel = "Model animation",
  hideAnimationSelect = false,
  fallback,
  className,
  style,
  ...rest
}: SceneProps) {
  const [availableAnimations, setAvailableAnimations] = useState<string[]>([]);
  const [internalAnimation, setInternalAnimation] = useState(defaultAnimation);
  const handleAnimations = useCallback(
    (names: string[]) => {
      setAvailableAnimations(names);
      onModelReady?.(names);
    },
    [onModelReady],
  );
  const preferredAnimation = defaultAnimationPrefix
    ? availableAnimations.find((name) =>
        name.startsWith(defaultAnimationPrefix),
      )
    : undefined;
  const selectedAnimation =
    animation ??
    internalAnimation ??
    preferredAnimation ??
    availableAnimations[0] ??
    "";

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
        frameloop={paused ? "demand" : "always"}
        dpr={[1, 2]}
        gl={{ alpha: true, antialias: true, toneMappingExposure: exposure }}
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
              rotationAtTime={rotationAtTime}
              paused={paused}
              loop={loop}
              onClipFinished={onClipFinished}
              onModelClick={onModelClick}
              animation={selectedAnimation}
              onAnimationsAvailable={handleAnimations}
            />
          ) : null}
          {children}
        </Suspense>
      </Canvas>
      {src &&
      !hideAnimationSelect &&
      (animation === undefined || onAnimationChange) &&
      availableAnimations.length > 1 ? (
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
