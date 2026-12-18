import { AnimationMixer, LoopOnce, LoopRepeat } from "three";
import type { AnimationAction, AnimationClip, Object3D } from "three";

/** Один микшер на модель. Переходы идут по времени сцены и замирают вместе с ней. */
export class ClipPlayer {
  private readonly mixer: AnimationMixer;
  private current?: AnimationAction;
  private readonly outgoing = new Map<AnimationAction, number>();
  private duration = 0;
  private elapsed = 0;
  private nextAt = Infinity;

  constructor(model: Object3D) {
    this.mixer = new AnimationMixer(model);
  }

  play(
    clip: AnimationClip,
    loop: boolean,
    blendSeconds: number,
    poseOnly = false,
  ) {
    const next = this.mixer.clipAction(clip);
    this.duration = Math.min(Math.max(0, blendSeconds), clip.duration / 2);
    this.elapsed = 0;
    this.nextAt = loop || poseOnly ? Infinity : clip.duration - this.duration;

    // Касание может прервать уже начавшийся переход. Берём текущие веса
    // всех видимых клипов, чтобы не возвращаться к одной из исходных поз.
    if (this.current) this.outgoing.set(this.current, this.current.weight);
    const resuming = this.outgoing.has(next) && this.duration > 0;
    this.outgoing.delete(next);
    for (const action of this.outgoing.keys()) {
      if (!this.duration || !action.weight) {
        action.stop();
        this.outgoing.delete(action);
      } else {
        this.outgoing.set(action, action.weight);
      }
    }

    if (!resuming) next.reset();
    // Фиксируем только входящую позу. Микшер заканчивает плавный переход.
    next.paused = poseOnly;
    next.clampWhenFinished = !loop;
    next.setLoop(loop ? LoopRepeat : LoopOnce, loop ? Infinity : 1);
    if (!this.outgoing.size) next.weight = 1;
    else if (!resuming) next.weight = 0;
    this.current = next.play();
    this.mixer.update(0);
  }

  /** Возвращает true один раз, когда пора запускать следующий клип. */
  advance(delta: number) {
    const current = this.current;
    if (!current) return false;
    if (this.outgoing.size) {
      this.elapsed += delta;
      const t = Math.min(this.elapsed / this.duration, 1);
      const fade = 1 - t * t * (3 - 2 * t);
      let remaining = 0;
      for (const [action, weight] of this.outgoing) {
        action.weight = weight * fade;
        remaining += action.weight;
        if (t === 1) action.stop();
      }
      current.weight = 1 - remaining;
      if (t === 1) this.outgoing.clear();
    }
    this.mixer.update(delta);
    if (current.time < this.nextAt) return false;
    this.nextAt = Infinity;
    return true;
  }

  get blending() {
    return this.outgoing.size > 0;
  }

  get time() {
    return this.mixer.time;
  }

  stop() {
    this.mixer.stopAllAction();
    this.current = undefined;
    this.outgoing.clear();
  }
}
