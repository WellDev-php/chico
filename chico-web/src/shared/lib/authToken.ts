// Persistência simples do JWT. Para o MVP, localStorage é o pragmático;
// se o requisito de segurança subir, troque por cookie httpOnly no backend.
const KEY = "chico:token";

export const getToken = () => localStorage.getItem(KEY);
export const setToken = (token: string) => localStorage.setItem(KEY, token);
export const clearToken = () => localStorage.removeItem(KEY);
