import { useState, useEffect, useCallback } from 'react'
import { Clock, Navigation, Sparkles, Users, RefreshCw, Bell } from 'lucide-react'
import { formatWait, formatTime, statusBadge, statusLabel } from '../../utils/helpers'
import { useQueueSocket } from '../../hooks/useQueueSocket'
import { Spinner } from '../shared/Loaders'
import clsx from 'clsx'

export default function TokenStatusCard({ entry: initialEntry, onRefresh }) {
  const [entry, setEntry] = useState(initialEntry)
  const [pulse, setPulse]  = useState(false)

  // Flash the card when live data arrives
  const triggerPulse = () => {
    setPulse(true)
    setTimeout(() => setPulse(false), 600)
  }

  // Handle incoming WebSocket token updates
  const handleTokenUpdate = useCallback((update) => {
    if (update.entryId === entry.entryId) {
      setEntry(prev => ({
        ...prev,
        peopleAhead:        update.peopleAhead ?? prev.peopleAhead,
        estimatedWaitMinutes: update.estimatedWaitMinutes ?? prev.estimatedWaitMinutes,
        expectedTurnTime:   update.expectedTurnTime  ?? prev.expectedTurnTime,
        suggestedArrivalTime: update.suggestedArrivalTime ?? prev.suggestedArrivalTime,
        status:             update.status ?? prev.status,
      }))
      triggerPulse()
    }
  }, [entry.entryId])

  useQueueSocket({
    queueId: entry.queueId,
    onTokenUpdate: handleTokenUpdate,
  })

  // Sync prop changes
  useEffect(() => setEntry(initialEntry), [initialEntry])

  const { tokenNumber, queueName, status, peopleAhead,
          estimatedWaitMinutes, expectedTurnTime,
          suggestedArrivalTime, aiInsight } = entry

  const isCalled    = status === 'CALLED'
  const isInService = status === 'IN_SERVICE'
  const isDone      = status === 'COMPLETED' || status === 'SKIPPED'

  return (
    <div className={clsx(
      'rounded-2xl border transition-all duration-300 overflow-hidden',
      pulse && 'border-vivid shadow-lg shadow-vivid/20',
      isCalled   && 'border-vivid bg-vivid/5',
      isInService && 'border-teal bg-teal/5',
      isDone     && 'border-ink-600 bg-ink-800 opacity-70',
      !isCalled && !isInService && !isDone && 'border-ink-600 bg-ink-800',
    )}>

      {/* Called alert banner */}
      {isCalled && (
        <div className="bg-vivid px-4 py-2 flex items-center gap-2">
          <Bell size={14} className="text-white animate-bounce" />
          <span className="text-white text-sm font-display font-700">
            Your turn! Please proceed to the counter.
          </span>
        </div>
      )}

      <div className="p-6">
        {/* Queue name + live indicator */}
        <div className="flex items-center justify-between mb-5">
          <div>
            <p className="text-xs font-display font-600 text-ink-400 uppercase tracking-widest mb-0.5">
              {queueName}
            </p>
            <div className="flex items-center gap-2">
              <span className={statusBadge(status)}>{statusLabel(status)}</span>
              {!isDone && <div className="live-dot" />}
            </div>
          </div>
          <button
            onClick={onRefresh}
            className="p-2 rounded-xl bg-ink-700 hover:bg-ink-600 text-ink-400 hover:text-ink-100 transition-all"
            title="Refresh"
          >
            <RefreshCw size={14} />
          </button>
        </div>

        {/* Token number — hero element */}
        <div className="text-center py-4 mb-5">
          <p className="text-xs font-display font-600 text-ink-400 uppercase tracking-widest mb-1">
            Your Token
          </p>
          <div className={clsx(
            'font-mono font-500 leading-none transition-all',
            isCalled ? 'text-7xl text-vivid' : 'text-6xl text-ink-50'
          )}>
            #{String(tokenNumber).padStart(3, '0')}
          </div>
        </div>

        {/* Stats grid */}
        {!isDone && (
          <div className="grid grid-cols-3 gap-3 mb-5">
            <StatBox
              icon={Users}
              value={peopleAhead}
              label="Ahead"
              accent={peopleAhead <= 2}
            />
            <StatBox
              icon={Clock}
              value={formatWait(estimatedWaitMinutes)}
              label="Est. Wait"
            />
            <StatBox
              icon={Clock}
              value={formatTime(expectedTurnTime)}
              label="Turn At"
              accent={isCalled}
            />
          </div>
        )}

        {/* Suggested arrival */}
        {suggestedArrivalTime && !isDone && (
          <div className="flex items-center gap-2 bg-teal/10 border border-teal/20 rounded-xl px-4 py-2.5 mb-4">
            <Navigation size={14} className="text-teal flex-shrink-0" />
            <div>
              <p className="text-xs text-ink-400 font-display">Suggested arrival</p>
              <p className="text-sm font-display font-700 text-teal">
                {formatTime(suggestedArrivalTime)}
              </p>
            </div>
          </div>
        )}

        {/* AI Insight */}
        {aiInsight && !isDone && (
          <div className="flex items-start gap-2 bg-ink-700/50 border border-ink-600 rounded-xl px-4 py-3">
            <Sparkles size={14} className="text-amber flex-shrink-0 mt-0.5" />
            <p className="text-xs text-ink-300 leading-relaxed">{aiInsight}</p>
          </div>
        )}

        {/* Done state */}
        {isDone && (
          <div className="text-center py-2">
            <p className="text-ink-400 text-sm">
              {status === 'COMPLETED' ? '✅ Service completed. Thank you!' : '⏭ This token was skipped.'}
            </p>
          </div>
        )}
      </div>
    </div>
  )
}

function StatBox({ icon: Icon, value, label, accent }) {
  return (
    <div className={clsx(
      'rounded-xl p-3 text-center',
      accent ? 'bg-vivid/10 border border-vivid/20' : 'bg-ink-700/50 border border-ink-700'
    )}>
      <Icon size={12} className={clsx('mx-auto mb-1', accent ? 'text-vivid' : 'text-ink-500')} />
      <p className={clsx('font-display font-700 text-base', accent ? 'text-vivid' : 'text-ink-100')}>
        {value}
      </p>
      <p className="text-[10px] text-ink-500 font-display uppercase tracking-wider mt-0.5">{label}</p>
    </div>
  )
}
