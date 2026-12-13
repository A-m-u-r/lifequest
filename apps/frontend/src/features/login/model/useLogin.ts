export interface LoginPayload {
  email: string;
  password: string;
}

export function useLogin(_callbacks: {
  onSuccess?: () => void;
  onError?: (error: Error) => void;
  onSettled?: () => void;
} = {}) {
  const loginAsync = async (_payload: LoginPayload): Promise<void> => {
    // TODO: connect the authentication API.
  };
  return { login: (_payload: LoginPayload) => { void loginAsync(_payload); }, loginAsync, isPending: false };
}
