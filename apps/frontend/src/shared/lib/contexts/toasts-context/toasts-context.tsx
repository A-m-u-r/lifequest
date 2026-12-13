import { createStrictContext, useStrictContext } from "@repo/ui/libs/react";
import type { ToastType } from "@repo/ui/molecules/toast";

export type { ToastType };

export type ToastParams = {
  message: string;
  type?: ToastType;
};

export type ToastContextValue = {
  getToast: (params: ToastParams) => Promise<boolean>;
  closeToast: (id: number) => void;
};

export const toastsContext = createStrictContext<ToastContextValue>();

export const useToast = () => useStrictContext(toastsContext);
