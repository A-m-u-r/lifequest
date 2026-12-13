import type { RegisterPayload } from "./useRegister";

export interface RegisterFormData extends RegisterPayload {
  consent: boolean;
}
