export async function apiFetch(path, options = {}) {
  const { method = "GET", body, headers, ...rest } = options;
  const response = await fetch(path, {
    method,
    credentials: "include",
    cache: "no-store",
    headers: {
      ...(body !== undefined ? { "Content-Type": "application/json" } : {}),
      ...(headers || {}),
    },
    body:
      body === undefined || typeof body === "string"
        ? body
        : JSON.stringify(body),
    ...rest,
  });

  const text = await response.text();
  let data = null;
  if (text) {
    try {
      data = JSON.parse(text);
    } catch {
      data = text;
    }
  }

  if (!response.ok) {
    const raw =
      data?.error ||
      data?.message ||
      data?.detail ||
      (typeof data === "string" ? data : null) ||
      "The request could not be completed.";
    const message = Array.isArray(raw) ? raw.join(", ") : raw;
    const error = new Error(message);
    error.status = response.status;
    error.data = data;
    throw error;
  }

  return data;
}
