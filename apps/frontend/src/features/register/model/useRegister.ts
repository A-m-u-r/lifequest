export interface RegisterPayload {
  name: string;
  email: string;
  password: string;
}

export function useRegister() {
  const registerAsync = async (_payload: RegisterPayload): Promise<void> => {
    // TODO: connect the registration API.
  };
  return { registerAsync };
}
