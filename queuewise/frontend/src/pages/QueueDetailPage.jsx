import { useState, useEffect, useCallback } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { MapPin, Users, Clock, Zap, ArrowLeft, Sparkles } from 'lucide-react'
import api from '../services/api'
import { useAuth } from '../context/AuthContext'
import BestTimeWidget from '../components/user/BestTimeWidget'
import { PageLoader } from '../components/shared/Loaders'
import { formatWait, statusBadge, statusLabel, getErrorMessage } from '../utils/helpers'
import { useQueueSocket } from '../hooks/useQueueSocket'
import toast from 'react-hot-toast'
import clsx from 'clsx'

export default function QueueDetailPage() {
  const { id }                = useParams()
  const navigate              = useNavigate()
  const { user }              = useAuth()
  const [queue, setQueue]     = useState(null)
  const [bestTime, setBestTime] = useState(null)
  const [insight, setInsight] = useState(null)
  const [loading, setLoading] = useState(true)
  const [joining, setJoining] = useState(false)

  const load = useCallback(async () => {
    try {
      const [qRes, btRes] = await Promise.all([
        api.get(`/queues/${id}`),
        api.get(`/queues/${id}/best-time`),
      ])
      setQueue(qRes.data)
      setBestTime(btRes.data)
    } catch (e) {
      toast.error(getErrorMessage(e))
      navigate('/queues')
    } finally {
      setLoading(false)
    }
  }, [id])

  useEffect(() => { load() }, [load])

  // Background fetch AI insight (non-blocking)
  useEffect(() => {
    api.get(`/queues/${id}/insights`)
      .then(r => setInsight(r.data))
      .catch(() => {}) // Silent fail
  }, [id])

  // Live queue updates
  useQueueSocket({
    queueId: id,
    onQueueUpdate: (update) => {
      setQueue(prev => prev ? {
        ...prev,
        status:          update.status        ?? prev.status,
        currentToken:    update.currentToken  ?? prev.currentToken,
        waitingCount:    update.waitingCount  ?? prev.waitingCount,
        estimatedWaitMinutes: update.estimatedWaitMinutes ?? prev.estimatedWaitMinutes,
        activeCounters:  update.activeCounters ?? prev.activeCounters,
      } : prev)
    }
  })

  const handleJoin = async () => {
    if (!user) { navigate('/login', { state: { from: `/queues/${id}` } }); return }
    setJoining(true)
    try {
      const { data } = await api.post(`/queues/${id}/join`)
      toast.success(`Joined! Your token is #${String(data.tokenNumber).padStart(3,'0')}`)
      navigate('/my-tokens')
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setJoining(false)
    }
  }

  if (loading) return <PageLoader />
  if (!queue)  return null

  const isOpen = queue.status === 'OPEN'

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      {/* Back */}
      <button onClick={() => navigate('/queues')} className="flex items-center gap-1.5 text-sm text-ink-400 hover:text-ink-100 mb-6 transition-colors">
        <ArrowLeft size={14} /> Back to queues
      </button>

      {/* Header card */}
      <div className="card-glow mb-5">
        <div className="flex items-start justify-between mb-3">
          <span className={statusBadge(queue.status)}>{statusLabel(queue.status)}</span>
          <div className="flex items-center gap-1 text-xs text-ink-500">
            <Zap size={11} className="text-teal" />
            {queue.activeCounters} counter{queue.activeCounters !== 1 ? 's' : ''}
          </div>
        </div>

        <h1 className="font-display font-800 text-2xl text-ink-50 mb-1">{queue.name}</h1>

        {queue.location && (
          <div className="flex items-center gap-1.5 text-sm text-ink-400 mb-3">
            <MapPin size={13} /> {queue.location}
          </div>
        )}

        {queue.description && (
          <p className="text-sm text-ink-400 mb-4">{queue.description}</p>
        )}

        {/* Live stats */}
        <div className="grid grid-cols-3 gap-3 mb-5">
          <StatCell value={queue.waitingCount}              label="Waiting"  />
          <StatCell value={formatWait(queue.estimatedWaitMinutes)} label="Est. Wait" accent />
          <StatCell value={`#${queue.currentToken}`}       label="Now Serving" />
        </div>

        {/* AI insight */}
        {insight && (
          <div className="flex items-start gap-2 bg-ink-700/50 border border-ink-600 rounded-xl px-4 py-3 mb-4">
            <Sparkles size={13} className="text-amber flex-shrink-0 mt-0.5" />
            <div>
              <p className="text-[10px] font-display font-600 text-amber uppercase tracking-wider mb-0.5">
                AI Queue Insight {insight.aiPowered ? '✦' : ''}
              </p>
              <p className="text-xs text-ink-300 leading-relaxed">{insight.insight}</p>
            </div>
          </div>
        )}

        {/* Join button */}
        <button
          onClick={handleJoin}
          disabled={!isOpen || joining}
          className={clsx(
            'w-full py-3.5 text-base btn',
            isOpen ? 'btn-primary' : 'bg-ink-700 text-ink-500 cursor-not-allowed'
          )}
        >
          {joining ? (
            <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
              <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="40" strokeDashoffset="10" opacity="0.3" />
              <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
            </svg>
          ) : null}
          {isOpen
            ? (user ? 'Join Queue' : 'Login to Join')
            : queue.status === 'PAUSED' ? 'Queue is Paused'
            : 'Queue is Closed'}
        </button>
      </div>

      {/* Best time widget */}
      {bestTime && <BestTimeWidget data={bestTime} />}
    </div>
  )
}

function StatCell({ value, label, accent }) {
  return (
    <div className={clsx('rounded-xl p-3 text-center', accent ? 'bg-vivid/10 border border-vivid/20' : 'bg-ink-700/50')}>
      <p className={clsx('font-display font-700 text-xl', accent ? 'text-vivid' : 'text-ink-100')}>{value}</p>
      <p className="text-[10px] text-ink-500 font-display uppercase tracking-wider mt-0.5">{label}</p>
    </div>
  )
}
