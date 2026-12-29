import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { BarChart2, Users, Clock, CheckCircle, ChevronRight, Plus, RefreshCw } from 'lucide-react'
import api from '../services/api'
import AdminControls from '../components/admin/AdminControls'
import { PageLoader, EmptyState, SkeletonCard } from '../components/shared/Loaders'
import { formatWait, formatSeconds, statusBadge, statusLabel, getErrorMessage, formatDateTime } from '../utils/helpers'
import { useQueueSocket } from '../hooks/useQueueSocket'
import toast from 'react-hot-toast'
import clsx from 'clsx'

export default function AdminDashboardPage() {
  const [queues, setQueues]   = useState([])
  const [selected, setSelected] = useState(null)
  const [dashboard, setDash]  = useState(null)
  const [loading, setLoading] = useState(true)
  const [dashLoading, setDashLoading] = useState(false)

  const loadQueues = useCallback(async () => {
    try {
      const { data } = await api.get('/queues')
      setQueues(data)
      if (!selected && data.length > 0) setSelected(data[0].id)
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [selected])

  const loadDashboard = useCallback(async (qId) => {
    if (!qId) return
    setDashLoading(true)
    try {
      const { data } = await api.get(`/admin/queues/${qId}/dashboard`)
      setDash(data)
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setDashLoading(false)
    }
  }, [])

  useEffect(() => { loadQueues() }, [])
  useEffect(() => { if (selected) loadDashboard(selected) }, [selected, loadDashboard])

  // Real-time updates for selected queue
  useQueueSocket({
    queueId: selected,
    onQueueUpdate: () => loadDashboard(selected),
  })

  if (loading) return <PageLoader />

  return (
    <div className="max-w-6xl mx-auto px-4 py-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-800 text-2xl text-ink-50">Admin Dashboard</h1>
          <p className="text-sm text-ink-400 mt-0.5">Manage queues and serve customers in real-time</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => { loadQueues(); if(selected) loadDashboard(selected) }} className="btn-ghost p-2">
            <RefreshCw size={15} />
          </button>
          <Link to="/admin/queues/new" className="btn-primary text-sm">
            <Plus size={15} /> New Queue
          </Link>
        </div>
      </div>

      <div className="grid lg:grid-cols-[260px_1fr] gap-6">
        {/* Queue selector sidebar */}
        <aside className="space-y-2">
          <p className="text-xs font-display font-600 text-ink-500 uppercase tracking-widest px-1 mb-3">Queues</p>
          {queues.map(q => (
            <button
              key={q.id}
              onClick={() => setSelected(q.id)}
              className={clsx(
                'w-full text-left px-4 py-3 rounded-xl border transition-all',
                selected === q.id
                  ? 'border-vivid/50 bg-vivid/10 text-ink-50'
                  : 'border-ink-700 bg-ink-800 text-ink-300 hover:border-ink-600 hover:text-ink-100'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-display font-600 text-sm truncate">{q.name}</span>
                <ChevronRight size={13} className="flex-shrink-0 ml-1 opacity-50" />
              </div>
              <div className="flex items-center gap-2 mt-1">
                <span className={statusBadge(q.status)}>{statusLabel(q.status)}</span>
                <span className="text-xs text-ink-500">{q.waitingCount} waiting</span>
              </div>
            </button>
          ))}
        </aside>

        {/* Main panel */}
        <main>
          {dashLoading ? (
            <div className="space-y-4">
              <SkeletonCard />
              <SkeletonCard />
            </div>
          ) : dashboard ? (
            <DashboardPanel dashboard={dashboard} onUpdate={() => loadDashboard(selected)} />
          ) : (
            <EmptyState icon={BarChart2} title="Select a queue" subtitle="Choose a queue from the sidebar" />
          )}
        </main>
      </div>
    </div>
  )
}

function DashboardPanel({ dashboard, onUpdate }) {
  const stats = dashboard.todayStats

  return (
    <div className="space-y-5 animate-fade-in">
      {/* Stats row */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        <StatCard label="Now Serving" value={`#${String(dashboard.currentToken).padStart(3,'0')}`} accent />
        <StatCard label="Waiting"     value={dashboard.waitingCount} />
        <StatCard label="Est. Wait"   value={formatWait(dashboard.estimatedWaitMinutes)} />
        <StatCard label="Served Today" value={stats?.totalServed ?? 0} />
      </div>

      {/* Controls */}
      <AdminControls queue={dashboard} onUpdate={onUpdate} />

      {/* Recent completed */}
      {dashboard.recentCompleted?.length > 0 && (
        <div className="card">
          <h3 className="font-display font-700 text-ink-100 mb-4">Recent Completed</h3>
          <div className="space-y-2">
            {dashboard.recentCompleted.slice(0, 8).map(entry => (
              <div key={entry.id} className="flex items-center gap-3 px-3 py-2 rounded-xl bg-ink-800/50 border border-ink-700">
                <span className="font-mono text-sm text-ink-400 w-10">#{String(entry.tokenNumber).padStart(3,'0')}</span>
                <span className="flex-1 text-sm text-ink-300 truncate">{entry.userName}</span>
                <span className="text-xs text-ink-500">{formatSeconds(entry.serviceDurationSeconds)}</span>
                <CheckCircle size={13} className="text-teal" />
              </div>
            ))}
          </div>

          {/* Today summary */}
          {stats && (
            <div className="grid grid-cols-3 gap-2 mt-4 pt-4 border-t border-ink-700">
              <MiniStat label="Avg Service" value={formatSeconds(Math.round(stats.averageServiceSeconds))} />
              <MiniStat label="Skipped"     value={stats.totalSkipped} />
              <MiniStat label="Counters"    value={dashboard.activeCounters} />
            </div>
          )}
        </div>
      )}
    </div>
  )
}

function StatCard({ label, value, accent }) {
  return (
    <div className={clsx('card text-center', accent && 'border-vivid/30')}>
      <p className={clsx('font-display font-700 text-2xl', accent ? 'text-vivid' : 'text-ink-50')}>{value}</p>
      <p className="stat-label">{label}</p>
    </div>
  )
}

function MiniStat({ label, value }) {
  return (
    <div className="text-center">
      <p className="font-display font-600 text-ink-200 text-base">{value}</p>
      <p className="text-[10px] text-ink-500 uppercase tracking-wider font-display">{label}</p>
    </div>
  )
}
