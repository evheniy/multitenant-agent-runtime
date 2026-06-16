import { request } from '@vyriy/request';

export type HealthRequest = (input: RequestInfo | URL, init?: RequestInit | null) => Promise<unknown>;

export const checkApiHealth = async (apiUrl: string, requestClient: HealthRequest = request): Promise<void> => {
  await requestClient(`${apiUrl}/healthcheck`);
};
