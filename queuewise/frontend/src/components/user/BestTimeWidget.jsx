import { TrendingDown, TrendingUp, Clock, CheckCircle } from 'lucide-react'
import { formatWait, hourLabel } from '../../utils/helpers'
import clsx from 'clsx'

export default function BestTimeWidget({ data }) {
  if (!data) return null

  const { joinNowWaitMinutes, recommendedWaitMinutes, recommendationReason,
          joinNowRecommended, upcomingSlots = [] } = data

  return (
    <div className="card">
      <div className="flex items-center gap-2 mb-4">
        <div className="w-7 h-7 rounded-lg bg-amber/20 flex items-center justify-center">
          <Clock size={14} className="text-amber" />
        </div>
        <h3 className="font-display font-700 text-ink-100">Best Time to Join</h3>
      </div>

      {/* Recommendation banner */}
      <div className={clsx(
        'flex items-start gap-3 rounded-xl p-4 mb-4',
        joinNowRecommended
          ? 'bg-teal/10 border border-teal/20'
          : 'bg-amber/10 border border-amber/20'
      )}>
        {joinNowRecommended
          ? <CheckCircle size={18} className="text-teal flex-shrink-0 mt-0.5" />
          : <TrendingDown size={18} className="text-amber flex-shrink-0 mt-0.5" />
        }
        <p className={clsx(
          'text-sm font-display font-500 leading-relaxed',
          joinNowRecommended ? 'text-teal-light' : 'text-amber-light'
        )}>
          {recommendationReason}
        </p>
      </div>

      {/* Current vs recommended */}
      <div className="grid grid-cols-2 gap-3 mb-4">
        <div className="bg-ink-700/50 rounded-xl p-3 text-center">
          <p className="text-xs text-ink-400 font-display uppercase tracking-wider mb-1">Join Now</p>
          <p className="font-display font-700 text-xl text-ink-100">{formatWait(joinNowWaitMinutes)}</p>
        </div>
        <div className={clsx(
          'rounded-xl p-3 text-center',
          joinNowRecommended ? 'bg-ink-700/50' : 'bg-amber/10 border border-amber/20'
        )}>
          <p className="text-xs text-ink-400 font-display uppercase tracking-wider mb-1">Best Slot</p>
          <p className={clsx(
            'font-display font-700 text-xl',
            joinNowRecommended ? 'text-ink-100' : 'text-amber'
          )}>
            {formatWait(recommendedWaitMinutes)}
          </p>
        </div>
      </div>

      {/* Upcoming slot chart */}
      {upcomingSlots.length > 0 && (
        <div>
          <p className="text-xs font-display font-600 text-ink-500 uppercase tracking-widest mb-2">
            Upcoming slots
          </p>
          <div className="space-y-1.5">
            {upcomingSlots.map(slot => (
              <SlotRow
                key={slot.hourSlot}
                slot={slot}
                maxWait={Math.max(...upcomingSlots.map(s => s.estimatedWaitMinutes), joinNowWaitMinutes)}
              />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}

function SlotRow({ slot, maxWait }) {
  const pct = maxWait > 0 ? (slot.estimatedWaitMinutes / maxWait) * 100 : 0

  return (
    <div className={clsx(
      'flex items-center gap-3 px-3 py-2 rounded-lg',
      slot.isBest ? 'bg-amber/10 border border-amber/20' : 'bg-ink-800'
    )}>
      <span className="text-xs font-mono w-14 text-ink-400">{slot.label}</span>
      <div className="flex-1 bg-ink-700 rounded-full h-1.5 overflow-hidden">
        <div
          className={clsx('h-full rounded-full transition-all', slot.isBest ? 'bg-amber' : 'bg-ink-500')}
          style={{ width: `${pct}%` }}
        />
      </div>
      <span className={clsx('text-xs font-display font-600 w-12 text-right',
        slot.isBest ? 'text-amber' : 'text-ink-400')}>
        {formatWait(slot.estimatedWaitMinutes)}
        {slot.isBest && ' ★'}
      </span>
    </div>
  )
}
