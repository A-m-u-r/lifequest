import { useCallback, useEffect, useRef, useState } from "react";
import type { CSSProperties, ReactNode } from "react";
import { Toast } from "@repo/ui/molecules/toast";
import { withPortal } from "@repo/ui/hocs/with-portal";
import {
  toastsContext,
  type ToastParams,
  type ToastType,
} from "@/shared/lib/contexts/toasts-context";

type ToastItem = {
  id: number;
  message: string;
  type: ToastType;
};

const viewportStyle: CSSProperties = {
  position: "fixed",
  top: "calc(env(safe-area-inset-top, 0px) + var(--sp-4))",
  pointerEvents: "none",
  width: "min(100% - 2 * var(--sp-4), 420px)",
  left: "50%",
  zIndex: "calc(var(--layer-tooltip) + 1)",
  display: "flex",
  flexDirection: "column",
  alignItems: "center",
  gap: "var(--sp-2)",
  transform: "translateX(-50%)",
};

function ToastsPortal({
  items,
  closeToast,
}: {
  items: ToastItem[];
  closeToast: (id: number) => void;
}) {
  return (
    <div style={viewportStyle}>
      {items.map((item) => (
        <Toast
          key={item.id}
          type={item.type}
          message={item.message}
          onClose={() => closeToast(item.id)}
        />
      ))}
    </div>
  );
}

const ToastsPortalWithRoot = withPortal(ToastsPortal);

export function ToastsProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<ToastItem[]>([]);
  const nextId = useRef(0);
  const resolvers = useRef(new Map<number, (value: boolean) => void>());

  const closeToast = useCallback((id: number) => {
    const resolve = resolvers.current.get(id);
    if (resolve) {
      resolvers.current.delete(id);
      resolve(true);
    }
    setItems((current) => current.filter((item) => item.id !== id));
  }, []);

  const getToast = useCallback(
    ({ message, type = "info" }: ToastParams) =>
      new Promise<boolean>((resolve) => {
        const id = nextId.current++;
        resolvers.current.set(id, resolve);
        setItems((current) => [...current, { id, message, type }]);
      }),
    [],
  );

  useEffect(
    () => () => {
      resolvers.current.forEach((resolve) => resolve(false));
      resolvers.current.clear();
    },
    [],
  );

  return (
    <toastsContext.Provider value={{ getToast, closeToast }}>
      <ToastsPortalWithRoot items={items} closeToast={closeToast} />
      {children}
    </toastsContext.Provider>
  );
}
