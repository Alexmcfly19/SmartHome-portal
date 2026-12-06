const normalizeBaseUrl = (url) => String(url || '').trim().replace(/\/+$/, '');

async function request({ baseUrl, token, path, method = 'GET', body }) {
  const url = `${normalizeBaseUrl(baseUrl)}${path}`;
  const response = await fetch(url, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      'Content-Type': 'application/json',
    },
    body: body === undefined ? undefined : JSON.stringify(body),
  });

  if (!response.ok) {
    const text = await response.text().catch(() => '');
    throw new Error(`Home Assistant request failed (${response.status}): ${text || response.statusText}`);
  }

  if (response.status === 204) return null;
  return response.json();
}

export async function testConnection({ baseUrl, token }) {
  return request({ baseUrl, token, path: '/api/' });
}

export async function fetchStates({ baseUrl, token }) {
  return request({ baseUrl, token, path: '/api/states' });
}

export async function getEntityState({ baseUrl, token, entityId }) {
  return request({ baseUrl, token, path: `/api/states/${encodeURIComponent(entityId)}` });
}

export async function callService({ baseUrl, token, domain, service, payload = {} }) {
  return request({
    baseUrl,
    token,
    path: `/api/services/${encodeURIComponent(domain)}/${encodeURIComponent(service)}`,
    method: 'POST',
    body: payload,
  });
}
