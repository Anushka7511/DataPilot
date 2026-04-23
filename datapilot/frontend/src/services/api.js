/**
 * DataPilot – API Service
 *
 * All requests go through /api/ which Nginx proxies to http://backend:8000
 * This works in both Docker (nginx proxies) and local dev (vite proxy or direct).
 */
import axios from 'axios'

// Centralised base URL — change here only if needed
const API_BASE = '/api'

const api = axios.create({
  baseURL: API_BASE,
  timeout: 600_000, // 10 min — AutoML jobs can take a while
  headers: {
    'Accept': 'application/json',
  },
})

// Request interceptor — log outgoing requests in dev
api.interceptors.request.use((config) => {
  if (import.meta.env.DEV) {
    console.debug(`[API] ${config.method?.toUpperCase()} ${config.baseURL}${config.url}`)
  }
  return config
})

// Response interceptor — surface error detail from FastAPI
api.interceptors.response.use(
  (res) => res,
  (err) => {
    const detail = err.response?.data?.detail
    if (detail) err.message = Array.isArray(detail)
      ? detail.map(d => d.msg || d).join('; ')
      : String(detail)
    return Promise.reject(err)
  }
)

// ── Dataset ──────────────────────────────────────────────────────────────────

export async function uploadDataset(file, onProgress) {
  const form = new FormData()
  form.append('file', file)

  const { data } = await api.post('/upload-dataset', form, {
    // Do NOT set Content-Type manually — let the browser set multipart boundary
    onUploadProgress: (e) => {
      if (onProgress && e.total) {
        onProgress(Math.round((e.loaded * 100) / e.total))
      }
    },
  })
  return data
}

export async function getDatasetSummary(datasetId) {
  const { data } = await api.get(`/dataset-summary/${datasetId}`)
  return data
}

// ── AutoML ───────────────────────────────────────────────────────────────────

export async function runAutoML(payload) {
  const { data } = await api.post('/run-automl', payload)
  return data  // { job_id, message, status }
}

export async function getJobStatus(jobId) {
  const { data } = await api.get(`/job-status/${jobId}`)
  return data
}

// ── Results ──────────────────────────────────────────────────────────────────

export async function getModelResults(jobId) {
  const { data } = await api.get(`/model-results/${jobId}`)
  return data
}

export async function getVisualizations(jobId) {
  const { data } = await api.get(`/visualizations/${jobId}`)
  return data
}

// ── Workflow ─────────────────────────────────────────────────────────────────

export async function getWorkflowInfo(jobId) {
  const { data } = await api.get(`/workflow-info/${jobId}`)
  return data
}

export function downloadWorkflowUrl(jobId) {
  return `${API_BASE}/download-workflow/${jobId}`
}

// ── Polling ──────────────────────────────────────────────────────────────────

/**
 * Poll job status until complete or failed.
 * @param {string}   jobId
 * @param {Function} onUpdate    - called with the status object each tick
 * @param {number}   intervalMs  - polling interval in ms (default 1500)
 * @returns {Function} cleanup — call to stop polling
 */
export function pollJobStatus(jobId, onUpdate, intervalMs = 1500) {
  let active = true

  const tick = async () => {
    if (!active) return
    try {
      const status = await getJobStatus(jobId)
      onUpdate(status)
      if (status.status !== 'completed' && status.status !== 'failed') {
        setTimeout(tick, intervalMs)
      }
    } catch (err) {
      console.error('[API] Poll error:', err.message)
      // Back off on error
      setTimeout(tick, intervalMs * 2)
    }
  }

  tick()
  return () => { active = false }
}
