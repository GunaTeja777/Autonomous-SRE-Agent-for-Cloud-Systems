export function getAuthToken(): string | null {
  try {
    return localStorage.getItem("sre_saas_token");
  } catch {
    return null;
  }
}

export function setAuthToken(token: string | null): void {
  try {
    if (token) {
      localStorage.setItem("sre_saas_token", token);
    } else {
      localStorage.removeItem("sre_saas_token");
    }
  } catch {
    // ignore
  }
}
