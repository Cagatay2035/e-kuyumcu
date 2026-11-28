export async function api(path: string, method = 'GET', body?: unknown) {
  const token = sessionStorage.getItem('ek-token')
  const response = await fetch('/api' + path, {method, headers: {'Content-Type':'application/json', ...(token ? {Authorization:'Bearer '+token}: {})}, ...(body === undefined ? {} : {body:JSON.stringify(body)})})
  const data = await response.json()
  if (!response.ok) throw new Error(typeof data.detail === 'string' ? data.detail : 'İşlem başarısız')
  return data
}
