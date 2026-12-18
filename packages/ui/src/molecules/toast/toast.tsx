import { memo, useCallback, useEffect, useRef, useState } from "react";
import type { AnimationEvent, PointerEvent, ReactNode } from "react";
import { Icon } from "../../atoms/icon";
import { classNames } from "../../libs/class-names";
import css from "./toast.module.css";

export type ToastType = "info" | "success" | "warning" | "error";

export interface ToastProps {
  type?: ToastType;
  title?: ReactNode;
  message?: ReactNode;
  closable?: boolean;
  onClose?: () => void;
  className?: string;
  /** Milliseconds before dismissal; 0 keeps the toast visible. */
  duration?: number;
}

const ICON_BY_TYPE: Record<ToastType, string> = {
  info: "info",
  success: "sparkles",
  warning: "triangle-exclamation-point",
  error: "circle-x",
};

function BaseToast({
  type = "info",
  title,
  message,
  closable = false,
  onClose,
  className,
  duration = 4000,
}: ToastProps) {
  const [closing, setClosing] = useState(false);
  const [visible, setVisible] = useState(true);
  const drag = useRef<{
    id: number;
    x: number;
    y: number;
    horizontal: boolean;
  } | null>(null);
  const expired = useRef(false);
  const notified = useRef(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  const finishClose = useCallback(() => {
    if (notified.current) return;
    notified.current = true;
    setVisible(false);
    onCloseRef.current?.();
  }, []);

  useEffect(() => {
    expired.current = false;
    if (duration <= 0) return;
    const timer = setTimeout(() => {
      if (drag.current) expired.current = true;
      else setClosing(true);
    }, duration);
    return () => clearTimeout(timer);
  }, [duration]);

  useEffect(() => {
    if (!closing) return;
    // Complete dismissal even when the browser does not dispatch animationend.
    const timer = setTimeout(finishClose, 220);
    return () => clearTimeout(timer);
  }, [closing, finishClose]);

  const handleAnimationEnd = (event: AnimationEvent<HTMLDivElement>) => {
    if (closing && event.target === event.currentTarget) finishClose();
  };

  function startDrag(event: PointerEvent<HTMLDivElement>) {
    if (
      closing ||
      drag.current ||
      !event.isPrimary ||
      event.button !== 0 ||
      (event.target instanceof Element &&
        event.target.closest("button,a,input,textarea,select"))
    )
      return;
    event.currentTarget.setPointerCapture(event.pointerId);
    drag.current = {
      id: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      horizontal: false,
    };
  }

  function moveDrag(event: PointerEvent<HTMLDivElement>) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    const dx = event.clientX - start.x;
    if (!start.horizontal) {
      const dy = event.clientY - start.y;
      if (Math.max(Math.abs(dx), Math.abs(dy)) < 6) return;
      if (Math.abs(dy) >= Math.abs(dx)) return endDrag(event, true);
      start.horizontal = true;
      event.currentTarget.dataset.dragging = "true";
    }
    event.currentTarget.style.translate = dx + "px";
  }

  function endDrag(event: PointerEvent<HTMLDivElement>, cancelled = false) {
    const start = drag.current;
    if (!start || start.id !== event.pointerId) return;
    drag.current = null;
    const el = event.currentTarget;
    delete el.dataset.dragging;
    const dx = event.clientX - start.x;
    const threshold = Math.min(88, Math.max(36, el.offsetWidth * 0.3));
    const dismiss = !cancelled && start.horizontal && Math.abs(dx) >= threshold;
    el.style.translate = dismiss ? (dx < 0 ? "-100vw" : "100vw") : "";
    if (dismiss || expired.current) setClosing(true);
  }

  if (!visible) return null;

  return (
    <div
      className={classNames(css.toast, { [css.closing]: closing }, [
        css[type],
        className,
      ])}
      role={type === "error" ? "alert" : "status"}
      aria-atomic="true"
      onAnimationEnd={handleAnimationEnd}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={(event) => endDrag(event)}
      onPointerCancel={(event) => endDrag(event, true)}
      onLostPointerCapture={(event) => endDrag(event, true)}
    >
      <span className={css.icon}>
        <Icon name={ICON_BY_TYPE[type]} size={14} />
      </span>
      <div className={css.body}>
        {title && <div className={css.title}>{title}</div>}
        {message && <div className={css.message}>{message}</div>}
      </div>
      {closable && (
        <button
          type="button"
          className={css.close}
          onClick={() => setClosing(true)}
          aria-label="Закрыть уведомление"
        >
          <Icon name="x" size={14} />
        </button>
      )}
    </div>
  );
}

export const Toast = memo(BaseToast);
