import { Link } from 'react-router-dom'
import { Zap, Clock, Brain, MapPin, TrendingDown, Bell } from 'lucide-react'
import { useAuth } from '../context/AuthContext'

export default function HomePage() {
  const { user, isAdmin } = useAuth()

  const features = [
    { icon: Zap,         title: 'Join Online',         desc: 'Skip the physical line. Join any queue from anywhere.' },
    { icon: Clock,       title: 'Smart Predictions',   desc: 'Real-time wait time based on actual service data, not guesses.' },
    { icon: TrendingDown,title: 'Best Time to Join',   desc: 'We compare current & future slots and recommend when to show up.' },
    { icon: MapPin,      title: 'Arrival Suggestions', desc: 'Get a suggested arrival time so you never wait idle at the venue.' },
    { icon: Bell,        title: 'Live Notifications',  desc: 'Get real-time alerts when your turn is approaching.' },
    { icon: Brain,       title: 'AI Queue Insights',   desc: 'Human-friendly AI summaries of queue patterns and peak hours.' },
  ]

  return (
    <div className="max-w-4xl mx-auto px-4 py-16 text-center">
      {/* Hero */}
      <div className="mb-16 animate-fade-in">
        <div className="inline-flex items-center gap-2 bg-ink-800 border border-ink-600 rounded-full px-4 py-1.5 text-sm text-ink-300 mb-6">
          <div className="live-dot" />
          Smart Queue Management
        </div>

        <h1 className="font-display font-800 text-5xl sm:text-6xl text-ink-50 leading-tight mb-4">
          Stop waiting.
          <br />
          <span className="text-vivid">Start living.</span>
        </h1>

        <p className="text-lg text-ink-400 max-w-xl mx-auto mb-8">
          Join service queues online, get smart arrival predictions, and let AI tell you
          when the queue is at its fastest.
        </p>

        <div className="flex items-center justify-center gap-3">
          {user ? (
            <Link to={isAdmin ? '/admin' : '/queues'} className="btn-primary px-8 py-3 text-base">
              {isAdmin ? 'Go to Dashboard' : 'Browse Queues'}
            </Link>
          ) : (
            <>
              <Link to="/register" className="btn-primary px-8 py-3 text-base">Get Started</Link>
              <Link to="/queues"   className="btn-ghost  px-8 py-3 text-base">View Queues</Link>
            </>
          )}
        </div>
      </div>

      {/* Token display demo */}
      <div className="card-glow max-w-sm mx-auto mb-16 text-left">
        <div className="flex items-center gap-2 mb-3">
          <div className="live-dot" />
          <span className="text-xs font-display font-600 text-ink-400 uppercase tracking-widest">City Bank · Live</span>
        </div>
        <p className="text-xs text-ink-500 mb-1 font-display uppercase tracking-widest">Your Token</p>
        <div className="font-mono text-6xl font-500 text-vivid mb-4">#042</div>
        <div className="grid grid-cols-3 gap-2 text-center text-xs mb-3">
          <div className="bg-ink-700/50 rounded-lg p-2">
            <p className="font-display font-700 text-ink-100 text-base">3</p>
            <p className="text-ink-500">Ahead</p>
          </div>
          <div className="bg-vivid/10 border border-vivid/20 rounded-lg p-2">
            <p className="font-display font-700 text-vivid text-base">9 min</p>
            <p className="text-ink-500">Wait</p>
          </div>
          <div className="bg-ink-700/50 rounded-lg p-2">
            <p className="font-display font-700 text-ink-100 text-base">3:12 PM</p>
            <p className="text-ink-500">Turn at</p>
          </div>
        </div>
        <div className="flex items-center gap-2 bg-teal/10 border border-teal/20 rounded-xl px-3 py-2 text-xs">
          <MapPin size={12} className="text-teal" />
          <span className="text-teal-light font-display font-500">Arrive by 3:09 PM</span>
        </div>
      </div>

      {/* Features grid */}
      <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4 text-left">
        {features.map(({ icon: Icon, title, desc }) => (
          <div key={title} className="card hover:border-ink-500 transition-colors">
            <div className="w-9 h-9 rounded-xl bg-vivid/10 flex items-center justify-center mb-3">
              <Icon size={17} className="text-vivid" />
            </div>
            <h3 className="font-display font-700 text-ink-100 mb-1">{title}</h3>
            <p className="text-sm text-ink-400">{desc}</p>
          </div>
        ))}
      </div>
    </div>
  )
}
