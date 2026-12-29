import { Link } from 'react-router-dom'
import { MapPin, Users, Clock, ChevronRight, Zap } from 'lucide-react'
import { formatWait, statusBadge, statusLabel } from '../../utils/helpers'
import clsx from 'clsx'

export default function QueueCard({ queue }) {
  const { id, name, location, description, status, waitingCount, estimatedWaitMinutes, activeCounters } = queue

  return (
    <Link
      to={`/queues/${id}`}
      className="block card hover:border-ink-500 hover:bg-ink-750 transition-all duration-200 group"
    >
      {/* Header */}
      <div className="flex items-start justify-between mb-3">
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 mb-1">
            <span className={statusBadge(status)}>{statusLabel(status)}</span>
          </div>
          <h3 className="font-display font-700 text-ink-50 text-lg leading-tight truncate group-hover:text-vivid transition-colors">
            {name}
          </h3>
        </div>
        <ChevronRight size={18} className="text-ink-500 group-hover:text-vivid group-hover:translate-x-1 transition-all flex-shrink-0 mt-1" />
      </div>

      {/* Location */}
      {location && (
        <div className="flex items-center gap-1.5 text-ink-400 text-xs mb-3">
          <MapPin size={12} />
          <span className="truncate">{location}</span>
        </div>
      )}

      {/* Description */}
      {description && (
        <p className="text-sm text-ink-400 line-clamp-2 mb-4">{description}</p>
      )}

      {/* Stats row */}
      <div className="flex items-center gap-4 pt-3 border-t border-ink-700">
        <div className="flex items-center gap-1.5">
          <Users size={13} className="text-ink-500" />
          <span className="text-sm font-display font-600 text-ink-200">
            {waitingCount}
            <span className="font-400 text-ink-500 ml-1 text-xs">waiting</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5">
          <Clock size={13} className="text-ink-500" />
          <span className="text-sm font-display font-600 text-ink-200">
            {formatWait(estimatedWaitMinutes)}
            <span className="font-400 text-ink-500 ml-1 text-xs">est. wait</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 ml-auto">
          <Zap size={12} className="text-teal" />
          <span className="text-xs text-ink-400">{activeCounters} counter{activeCounters !== 1 ? 's' : ''}</span>
        </div>
      </div>
    </Link>
  )
}
