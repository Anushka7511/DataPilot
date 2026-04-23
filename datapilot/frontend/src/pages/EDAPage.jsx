import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Database, AlertCircle } from 'lucide-react'
import clsx from 'clsx'
import { getDatasetSummary } from '../services/api'

export default function EDAPage() {
  const { datasetId } = useParams()
  const navigate = useNavigate()
  const [meta, setMeta]     = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    getDatasetSummary(datasetId).then(setMeta).catch(console.error).finally(() => setLoading(false))
  }, [datasetId])

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-7 h-7 border-2 border-warm-700 border-t-transparent rounded-full animate-spin-slow" />
    </div>
  )

  if (!meta) return (
    <div className="text-center py-20 text-warm-400">
      <AlertCircle className="w-8 h-8 mx-auto mb-3" />
      <p className="text-sm">Dataset not found.</p>
      <button onClick={() => navigate('/')} className="btn-secondary mt-4 mx-auto">← Back</button>
    </div>
  )

  return (
    <div className="max-w-4xl mx-auto space-y-5 animate-fade-in">
      <div>
        <button onClick={() => navigate('/')} className="btn-ghost mb-2"><ArrowLeft className="w-3.5 h-3.5" /> Back</button>
        <h1 className="text-xl font-semibold text-warm-900 flex items-center gap-2">
          <Database className="w-5 h-5 text-warm-600" /> Dataset Explorer
        </h1>
        <p className="text-xs text-warm-400 font-mono mt-1">{meta.filename}</p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {[
          { label: 'Rows',       value: meta.rows.toLocaleString() },
          { label: 'Columns',    value: meta.columns },
          { label: 'Duplicates', value: meta.duplicate_rows },
          { label: 'Size (KB)',  value: meta.file_size_kb },
        ].map(s => (
          <div key={s.label} className="card text-center">
            <p className="metric-value">{s.value}</p>
            <p className="metric-label">{s.label}</p>
          </div>
        ))}
      </div>

      <div className="card overflow-hidden p-0">
        <div className="px-6 py-4 border-b border-warm-100">
          <p className="section-title mb-0">Column Details</p>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr><th>Column</th><th>Type</th><th>Dtype</th><th>Missing %</th><th>Unique</th><th>Samples</th></tr>
            </thead>
            <tbody>
              {meta.column_info.map(col => (
                <tr key={col.name}>
                  <td className="font-mono text-xs">{col.name}</td>
                  <td>
                    <span className={clsx('badge text-[10px]',
                      col.column_type === 'numeric' ? 'badge-slate'
                      : col.column_type === 'categorical' ? 'badge-terra'
                      : 'badge-warm'
                    )}>{col.column_type}</span>
                  </td>
                  <td className="text-xs text-warm-400 font-mono">{col.dtype}</td>
                  <td className={clsx('text-xs',
                    col.missing_pct > 20 ? 'text-red-500' : col.missing_pct > 0 ? 'text-amber-600' : 'text-warm-400'
                  )}>{col.missing_pct}%</td>
                  <td className="text-xs text-warm-500">{col.unique_count.toLocaleString()}</td>
                  <td className="text-xs text-warm-400 font-mono max-w-[160px] truncate">{col.sample_values.slice(0,3).join(', ')}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  )
}
