import { api } from "@/shared/lib/apiClient";
import type { AuthResponse, User } from "@/types/api";

export const authApi = {
  login: (email: string, password: string) =>
    api.post<AuthResponse>("/auth/login", { email, password }),

  signup: (input: { name: string; email: string; password: string; farmName: string }) =>
    api.post<AuthResponse>("/auth/signup", input),

  me: () => api.get<User>("/auth/me"),

  // Granja de demonstração, sem cadastro
  demo: () => api.post<AuthResponse>("/auth/demo"),

  forgotPassword: (email: string) => api.post<void>("/auth/forgot-password", { email })
};
