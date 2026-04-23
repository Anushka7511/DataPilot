import { useEffect, useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { CheckCircle2, XCircle, Clock, ChevronRight, Cpu } from 'lucide-react'
import clsx from 'clsx'
import { pollJobStatus } from '../services/api'

const STEPS = [
  'Dataset loaded', 'Validation passed', 'Problem type: classification',
  'Problem type: regression', 'Exploratory Data Analysis',
  'Preprocessing & Feature Engineering', 'AutoML Model Training',
  'Feature Importance Analysis', 'Visualization Generation',
  'Orange3 Workflow Generation', 'Pipeline complete',
]

// normalise step label for matching
const norm = s => s.toLowerCase()

export default function PipelinePage() {
  const { jobId } = useParams()
  const navigate  = useNavigate()
  const [job, setJob]       = useState(null)
  const [elapsed, setElapsed] = useState(0)

  useEffect(() => {
    const t = setInterval(() => setElapsed(e => e + 1), 1000)
    return () => clearInterval(t)
  }, [])

  useEffect(() => {
    if (!jobId) return
    const stop = pollJobStatus(jobId, status => {
      setJob(status)
      if (status.status === 'completed') setTimeout(() => navigate(`/results/${jobId}`), 900)
    }, 1500)
    return stop
  }, [jobId, navigate])

  const fmt = s => `${Math.floor(s/60).toString().padStart(2,'0')}:${(s%60).toString().padStart(2,'0')}`

  if (!job) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-8 h-8 border-2 border-warm-700 border-t-transparent rounded-full animate-spin-slow" />
    </div>
  )

  const done    = job.status === 'completed'
  const failed  = job.status === 'failed'
  const running = !done && !failed

  // Dedupe STEPS for display (drop redundant problem type variants)
  const displaySteps = [
    'Dataset loaded', 'Validation passed', 'Exploratory Data Analysis',
    'Preprocessing & Feature Engineering', 'AutoML Model Training',
    'Feature Importance Analysis', 'Visualization Generation',
    'Orange3 Workflow Generation', 'Pipeline complete',
  ]

  return (
    <div className="max-w-xl mx-auto space-y-5 animate-fade-in">

      {/* Status card */}
      <div className="card">
        <div className="flex items-center gap-3 mb-5">
          {done ? (
            <CheckCircle2 className="w-8 h-8 text-green-500 shrink-0" />
          ) : failed ? (
            <XCircle className="w-8 h-8 text-red-500 shrink-0" />
          ) : (
            <div className="w-8 h-8 border-2 border-warm-700 border-t-transparent rounded-full animate-spin-slow shrink-0" />
          )}
          <div>
            <h2 className="font-semibold text-warm-900">
              {done ? 'Pipeline Complete' : failed ? 'Pipeline Failed' : 'Running Pipeline'}
            </h2>
            <p className="text-xs text-warm-400 font-mono mt-0.5">{jobId?.slice(0,24)}…</p>
          </div>
        </div>

        {/* Progress bar */}
        <div className="space-y-1.5 mb-4">
          <div className="flex justify-between text-xs text-warm-500">
            <span>{job.current_step}</span>
            <span className="font-medium text-warm-700">{job.progress}%</span>
          </div>
          <div className="h-2 bg-warm-200 rounded-full overflow-hidden">
            <div
              className="h-full rounded-full progress-fill"
              style={{
                width: `${job.progress}%`,
                background: failed ? '#b84444' : done ? '#4a7250' : '#5e4d42',
              }}
            />
          </div>
        </div>

        {/* Stats */}
        <div className="flex items-center gap-6 text-sm text-warm-500">
          <span className="flex items-center gap-1.5"><Clock className="w-3.5 h-3.5" />{fmt(elapsed)}</span>
          <span>{job.steps_completed.length} / {displaySteps.length} steps</span>
          <span className={clsx('badge',
            done ? 'badge-green' : failed ? 'badge-red' : 'badge-olive'
          )}>{job.status}</span>
        </div>

        {failed && job.error && (
          <div className="mt-4 p-3 rounded-lg bg-red-50 border border-red-200 text-xs text-red-700 font-mono">
            {job.error}
          </div>
        )}
      </div>

      {/* Steps */}
      <div className="card">
        <p className="section-title">Pipeline Steps</p>
        <div className="space-y-0.5">
          {displaySteps.map((step, i) => {
            const isDone   = job.steps_completed.some(s => norm(s).includes(norm(step).split(' ')[0]))
            const isActive = !isDone && norm(job.current_step).includes(norm(step).split(' ')[0])
            return (
              <div key={step}
                className={clsx(
                  'flex items-center gap-3 px-3 py-2 rounded-lg text-sm transition-colors',
                  isDone   ? 'text-warm-700' :
                  isActive ? 'bg-warm-100 text-warm-900' :
                  'text-warm-300'
                )}
              >
                <div className={clsx(
                  'w-5 h-5 rounded-full flex items-center justify-center shrink-0 text-[10px]',
                  isDone   ? 'bg-olive-500 text-white' :
                  isActive ? 'bg-warm-700 text-white' :
                  'bg-warm-200 text-warm-400'
                )}>
                  {isDone ? '✓' : isActive ? <div className="w-2 h-2 bg-white rounded-full" /> : i + 1}
                </div>
                <span className={isActive ? 'font-medium' : ''}>{step}</span>
                {isActive && <ChevronRight className="w-3.5 h-3.5 text-warm-500 ml-auto" />}
              </div>
            )
          })}
        </div>
      </div>

      {failed && (
        <div className="text-center">
          <button onClick={() => navigate('/')} className="btn-secondary">← Start Over</button>
        </div>
      )}
    </div>
  )
}
