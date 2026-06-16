import { request } from '@vyriy/request';

/** Minimal request client used by {@link checkApiHealth} (injectable for tests). */
export type HealthRequest = (input: RequestInfo | URL, init?: RequestInit | null) => Promise<unknown>;

/** Probes the API `GET /healthcheck` endpoint; rejects when the API is unreachable. */
export const checkApiHealth = async (apiUrl: string, requestClient: HealthRequest = request): Promise<void> => {
  await requestClient(`${apiUrl}/healthcheck`);
};
