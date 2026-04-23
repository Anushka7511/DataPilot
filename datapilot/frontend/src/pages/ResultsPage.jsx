import { useEffect, useState, useRef } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  Trophy, Download, ArrowLeft, AlertCircle,
  ChevronDown, ChevronUp, Star, BarChart2,
  TrendingUp, Layers, Target, Info
} from 'lucide-react'
import clsx from 'clsx'
import {
  Chart as ChartJS, CategoryScale, LinearScale,
  BarElement, Title, Tooltip, Legend
} from 'chart.js'
import { Bar } from 'react-chartjs-2'
import { getModelResults, getWorkflowInfo, downloadWorkflowUrl } from '../services/api'

ChartJS.register(CategoryScale, LinearScale, BarElement, Title, Tooltip, Legend)

export default function ResultsPage() {
  const { jobId } = useParams()
  const navigate  = useNavigate()
  const [results,  setResults]  = useState(null)
  const [workflow, setWorkflow] = useState(null)
  const [loading,  setLoading]  = useState(true)
  const [activeTab, setActiveTab]      = useState('comparison')
  const [expandedModel, setExpandedModel] = useState(null)

  useEffect(() => {
    if (!jobId) return
    Promise.all([getModelResults(jobId), getWorkflowInfo(jobId)])
      .then(([r, w]) => { setResults(r); setWorkflow(w) })
      .catch(console.error)
      .finally(() => setLoading(false))
  }, [jobId])

  if (loading) return (
    <div className="flex items-center justify-center h-64">
      <div className="w-7 h-7 border-2 border-warm-700 border-t-transparent rounded-full animate-spin-slow" />
    </div>
  )

  if (!results) return (
    <div className="text-center py-20 text-warm-400">
      <AlertCircle className="w-8 h-8 mx-auto mb-3" />
      <p className="text-sm">Results not found. The job may still be running.</p>
      <button onClick={() => navigate('/')} className="btn-secondary mt-4 mx-auto">← Back</button>
    </div>
  )

  const isCLF = results.problem_type === 'classification'
  const tabs  = ['comparison', 'features', 'visualizations']

  return (
    <div className="max-w-5xl mx-auto space-y-5 animate-fade-in">

      {/* Header */}
      <div className="flex items-start justify-between">
        <div>
          <button onClick={() => navigate('/')} className="btn-ghost mb-2">
            <ArrowLeft className="w-3.5 h-3.5" /> New Analysis
          </button>
          <h1 className="text-xl font-semibold text-warm-900 flex items-center gap-2">
            <Trophy className="w-5 h-5 text-terra-400" /> AutoML Results
          </h1>
          <p className="text-xs text-warm-400 font-mono mt-1">{jobId?.slice(0,28)}…</p>
        </div>
        {workflow?.workflow_available && (
          <a href={downloadWorkflowUrl(jobId)} download className="btn-primary">
            <Download className="w-4 h-4" /> Download .ows Workflow
          </a>
        )}
      </div>

      {/* Hero metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        {[
          { label: 'Best Model',  value: results.best_model,                          icon: <Star className="w-4 h-4 text-terra-400" />, small: true },
          { label: isCLF ? 'Best F1' : 'Best R²', value: (results.best_score*100).toFixed(2)+'%', icon: <TrendingUp className="w-4 h-4 text-olive-600" /> },
          { label: 'Models Trained', value: results.models.length,                    icon: <Layers className="w-4 h-4 text-slate-blue" /> },
          { label: 'Task',        value: results.problem_type,                        icon: <Target className="w-4 h-4 text-warm-500" />, small: true },
        ].map(m => (
          <div key={m.label} className="card">
            <div className="flex items-center gap-2 mb-2">{m.icon}<span className="metric-label">{m.label}</span></div>
            <p className={clsx('font-semibold text-warm-900 truncate', m.small ? 'text-base' : 'text-2xl')}>{m.value}</p>
          </div>
        ))}
      </div>

      {/* Insights */}
      {results.insights && (
        <div className="card flex items-start gap-3 bg-olive-100 border-olive-300">
          <Info className="w-4 h-4 text-olive-600 shrink-0 mt-0.5" />
          <p className="text-sm text-olive-700 leading-relaxed">{results.insights}</p>
        </div>
      )}

      {/* Workflow banner */}
      {workflow?.workflow_available && (
        <div className="card flex items-center gap-4 bg-warm-50 border-warm-300">
          <BarChart2 className="w-8 h-8 text-warm-500 shrink-0" />
          <div className="flex-1 min-w-0">
            <p className="font-medium text-warm-800 text-sm">Orange3 Workflow Ready</p>
            <p className="text-xs text-warm-500 mt-0.5">{workflow.instructions}</p>
          </div>
          <a href={downloadWorkflowUrl(jobId)} download className="btn-secondary shrink-0">
            <Download className="w-3.5 h-3.5" /> Download
          </a>
        </div>
      )}

      {/* Tabs */}
      <div className="border-b border-warm-200">
        <div className="flex gap-0">
          {tabs.map(t => (
            <button key={t} onClick={() => setActiveTab(t)}
              className={clsx(
                'px-5 py-2.5 text-sm font-medium capitalize border-b-2 transition-colors',
                activeTab === t
                  ? 'border-warm-800 text-warm-900'
                  : 'border-transparent text-warm-400 hover:text-warm-700'
              )}
            >{t}</button>
          ))}
        </div>
      </div>

      {activeTab === 'comparison'     && <ComparisonTab results={results} isCLF={isCLF} expandedModel={expandedModel} setExpandedModel={setExpandedModel} />}
      {activeTab === 'features'       && <FeaturesTab results={results} />}
      {activeTab === 'visualizations' && <VizTab results={results} />}
    </div>
  )
}

// ── Comparison tab ──────────────────────────────────────────────────────────

function ComparisonTab({ results, isCLF, expandedModel, setExpandedModel }) {
  const metric  = isCLF ? 'F1 Score' : 'R²'
  const getVal  = m => isCLF ? (m.f1_score || 0) : (m.r2 || 0)

  const chartData = {
    labels: results.models.map(m => m.model_name),
    datasets: [{
      label: metric,
      data:  results.models.map(getVal),
      backgroundColor: results.models.map((_, i) =>
        i === 0 ? 'rgba(110,116,80,0.85)' : 'rgba(110,116,80,0.3)'
      ),
      borderColor: results.models.map((_, i) =>
        i === 0 ? '#6e7450' : 'rgba(110,116,80,0.5)'
      ),
      borderWidth: 1.5,
      borderRadius: 6,
    }],
  }

  const chartOpts = {
    responsive: true,
    plugins: {
      legend: { display: false },
      tooltip: { callbacks: { label: c => ` ${(c.raw * 100).toFixed(2)}%` } },
    },
    scales: {
      x: { grid: { display: false }, ticks: { color: '#9a8270', font: { size: 11 } } },
      y: {
        grid: { color: '#f0ebe4' },
        min: 0, max: 1,
        ticks: { callback: v => `${(v*100).toFixed(0)}%`, color: '#9a8270', font: { size: 11 } },
      },
    },
  }

  return (
    <div className="space-y-5 animate-slide-up">
      {/* Chart */}
      <div className="card">
        <p className="section-title"><BarChart2 className="w-3.5 h-3.5" />Model Comparison — {metric}</p>
        <div style={{ height: 240 }}>
          <Bar data={chartData} options={{ ...chartOpts, maintainAspectRatio: false }} />
        </div>
      </div>

      {/* Table */}
      <div className="card overflow-hidden p-0">
        <div className="px-6 py-4 border-b border-warm-100">
          <p className="section-title mb-0">Detailed Metrics</p>
        </div>
        <div className="overflow-x-auto">
          <table className="data-table">
            <thead>
              <tr>
                <th>Rank</th>
                <th>Model</th>
                {isCLF ? (
                  <><th>Accuracy</th><th>Precision</th><th>Recall</th><th>F1 Score</th><th>ROC AUC</th></>
                ) : (
                  <><th>R²</th><th>RMSE</th><th>MAE</th></>
                )}
                <th>CV Mean</th>
                <th>Time (s)</th>
              </tr>
            </thead>
            <tbody>
              {results.models.map((m, i) => (
                <>
                  <tr key={m.model_name}
                    className={clsx(
                      'cursor-pointer',
                      i === 0 ? 'best-row' : ''
                    )}
                    onClick={() => setExpandedModel(expandedModel === m.model_name ? null : m.model_name)}
                  >
                    <td>
                      <span className={clsx('badge',
                        i === 0 ? 'badge-olive' : i === 1 ? 'badge-slate' : 'badge-warm'
                      )}>#{i+1}</span>
                    </td>
                    <td className="font-medium flex items-center gap-2">
                      {i === 0 && <Star className="w-3.5 h-3.5 text-terra-400 shrink-0" />}
                      {m.model_name}
                    </td>
                    {isCLF ? (
                      <>
                        <td>{pct(m.accuracy)}</td>
                        <td>{pct(m.precision)}</td>
                        <td>{pct(m.recall)}</td>
                        <td className={i===0 ? 'font-semibold text-olive-700' : ''}>{pct(m.f1_score)}</td>
                        <td>{m.roc_auc != null ? pct(m.roc_auc) : '—'}</td>
                      </>
                    ) : (
                      <>
                        <td className={i===0 ? 'font-semibold text-olive-700' : ''}>{pct(m.r2)}</td>
                        <td>{m.rmse?.toFixed(4) ?? '—'}</td>
                        <td>{m.mae?.toFixed(4)  ?? '—'}</td>
                      </>
                    )}
                    <td>{pct(m.cv_score_mean)} <span className="text-warm-400 text-[10px]">±{pct(m.cv_score_std)}</span></td>
                    <td className="text-warm-500">{m.training_time_sec}s</td>
                  </tr>
                  {/* Expanded row */}
                  {expandedModel === m.model_name && (
                    <tr key={`${m.model_name}-exp`}>
                      <td colSpan={isCLF ? 9 : 7} className="bg-warm-50 px-6 py-3">
                        <p className="text-xs text-warm-500">
                          Trained in <strong>{m.training_time_sec}s</strong> ·
                          CV mean <strong>{pct(m.cv_score_mean)}</strong> ±{pct(m.cv_score_std)}
                        </p>
                      </td>
                    </tr>
                  )}
                </>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Preprocessing */}
      <div className="card">
        <p className="section-title">Preprocessing Applied</p>
        <ol className="space-y-1.5">
          {results.preprocessing_steps.map((step, i) => (
            <li key={i} className="flex items-start gap-2.5 text-sm text-warm-700">
              <span className="w-5 h-5 rounded-full bg-warm-200 text-warm-600 text-[10px] flex items-center justify-center shrink-0 mt-0.5 font-medium">{i+1}</span>
              {step}
            </li>
          ))}
        </ol>
      </div>
    </div>
  )
}

const pct = v => v != null ? `${(v*100).toFixed(2)}%` : '—'

// ── Features tab ────────────────────────────────────────────────────────────

function FeaturesTab({ results }) {
  const fi = results.feature_importance
  if (!fi || !Object.keys(fi).length) return (
    <div className="card text-center text-warm-400 py-12 text-sm">No feature importance available for this model.</div>
  )
  const sorted = Object.entries(fi).sort((a,b) => b[1]-a[1]).slice(0,15)
  const max    = sorted[0][1]
  const colors = ['#6e7450','#8a9162','#a8ae85','#c4c9aa','#5e4d42','#7d6758','#9a8270','#b5a08d']

  return (
    <div className="card animate-slide-up">
      <p className="section-title">Feature Importance — {results.best_model}</p>
      <div className="space-y-2.5">
        {sorted.map(([name, score], i) => (
          <div key={name}>
            <div className="flex justify-between text-xs mb-1">
              <span className="font-mono text-warm-700 truncate max-w-[55%]">{name}</span>
              <span className="text-warm-400">{(score*100).toFixed(3)}%</span>
            </div>
            <div className="h-1.5 bg-warm-200 rounded-full overflow-hidden">
              <div
                className="h-full rounded-full"
                style={{ width: `${(score/max)*100}%`, background: colors[i%colors.length], transition: 'width 0.6s ease' }}
              />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── Visualizations tab ──────────────────────────────────────────────────────

function VizTab({ results }) {
  const vizs = results.visualizations || {}
  const entries = Object.entries(vizs)
  const labels = {
    correlation_heatmap:   'Correlation Heatmap',
    target_distribution:   'Target Distribution',
    missing_values:        'Missing Values',
    feature_distributions: 'Feature Distributions',
    outlier_boxplots:      'Outlier Box Plots',
    model_comparison:      'Model Comparison',
    feature_importance:    'Feature Importance',
    confusion_matrix:      'Confusion Matrix',
    roc_curve:             'ROC Curve',
    residuals:             'Regression Residuals',
  }
  if (!entries.length) return (
    <div className="card text-center text-warm-400 py-12 text-sm">No visualizations generated.</div>
  )
  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 animate-slide-up">
      {entries.map(([key, url]) => (
        <div key={key} className="card p-4">
          <p className="text-xs font-semibold text-warm-600 uppercase tracking-wide mb-3">{labels[key] || key}</p>
          <img src={url} alt={labels[key]||key} className="w-full rounded-lg border border-warm-200" loading="lazy"
            onError={e => { e.target.style.display='none' }} />
        </div>
      ))}
    </div>
  )
}
