import { useState } from 'react'
import { Play, Pause, SkipForward, CheckCircle, PlayCircle, XCircle } from 'lucide-react'
import api from '../../services/api'
import toast from 'react-hot-toast'
import { getErrorMessage, statusLabel } from '../../utils/helpers'
import clsx from 'clsx'

export default function AdminControls({ queue, onUpdate }) {
  const [busy, setBusy] = useState(null)

  const action = async (label, fn) => {
    setBusy(label)
    try {
      await fn()
      toast.success(`${label} successful`)
      onUpdate?.()
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setBusy(null)
    }
  }

  const isPaused = queue.status === 'PAUSED'
  const isClosed = queue.status === 'CLOSED'

  return (
    <div className="card">
      <h3 className="font-display font-700 text-ink-100 mb-4">Queue Controls</h3>

      <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
        {/* Pause / Resume */}
        {isPaused ? (
          <ActionBtn
            icon={Play} label="Resume"
            busy={busy === 'Resume'}
            className="btn-teal"
            onClick={() => action('Resume', () => api.patch(`/admin/queues/${queue.queueId}/resume`))}
          />
        ) : (
          <ActionBtn
            icon={Pause} label="Pause"
            busy={busy === 'Pause'}
            className="btn-secondary"
            onClick={() => action('Pause', () => api.patch(`/admin/queues/${queue.queueId}/pause`))}
            disabled={isClosed}
          />
        )}

        {/* Call next */}
        <ActionBtn
          icon={SkipForward} label="Call Next"
          busy={busy === 'Call Next'}
          className="btn-primary"
          onClick={() => action('Call Next', () => api.patch(`/admin/queues/${queue.queueId}/call-next`))}
          disabled={isClosed || isPaused || queue.waitingCount === 0}
        />
      </div>

      {/* Waiting list with per-entry actions */}
      {queue.waitingList?.length > 0 && (
        <div className="mt-5">
          <p className="text-xs font-display font-600 text-ink-400 uppercase tracking-widest mb-3">
            Waiting List
          </p>
          <div className="space-y-2">
            {queue.waitingList.map(entry => (
              <EntryRow key={entry.id} entry={entry} busy={busy} onAction={action} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function EntryRow({ entry, busy, onAction }) {
  const isActive = entry.status === 'CALLED' || entry.status === 'IN_SERVICE'

  return (
    <div className={clsx(
      'flex items-center gap-3 px-3 py-2.5 rounded-xl border',
      isActive ? 'border-vivid/30 bg-vivid/5' : 'border-ink-700 bg-ink-800/50'
    )}>
      <span className="font-mono font-500 text-vivid w-10">
        #{String(entry.tokenNumber).padStart(3, '0')}
      </span>
      <div className="flex-1 min-w-0">
        <p className="text-sm font-display text-ink-200 truncate">{entry.userName}</p>
        <p className="text-xs text-ink-500">{statusLabel(entry.status)}</p>
      </div>
      <div className="flex gap-1">
        {entry.status === 'CALLED' && (
          <EntryActionBtn
            icon={PlayCircle} title="Start Service"
            busy={busy === `start-${entry.id}`}
            onClick={() => onAction(`start-${entry.id}`,
              () => api.patch(`/admin/queue-entries/${entry.id}/start`))}
          />
        )}
        {entry.status === 'IN_SERVICE' && (
          <EntryActionBtn
            icon={CheckCircle} title="Complete"
            busy={busy === `complete-${entry.id}`}
            className="text-teal"
            onClick={() => onAction(`complete-${entry.id}`,
              () => api.patch(`/admin/queue-entries/${entry.id}/complete`))}
          />
        )}
        {(entry.status === 'WAITING' || entry.status === 'CALLED') && (
          <EntryActionBtn
            icon={XCircle} title="Skip"
            busy={busy === `skip-${entry.id}`}
            className="text-red-500"
            onClick={() => onAction(`skip-${entry.id}`,
              () => api.patch(`/admin/queue-entries/${entry.id}/skip`))}
          />
        )}
      </div>
    </div>
  )
}

function ActionBtn({ icon: Icon, label, onClick, busy, className = 'btn-secondary', disabled }) {
  return (
    <button
      onClick={onClick}
      disabled={!!busy || disabled}
      className={clsx(className, 'btn w-full', (busy || disabled) && 'opacity-50 cursor-not-allowed')}
    >
      {busy ? (
        <svg className="animate-spin w-4 h-4" viewBox="0 0 24 24" fill="none">
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="40" strokeDashoffset="10" opacity="0.3" />
          <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
        </svg>
      ) : <Icon size={14} />}
      {label}
    </button>
  )
}

function EntryActionBtn({ icon: Icon, title, onClick, busy, className = 'text-ink-400' }) {
  return (
    <button
      onClick={onClick}
      disabled={!!busy}
      title={title}
      className={clsx('p-1.5 rounded-lg hover:bg-ink-700 transition-colors', className, busy && 'opacity-50')}
    >
      <Icon size={15} />
    </button>
  )
}
