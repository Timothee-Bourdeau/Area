const API_BASE_URL = import.meta.env.VITE_API_URL?.replace(/\/$/, '') ?? '';

export type ApiNodeType = 'trigger' | 'reaction' | 'condition';

export type ApiNode = {
  id: number;
  type: ApiNodeType;
  position: number;
  config: Record<string, unknown>;
  parent: number | null;
  parent_outcome: 'true' | 'false' | null;
};

export type ApiNodePayload = Omit<ApiNode, 'id'>;

export type ApiArea = {
  id: number;
  name: string;
  description: string;
  enabled: boolean;
  nodes: ApiNode[];
  created_at: string;
  updated_at: string;
};

export class ApiError extends Error {
  readonly status: number;

  constructor(message: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

async function request<T>(
  path: string,
  options: RequestInit = {},
  token?: string,
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`${API_BASE_URL}${path}`, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Token ${token}` } : {}),
        ...options.headers,
      },
    });
  } catch {
    throw new Error('Impossible de joindre le serveur. Vérifiez votre connexion.');
  }

  const body: unknown = response.status === 204
    ? null
    : await response.json().catch(() => null);
  if (!response.ok) {
    throw new ApiError(readError(body) ?? `Erreur du serveur (${response.status}).`, response.status);
  }

  return body as T;
}

const json = (method: 'POST' | 'PATCH', data: unknown): RequestInit => ({
  method,
  body: JSON.stringify(data),
});

function readError(body: unknown): string | null {
  if (!body || typeof body !== 'object') return null;

  const messages = Object.values(body).flatMap((value) => Array.isArray(value) ? value : [value]);
  const text = messages.filter((value): value is string => typeof value === 'string');
  return text.length ? text.join(' ') : null;
}

export const api = {
  register(data: { email: string; username: string; password: string }) {
    return request<{ email: string; username: string }>(
      '/auth/register/',
      json('POST', data),
    );
  },

  async login(data: { email: string; password: string }) {
    const response = await request<{ token: string }>('/auth/login/', json('POST', data));
    return response.token.replace(/^Token\s+/i, '');
  },

  listAreas(token: string) {
    return request<ApiArea[]>('/areas/', {}, token);
  },

  getArea(token: string, areaId: number) {
    return request<ApiArea>(`/areas/${areaId}/`, {}, token);
  },

  createArea(
    token: string,
    data: Pick<ApiArea, 'name' | 'description' | 'enabled'>,
  ) {
    return request<ApiArea>('/areas/', json('POST', data), token);
  },

  updateArea(
    token: string,
    areaId: number,
    data: Partial<Pick<ApiArea, 'name' | 'description' | 'enabled'>>,
  ) {
    return request<ApiArea>(`/areas/${areaId}/`, json('PATCH', data), token);
  },

  deleteArea(token: string, areaId: number) {
    return request<void>(`/areas/${areaId}/`, { method: 'DELETE' }, token);
  },

  createNode(token: string, areaId: number, data: ApiNodePayload) {
    return request<ApiNode>(`/areas/${areaId}/nodes/`, json('POST', data), token);
  },

  updateNode(token: string, areaId: number, nodeId: number, data: ApiNodePayload) {
    return request<ApiNode>(
      `/areas/${areaId}/nodes/${nodeId}/`,
      json('PATCH', data),
      token,
    );
  },

  deleteNode(token: string, areaId: number, nodeId: number) {
    return request<void>(`/areas/${areaId}/nodes/${nodeId}/`, { method: 'DELETE' }, token);
  },

  runArea(token: string, areaId: number, payload: Record<string, unknown>) {
    return request<{ executed: string[] | boolean }>(
      `/areas/${areaId}/run/`,
      json('POST', payload),
      token,
    );
  },
};
