const API_BASE = 'http://localhost:3001';

export async function uploadFiles(fileList) {
  const form = new FormData();
  for (const f of fileList) {
    form.append('files', f);
  }
  const res = await fetch(`${API_BASE}/api/upload`, {
    method: 'POST',
    body: form,
  });
    console.log(res)
  if (!res.ok) {
    console.log("Error Ocured")
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}

export async function compareStored(storedNames) {
  const res = await fetch(`${API_BASE}/api/compare`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ storedNames }),
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error || res.statusText);
  }
  return res.json();
}
