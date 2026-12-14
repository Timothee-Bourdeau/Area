export type AuthResponse = { token: string };

export type ApiNode = {
  id: number;
  type: "trigger" | "reaction" | "condition";
  position: number;
  config: Record<string, unknown>;
  parent: number | null;
  parent_outcome: "true" | "false" | null;
};

export type ApiArea = {
  id: number;
  name: string;
  description: string;
  enabled: boolean;
  nodes: ApiNode[];
  created_at: string;
  updated_at: string;
};

async function request<T>(
  baseUrl: string,
  path: string,
  options: RequestInit = {},
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);
  let response: Response;
  try {
    response = await fetch(`${baseUrl.replace(/\/$/, "")}${path}`, {
      ...options,
      signal: controller.signal,
      headers: {
        "Content-Type": "application/json",
        ...(options.headers || {}),
      },
    });
  } catch (reason) {
    if (reason instanceof Error && reason.name === "AbortError") {
      throw new Error(
        "Le serveur ne répond pas. Vérifie son adresse dans Paramètres.",
      );
    }
    throw new Error(
      "Impossible de joindre le serveur. Vérifie son adresse et le réseau.",
    );
  } finally {
    clearTimeout(timeout);
  }
  const body = await response.json().catch(() => ({}));
  if (!response.ok) {
    const message =
      body.detail || body.error || body.message || `HTTP ${response.status}`;
    throw new Error(typeof message === "string" ? message : "Request failed");
  }
  return body as T;
}

export const api = {
  login(baseUrl: string, email: string, password: string) {
    return request<AuthResponse>(baseUrl, "/auth/login/", {
      method: "POST",
      body: JSON.stringify({ email, password }),
    });
  },
  register(baseUrl: string, email: string, password: string) {
    return request<unknown>(baseUrl, "/auth/register/", {
      method: "POST",
      body: JSON.stringify({ email, password, username: email.split("@")[0] }),
    });
  },
  me(baseUrl: string, token: string) {
    return request<{ email: string }>(baseUrl, "/auth/me/", {
      headers: { Authorization: `Token ${token}` },
    });
  },
  areas(baseUrl: string, token: string) {
    return request<ApiArea[]>(baseUrl, "/areas/", {
      headers: { Authorization: `Token ${token}` },
    });
  },
  updateArea(
    baseUrl: string,
    token: string,
    areaId: number,
    data: Partial<Pick<ApiArea, "name" | "description" | "enabled">>,
  ) {
    return request<ApiArea>(baseUrl, `/areas/${areaId}/`, {
      method: "PATCH",
      headers: { Authorization: `Token ${token}` },
      body: JSON.stringify(data),
    });
  },
};
