import { useState, useCallback } from 'react'
import { useNavigate } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import toast from 'react-hot-toast'
import { Upload, CheckCircle2, AlertCircle, ChevronDown, Play, Table2, Settings2 } from 'lucide-react'
import clsx from 'clsx'
import { uploadDataset, runAutoML } from '../services/api'

const PROBLEM_TYPES = [
  { value: '', label: 'Auto-detect', desc: 'DataPilot decides' },
  { value: 'classification', label: 'Classification', desc: 'Predict a category' },
  { value: 'regression', label: 'Regression', desc: 'Predict a number' },
]

export default function UploadPage() {
  const navigate = useNavigate()
  const [file, setFile]             = useState(null)
  const [metadata, setMetadata]     = useState(null)
  const [uploading, setUploading]   = useState(false)
  const [uploadPct, setUploadPct]   = useState(0)
  const [targetCol, setTargetCol]   = useState('')
  const [problemType, setProblemType] = useState('')
  const [excludeCols, setExcludeCols] = useState([])
  const [launching, setLaunching]   = useState(false)

  const onDrop = useCallback(async (accepted) => {
    const f = accepted[0]
    if (!f) return
    if (!f.name.toLowerCase().endsWith('.csv')) { toast.error('Only CSV files are supported'); return }
    setFile(f); setMetadata(null); setUploading(true); setUploadPct(0)
    try {
      const meta = await uploadDataset(f, setUploadPct)
      setMetadata(meta)
      setTargetCol(meta.target_column || '')
      toast.success(`Uploaded · ${meta.rows.toLocaleString()} rows × ${meta.columns} columns`)
    } catch (err) {
      toast.error(err.message || 'Upload failed')
      setFile(null)
    } finally { setUploading(false) }
  }, [])

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    onDrop, accept: { 'text/csv': ['.csv'] }, maxFiles: 1,
  })

  const toggleExclude = col => setExcludeCols(p => p.includes(col) ? p.filter(c => c !== col) : [...p, col])

  const handleLaunch = async () => {
    if (!metadata || !targetCol) { toast.error('Select a target column first'); return }
    if (excludeCols.includes(targetCol)) { toast.error('Cannot exclude the target column'); return }
    setLaunching(true)
    try {
      const { job_id } = await runAutoML({
        dataset_id: metadata.dataset_id,
        target_column: targetCol,
        problem_type: problemType || null,
        exclude_columns: excludeCols,
      })
      toast.success('Pipeline launched!')
      navigate(`/pipeline/${job_id}`)
    } catch (err) {
      toast.error(err.message || 'Launch failed')
    } finally { setLaunching(false) }
  }

  return (
    <div className="max-w-3xl mx-auto space-y-5 animate-fade-in">

      {/* Page header */}
      <div>
        <h1 className="text-xl font-semibold text-warm-900">Upload Dataset</h1>
        <p className="text-sm text-warm-500 mt-1">Drop a CSV file and DataPilot will train and compare ML models automatically.</p>
      </div>

      {/* Drop zone */}
      <div
        {...getRootProps()}
        className={clsx(
          'border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-all',
          isDragActive  ? 'border-olive-500 bg-olive-100'
          : metadata    ? 'border-green-400 bg-green-50'
          : 'border-warm-300 bg-white hover:border-warm-400 hover:bg-warm-50'
        )}
      >
        <input {...getInputProps()} />
        {metadata ? (
          <div className="space-y-2">
            <CheckCircle2 className="w-10 h-10 text-green-500 mx-auto" />
            <p className="font-medium text-warm-900">{file.name}</p>
            <p className="text-sm text-warm-500">{metadata.rows.toLocaleString()} rows · {metadata.columns} columns · {metadata.file_size_kb} KB</p>
            <p className="text-xs text-warm-400">Click or drop to replace</p>
          </div>
        ) : uploading ? (
          <div className="space-y-3">
            <div className="w-8 h-8 border-2 border-warm-700 border-t-transparent rounded-full animate-spin-slow mx-auto" />
            <p className="text-sm text-warm-600">Uploading… {uploadPct}%</p>
            <div className="w-40 h-1.5 bg-warm-200 rounded-full mx-auto overflow-hidden">
              <div className="h-full bg-warm-700 rounded-full progress-fill" style={{ width: `${uploadPct}%` }} />
            </div>
          </div>
        ) : (
          <div className="space-y-3">
            <Upload className={clsx('w-9 h-9 mx-auto', isDragActive ? 'text-olive-600' : 'text-warm-400')} />
            <div>
              <p className="font-medium text-warm-700">{isDragActive ? 'Drop your CSV here' : 'Drag & drop a CSV file'}</p>
              <p className="text-sm text-warm-400 mt-1">or click to browse · up to 100 MB</p>
            </div>
          </div>
        )}
      </div>

      {/* Config */}
      {metadata && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5 animate-slide-up">

          {/* Stats */}
          <div className="card">
            <p className="section-title"><Table2 className="w-3.5 h-3.5" />Dataset Overview</p>
            <div className="grid grid-cols-3 gap-2.5">
              {[
                { label: 'Rows',       value: metadata.rows.toLocaleString() },
                { label: 'Columns',    value: metadata.columns },
                { label: 'Duplicates', value: metadata.duplicate_rows },
                { label: 'Missing',    value: metadata.has_missing ? 'Yes' : 'No' },
                { label: 'Numeric',    value: metadata.numeric_columns.length },
                { label: 'Categorical',value: metadata.categorical_columns.length },
              ].map(s => (
                <div key={s.label} className="card-sm text-center">
                  <p className="metric-value text-lg">{s.value}</p>
                  <p className="metric-label">{s.label}</p>
                </div>
              ))}
            </div>
            {metadata.has_missing && (
              <div className="mt-3 flex items-start gap-2 text-xs rounded-lg p-2.5 bg-terra-100 text-terra-500 border border-terra-200">
                <AlertCircle className="w-3.5 h-3.5 shrink-0 mt-0.5" />
                Missing values detected — DataPilot will handle them automatically.
              </div>
            )}
          </div>

          {/* Config panel */}
          <div className="card">
            <p className="section-title"><Settings2 className="w-3.5 h-3.5" />Pipeline Config</p>

            <div className="space-y-4">
              {/* Target */}
              <div>
                <label className="block text-xs font-medium text-warm-600 mb-1.5">Target Column *</label>
                <div className="relative">
                  <select
                    value={targetCol}
                    onChange={e => setTargetCol(e.target.value)}
                    className="input pr-9 focus:ring-2 focus:ring-blue-500"
                  >
                    <option value="">Select target column…</option>
                    {metadata.column_info.map(c => (
                      <option key={c.name} value={c.name}>{c.name} ({c.column_type})</option>
                    ))}
                  </select>
                  <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-warm-400 pointer-events-none" />
                </div>
                {metadata.target_column && (
                  <p className="text-xs text-warm-400 mt-1">
                    Auto-detected: <span className="text-olive-600 font-medium">{metadata.target_column}</span>
                    {metadata.problem_type && <> · <span className="text-terra-500">{metadata.problem_type}</span></>}
                  </p>
                )}
              </div>

              {/* Problem type */}
              <div>
                <label className="block text-xs font-medium text-warm-600 mb-1.5">Problem Type</label>
                <div className="grid grid-cols-3 gap-1.5">
                  {PROBLEM_TYPES.map(pt => (
                    <button key={pt.value} onClick={() => setProblemType(pt.value)}
                      className={clsx(
                        'p-2.5 rounded-lg border text-left text-xs transition-all',
                        problemType === pt.value
                          ? 'border-warm-700 bg-warm-900 text-warm-100'
                          : 'border-warm-200 bg-warm-50 text-warm-600 hover:border-warm-300'
                      )}
                    >
                      <div className="font-medium mb-0.5">{pt.label}</div>
                      <div className="text-[10px] opacity-70">{pt.desc}</div>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Column table */}
      {metadata && (
        <div className="card animate-slide-up">
          <div className="flex items-center justify-between mb-4">
            <p className="section-title mb-0"><Table2 className="w-3.5 h-3.5" />Columns</p>
            <div className="flex gap-2">
              <span className="badge badge-warm">{metadata.columns} total</span>
              {excludeCols.length > 0 && <span className="badge badge-terra">{excludeCols.length} excluded</span>}
            </div>
          </div>
          <div className="overflow-x-auto">
            <table className="data-table">
              <thead>
                <tr><th>Name</th><th>Type</th><th>Missing</th><th>Unique</th><th>Samples</th><th>Exclude</th></tr>
              </thead>
              <tbody>
                {metadata.column_info.map(col => (
                  <tr key={col.name}
                    style={{ opacity: excludeCols.includes(col.name) ? 0.45 : 1 }}
                    className={col.name === targetCol ? 'bg-olive-100' : ''}
                  >
                    <td className="font-mono text-xs">
                      {col.name}
                      {col.name === targetCol && <span className="ml-2 badge badge-olive text-[9px]">target</span>}
                    </td>
                    <td>
                      <span className={clsx('badge text-[10px]',
                        col.column_type === 'numeric' ? 'badge-slate'
                        : col.column_type === 'categorical' ? 'badge-terra'
                        : 'badge-warm'
                      )}>{col.column_type}</span>
                    </td>
                    <td className={clsx('text-xs', col.missing_pct > 20 ? 'text-red-500' : col.missing_pct > 0 ? 'text-amber-600' : 'text-warm-400')}>
                      {col.missing_pct}%
                    </td>
                    <td className="text-xs text-warm-500">{col.unique_count.toLocaleString()}</td>
                    <td className="text-xs text-warm-400 font-mono max-w-[160px] truncate">{col.sample_values.slice(0,3).join(', ')}</td>
                    <td>
                      {col.name !== targetCol && (
                        <button onClick={() => toggleExclude(col.name)}
                          className={clsx(
                            'w-4 h-4 rounded border-2 transition-all',
                            excludeCols.includes(col.name) ? 'bg-terra-400 border-terra-300' : 'bg-transparent border-warm-300 hover:border-terra-300'
                          )}
                        />
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Launch */}
      {metadata && (
        <div className="flex justify-end animate-fade-in pb-2">
          <button onClick={handleLaunch} disabled={!targetCol || launching} className="btn-primary px-8 py-2.5">
            {launching ? (
              <><div className="w-4 h-4 border-2 border-warm-300 border-t-transparent rounded-full animate-spin-slow" />Launching…</>
            ) : (
              <><Play className="w-4 h-4" />Launch AutoML Pipeline</>
            )}
          </button>
        </div>
      )}
    </div>
  )
}
