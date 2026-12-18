import { memo, useEffect, useId, useRef } from "react";
import type { HTMLAttributes, ReactNode } from "react";
import { Icon } from "../../atoms/icon";
import { Text } from "../../atoms/text";
import { classNames } from "../../libs/class-names";
import { useOverlay } from "../../hooks/use-overlay";
import { withPortal } from "../../hocs/with-portal";
import css from "./modal.module.css";

export type ModalSize = "sm" | "default" | "wide";
export interface ModalProps extends Omit<
  HTMLAttributes<HTMLDivElement>,
  "title"
> {
  title?: ReactNode;
  sub?: ReactNode;
  onClose: () => void;
  isOpen: boolean;
  size?: ModalSize;
}

let scrollLocks = 0;
let previousOverflow = "";
const focusableSelector =
  'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), [tabindex]:not([tabindex="-1"])';

// До конца анимации оставляем последнее открытое содержимое вместе с DOM
// полей, введёнными значениями и позицией прокрутки. Рамка обновляется отдельно.
const ModalContent = memo(
  function ModalContent({
    children,
  }: {
    isOpen: boolean;
    children: ReactNode;
  }) {
    return <>{children}</>;
  },
  (_, next) => !next.isOpen,
);

function BaseModal({
  title,
  sub,
  onClose,
  children,
  isOpen,
  size = "default",
  className,
  ...rest
}: ModalProps) {
  const { ref, isMounted, isClosing, onAnimationEnd } = useOverlay(
    isOpen,
    onClose,
    { closeOnOutside: false, closeOnEscape: false },
  );
  const id = useId();
  const overlay = useRef<HTMLDivElement>(null);
  // На iOS клавиатура меняет высоту и смещение видимой области.
  useEffect(() => {
    const viewport = window.visualViewport;
    const layer = overlay.current;
    if (!isMounted || !viewport || !layer) return;
    const sync = () => {
      if (viewport.scale !== 1) {
        layer.style.removeProperty("--viewport-height");
        layer.style.removeProperty("--viewport-top");
        return;
      }
      layer.style.setProperty("--viewport-height", viewport.height + "px");
      layer.style.setProperty("--viewport-top", viewport.offsetTop + "px");
    };
    sync();
    viewport.addEventListener("resize", sync);
    viewport.addEventListener("scroll", sync);
    return () => {
      viewport.removeEventListener("resize", sync);
      viewport.removeEventListener("scroll", sync);
    };
  }, [isMounted]);
  const requestClose = () => {
    if (
      !ref.current?.querySelector('[data-dirty="true"]') ||
      window.confirm("Выйти без сохранения? Введённые данные будут потеряны.")
    )
      onClose();
  };
  const onCloseRef = useRef(requestClose);
  useEffect(() => {
    onCloseRef.current = requestClose;
  });
  useEffect(() => {
    if (!isMounted) return;
    if (scrollLocks++ === 0) {
      previousOverflow = document.body.style.overflow;
      document.body.style.overflow = "hidden";
    }
    return () => {
      if (--scrollLocks === 0) document.body.style.overflow = previousOverflow;
    };
  }, [isMounted]);
  useEffect(() => {
    if (!isOpen || !isMounted) return;
    const dialog = ref.current;
    if (!dialog) return;
    const previousFocus =
      document.activeElement instanceof HTMLElement
        ? document.activeElement
        : null;
    const getFocusable = () =>
      Array.from(
        dialog.querySelectorAll<HTMLElement>(focusableSelector),
      ).filter(
        (element) =>
          !element.hidden &&
          element.getClientRects().length > 0 &&
          !element.closest("[hidden], [inert]"),
      );
    const focusFirst = () => (getFocusable()[0] ?? dialog).focus();
    const isTopDialog = () => {
      const dialogs = document.querySelectorAll(
        '[role="dialog"][aria-modal="true"]:not([inert])',
      );
      return dialogs[dialogs.length - 1] === dialog;
    };
    const frame = requestAnimationFrame(() => {
      if (!dialog.contains(document.activeElement)) focusFirst();
    });
    const trapFocus = (event: KeyboardEvent) => {
      if (event.key !== "Tab" || !isTopDialog()) return;
      const elements = getFocusable();
      const first = elements[0];
      const last = elements[elements.length - 1];
      if (!first || !last) {
        event.preventDefault();
        dialog.focus();
        return;
      }
      if (
        event.shiftKey &&
        (document.activeElement === first || document.activeElement === dialog)
      ) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    const containFocus = (event: FocusEvent) => {
      if (
        isTopDialog() &&
        event.target instanceof Node &&
        !dialog.contains(event.target)
      )
        focusFirst();
    };
    const escape = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !event.defaultPrevented && isTopDialog()) {
        event.preventDefault();
        onCloseRef.current();
      }
    };
    window.addEventListener("keydown", escape);
    document.addEventListener("keydown", trapFocus);
    document.addEventListener("focusin", containFocus);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("keydown", escape);
      document.removeEventListener("keydown", trapFocus);
      document.removeEventListener("focusin", containFocus);
      if (previousFocus?.isConnected && !dialog.contains(previousFocus))
        previousFocus.focus();
    };
  }, [isOpen, isMounted, ref]);
  if (!isMounted) return null;
  return (
    <div
      ref={overlay}
      className={classNames(css.ui_overlay, {
        [css.ui_overlay__closing]: isClosing,
      })}
      onMouseDown={(event) => {
        if (event.target === event.currentTarget && isOpen) requestClose();
      }}
    >
      <div
        {...rest}
        ref={ref}
        role="dialog"
        inert={isClosing}
        aria-hidden={isClosing || undefined}
        aria-modal="true"
        aria-labelledby={title ? `${id}-title` : rest["aria-labelledby"]}
        aria-label={
          title || rest["aria-labelledby"]
            ? rest["aria-label"]
            : (rest["aria-label"] ?? "Модальное окно")
        }
        aria-describedby={sub ? `${id}-description` : rest["aria-describedby"]}
        tabIndex={-1}
        className={classNames(
          css.ui_modal,
          { [css.ui_modal__closing]: isClosing },
          [
            size !== "default" ? css[`ui_modal__${size}`] : undefined,
            className,
          ],
        )}
        onAnimationEnd={(event) => {
          if (event.target === event.currentTarget) onAnimationEnd();
        }}
      >
        <ModalContent isOpen={isOpen}>
          <div className={css.ui_modal__head}>
            {(title || sub) && (
              <div className={css.ui_modal__title}>
                {title && <Text.H2 id={`${id}-title`}>{title}</Text.H2>}
                {sub && <Text.P2 id={`${id}-description`}>{sub}</Text.P2>}
              </div>
            )}
            <button
              type="button"
              className={css.ui_modal__close}
              onClick={requestClose}
              aria-label="Закрыть"
            >
              <Icon name="x" size={18} />
            </button>
          </div>
          {children}
        </ModalContent>
      </div>
    </div>
  );
}

function Header({
  children,
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      {...rest}
      className={classNames(css.ui_modal__header, {}, [className])}
    >
      {children}
    </div>
  );
}
function Body({
  children,
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={classNames(css.ui_modal__body, {}, [className])}>
      {children}
    </div>
  );
}
function Footer({
  children,
  className,
  ...rest
}: HTMLAttributes<HTMLDivElement>) {
  return (
    <div {...rest} className={classNames(css.ui_modal__foot, {}, [className])}>
      {children}
    </div>
  );
}
const PortaledModal = withPortal(BaseModal);
export const Modal = Object.assign(PortaledModal, { Header, Body, Footer });
