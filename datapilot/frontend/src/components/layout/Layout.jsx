import { Outlet, NavLink, useLocation } from 'react-router-dom'
import { BrainCircuit, Upload, BookOpen, Github } from 'lucide-react'

export default function Layout() {
  return (
    <div className="flex min-h-screen">
      <aside className="sidebar">
        {/* Logo */}
        <div className="px-5 py-5 border-b border-warm-200">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-warm-800 flex items-center justify-center shrink-0">
              <BrainCircuit className="w-4 h-4 text-warm-100" />
            </div>
            <div>
              <p className="text-sm font-semibold text-warm-900 leading-none">DataPilot</p>
              <p className="text-[10px] text-warm-500 mt-0.5">AutoML Platform</p>
            </div>
          </div>
        </div>

        {/* Nav */}
        <nav className="flex-1 px-3 py-4 space-y-0.5">
          <NavItem to="/" icon={Upload} label="Upload & Train" end />

          <div className="pt-5 pb-1.5 px-2">
            <p className="text-[10px] font-semibold text-warm-400 uppercase tracking-widest">Links</p>
          </div>
          <a href="https://orangedatamining.com" target="_blank" rel="noreferrer"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-warm-600 hover:bg-warm-200 hover:text-warm-900 transition-colors">
            <BookOpen className="w-4 h-4 shrink-0" /> Orange3 Docs
          </a>
          <a href="https://github.com" target="_blank" rel="noreferrer"
            className="flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm text-warm-600 hover:bg-warm-200 hover:text-warm-900 transition-colors">
            <Github className="w-4 h-4 shrink-0" /> GitHub
          </a>
        </nav>

        {/* Footer */}
        <div className="px-4 py-4 border-t border-warm-200">
          <p className="text-[11px] text-warm-400 leading-relaxed text-center">
            Upload CSV → AutoML pipeline<br />→ Orange3 workflow
          </p>
        </div>
      </aside>

      <div className="flex-1 flex flex-col min-h-screen overflow-hidden">
        {/* Topbar */}
        <header className="h-12 bg-white border-b border-warm-200 flex items-center px-6 shrink-0">
          <Breadcrumb />
          <div className="ml-auto flex items-center gap-2">
            <span className="badge badge-green text-[10px]">
              <span className="w-1.5 h-1.5 rounded-full bg-green-500 inline-block" />
              API Online
            </span>
          </div>
        </header>

        <main className="flex-1 overflow-y-auto bg-warm-50 p-6">
          <Outlet />
        </main>
      </div>
    </div>
  )
}

function NavItem({ to, icon: Icon, label, end }) {
  return (
    <NavLink to={to} end={end}
      className={({ isActive }) =>
        `flex items-center gap-2.5 px-3 py-2 rounded-lg text-sm transition-colors ` +
        (isActive
          ? 'bg-warm-900 text-warm-50 font-medium'
          : 'text-warm-600 hover:bg-warm-200 hover:text-warm-900')
      }
    >
      <Icon className="w-4 h-4 shrink-0" />
      {label}
    </NavLink>
  )
}

function Breadcrumb() {
  const { pathname } = useLocation()
  const parts = pathname.split('/').filter(Boolean)
  const base = <span className="text-xs text-warm-400">DataPilot</span>
  const sep  = <span className="text-warm-300 mx-1.5 text-xs">/</span>

  if (!parts.length) return <>{base}{sep}<span className="text-xs font-medium text-warm-700">Upload</span></>
  if (parts[0] === 'pipeline') return <>{base}{sep}<span className="text-xs font-medium text-warm-700">Pipeline</span>{sep}<span className="text-xs text-warm-400 font-mono">{parts[1]?.slice(0,8)}…</span></>
  if (parts[0] === 'results')  return <>{base}{sep}<span className="text-xs font-medium text-warm-700">Results</span>{sep}<span className="text-xs text-warm-400 font-mono">{parts[1]?.slice(0,8)}…</span></>
  return <>{base}{sep}<span className="text-xs font-medium text-warm-700">{parts[0]}</span></>
}
