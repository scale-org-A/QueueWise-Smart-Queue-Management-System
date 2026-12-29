import { useState, useEffect } from 'react'
import { Search, RefreshCw, List } from 'lucide-react'
import api from '../services/api'
import QueueCard from '../components/user/QueueCard'
import { SkeletonCard, EmptyState } from '../components/shared/Loaders'
import { getErrorMessage } from '../utils/helpers'
import { useQueueSocket } from '../hooks/useQueueSocket'
import toast from 'react-hot-toast'

export default function QueuesPage() {
  const [queues, setQueues]   = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch]   = useState('')

  const load = async () => {
    try {
      const { data } = await api.get('/queues')
      setQueues(data)
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [])

  // Refresh queue list on any queue-level WebSocket event
  useQueueSocket({
    queueId: null,
    onQueueUpdate: () => load(),
  })

  const filtered = queues.filter(q =>
    q.name.toLowerCase().includes(search.toLowerCase()) ||
    q.location?.toLowerCase().includes(search.toLowerCase())
  )

  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="font-display font-800 text-2xl text-ink-50">Available Queues</h1>
          <p className="text-sm text-ink-400 mt-0.5">Join any queue online — no physical waiting required</p>
        </div>
        <button onClick={load} className="btn-ghost p-2" title="Refresh">
          <RefreshCw size={16} />
        </button>
      </div>

      {/* Search */}
      <div className="relative mb-6">
        <Search size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500 pointer-events-none" />
        <input
          className="input pl-10 py-2.5"
          placeholder="Search queues by name or location…"
          value={search}
          onChange={e => setSearch(e.target.value)}
        />
      </div>

      {/* Stats bar */}
      {!loading && (
        <div className="flex items-center gap-4 mb-6 text-sm text-ink-400">
          <div className="flex items-center gap-1.5">
            <div className="live-dot" />
            <span>{queues.filter(q => q.status === 'OPEN').length} open queues</span>
          </div>
          <span className="text-ink-600">•</span>
          <span>{queues.reduce((s, q) => s + q.waitingCount, 0)} people waiting now</span>
        </div>
      )}

      {/* Grid */}
      {loading ? (
        <div className="grid sm:grid-cols-2 gap-4">
          {[1,2,3,4].map(i => <SkeletonCard key={i} />)}
        </div>
      ) : filtered.length === 0 ? (
        <EmptyState
          icon={List}
          title={search ? 'No queues match your search' : 'No queues available'}
          subtitle={search ? 'Try a different keyword' : 'Check back later'}
        />
      ) : (
        <div className="grid sm:grid-cols-2 gap-4">
          {filtered.map(q => (
            <div key={q.id} className="animate-slide-up">
              <QueueCard queue={q} />
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
