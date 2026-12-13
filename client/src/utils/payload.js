export function cleanPayload(obj, omitKeys = []) {
  const skip = new Set(['_id', '__v', 'createdAt', 'updatedAt', ...omitKeys]);
  const out = {};
  for (const [k, v] of Object.entries(obj || {})) {
    if (skip.has(k)) continue;
    out[k] = v;
  }
  return out;
}

export function extractErrorMessage(err, fallback = 'Operation failed. Please check your input.') {
  return err?.response?.data?.message || err?.message || fallback;
}
