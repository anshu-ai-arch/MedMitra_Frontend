export const MAX_SYMPTOM_LENGTH = 1000;
const PREVIEW_API = 'http://127.0.0.1:8000/predict';
const TIMEOUT_MS = 10000;

export function isLocalPreview() {
  return import.meta.env.VITE_LOCAL_PREVIEW === '1'
    && ['localhost', '127.0.0.1'].includes(window.location.hostname);
}

export async function requestPrediction(symptoms) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), TIMEOUT_MS);

  try {
    const response = await fetch(PREVIEW_API, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ symptoms }),
      signal: controller.signal,
      cache: 'no-store',
      credentials: 'omit',
    });
    if (!response.ok) throw new Error('Analysis is unavailable. Try again in a moment.');

    let data;
    try {
      data = await response.json();
    } catch {
      if (controller.signal.aborted) throw new Error('Analysis timed out. Try again.');
      throw new Error('The preview returned an unexpected response. Try again.');
    }
    if (data?.red_flag === true) return { emergency: true };
    if (data?.red_flag === false && Array.isArray(data.conditions) && data.conditions.every(
      item => typeof item?.name === 'string' && item.name.trim().length > 0
    )) {
      return { conditions: data.conditions };
    }
    throw new Error('The preview returned an unexpected response. Try again.');
  } catch (error) {
    if (controller.signal.aborted) throw new Error('Analysis timed out. Try again.', { cause: error });
    if (error instanceof TypeError) throw new Error('The local preview service is unreachable.', { cause: error });
    throw error;
  } finally {
    clearTimeout(timeout);
  }
}
