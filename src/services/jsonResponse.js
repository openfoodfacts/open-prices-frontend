export async function parseJsonResponse(response) {
  if (!response || response.status === 204 || response.status === 205) {
    return null;
  }
  const text = await response.text();
  if (!text || !text.trim()) {
    return null;
  }
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}
