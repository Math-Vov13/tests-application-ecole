import { API_URL } from '$app/env/private';

export class ApiError extends Error {
	status: number;
	body: unknown;

	constructor(status: number, body: unknown) {
		const message =
			typeof body === 'object' && body !== null && 'error' in body
				? String((body as { error: unknown }).error)
				: 'Erreur de communication avec le serveur';
		super(message);
		this.status = status;
		this.body = body;
	}
}

type ApiFetchOptions = {
	method?: 'GET' | 'POST' | 'DELETE' | 'PUT' | 'PATCH';
	token?: string | null;
	body?: unknown;
	searchParams?: Record<string, string | number | undefined>;
};

export async function apiFetch<T>(path: string, options: ApiFetchOptions = {}): Promise<T> {
	const url = new URL(path, API_URL);

	if (options.searchParams) {
		for (const [key, value] of Object.entries(options.searchParams)) {
			if (value !== undefined) url.searchParams.set(key, String(value));
		}
	}

	const headers: Record<string, string> = {};
	if (options.token) headers.Authorization = `Bearer ${options.token}`;
	if (options.body !== undefined) headers['Content-Type'] = 'application/json';

	const response = await fetch(url, {
		method: options.method ?? 'GET',
		headers,
		body: options.body !== undefined ? JSON.stringify(options.body) : undefined
	});

	const data = await response.json().catch(() => null);

	if (!response.ok) throw new ApiError(response.status, data);

	return data as T;
}
