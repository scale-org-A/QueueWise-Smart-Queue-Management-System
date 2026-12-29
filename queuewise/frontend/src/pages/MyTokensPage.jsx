import { useState, useEffect, useCallback } from 'react'
import { Ticket } from 'lucide-react'
import api from '../services/api'
import TokenStatusCard from '../components/user/TokenStatusCard'
import { PageLoader, EmptyState } from '../components/shared/Loaders'
import { getErrorMessage } from '../utils/helpers'
import { Link } from 'react-router-dom'
import toast from 'react-hot-toast'

export default function MyTokensPage() {
  const [entries, setEntries] = useState([])
  const [loading, setLoading] = useState(true)

  const load = useCallback(async () => {
    try {
      // Fetch all user's active entries
      const { data: user } = await api.get('/auth/me')
      // Use queue entry status endpoint for each active entry
      // For now we'll get all queues and check entries (simplified)
      const { data: queues } = await api.get('/queues')

      const entryPromises = queues.map(q =>
        api.get(`/queues/entries/my?queueId=${q.id}`).catch(() => null)
      )

      // Simplified: fetch current user's entries via a dedicated endpoint
      // We'll use a local state approach since the backend returns entry on join
      const stored = JSON.parse(localStorage.getItem('qw_entries') || '[]')
      const live = await Promise.all(
        stored.map(async (e) => {
          try {
            const { data } = await api.get(`/queues/entries/${e.entryId}/status`)
            return data
          } catch {
            return null
          }
        })
      )
      setEntries(live.filter(Boolean))
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    // Listen for new entries stored by QueueDetailPage join action
    load()
    const handler = () => load()
    window.addEventListener('entry-joined', handler)
    return () => window.removeEventListener('entry-joined', handler)
  }, [load])

  const handleRefresh = async (entryId) => {
    try {
      const { data } = await api.get(`/queues/entries/${entryId}/status`)
      setEntries(prev => prev.map(e => e.entryId === entryId ? data : e))
    } catch (e) {
      toast.error(getErrorMessage(e))
    }
  }

  if (loading) return <PageLoader />

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="mb-6">
        <h1 className="font-display font-800 text-2xl text-ink-50">My Tokens</h1>
        <p className="text-sm text-ink-400 mt-0.5">Your active and recent queue positions</p>
      </div>

      {entries.length === 0 ? (
        <EmptyState
          icon={Ticket}
          title="No active tokens"
          subtitle="Join a queue to see your token status here"
          action={
            <Link to="/queues" className="btn-primary mt-2">
              Browse Queues
            </Link>
          }
        />
      ) : (
        <div className="space-y-4">
          {entries.map(entry => (
            <TokenStatusCard
              key={entry.entryId}
              entry={entry}
              onRefresh={() => handleRefresh(entry.entryId)}
            />
          ))}
        </div>
      )}
    </div>
  )
}
