import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { getErrorMessage } from '../utils/helpers'
import { Zap, User, Mail, Lock, ArrowRight } from 'lucide-react'

export default function RegisterPage() {
  const [form, setForm]      = useState({ name: '', email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const { register }         = useAuth()
  const navigate             = useNavigate()

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (form.password.length < 6) { toast.error('Password must be at least 6 characters'); return }
    setLoading(true)
    try {
      const user = await register(form.name, form.email, form.password)
      toast.success(`Account created! Welcome, ${user.name}!`)
      navigate('/queues', { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }))

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 right-1/4 w-80 h-80 bg-teal/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/3 left-1/4 w-64 h-64 bg-vivid/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative animate-fade-in">
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-teal mb-4">
            <Zap size={24} className="text-white" />
          </div>
          <h1 className="font-display font-800 text-3xl text-ink-50 mb-1">Create account</h1>
          <p className="text-ink-400 text-sm">Join QueueWise — skip the physical line</p>
        </div>

        <div className="card-glow">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Full Name</label>
              <div className="relative">
                <User size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500 pointer-events-none" />
                <input
                  type="text" required minLength={2}
                  value={form.name} onChange={set('name')}
                  className="input pl-10" placeholder="Your name"
                />
              </div>
            </div>

            <div>
              <label className="label">Email</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500 pointer-events-none" />
                <input
                  type="email" required
                  value={form.email} onChange={set('email')}
                  className="input pl-10" placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500 pointer-events-none" />
                <input
                  type="password" required minLength={6}
                  value={form.password} onChange={set('password')}
                  className="input pl-10" placeholder="At least 6 characters"
                />
              </div>
            </div>

            <button
              type="submit" disabled={loading}
              className="btn-teal w-full py-3 mt-2 text-base"
            >
              {loading ? (
                <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="40" strokeDashoffset="10" opacity="0.3" />
                  <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              ) : <>Create account <ArrowRight size={16} /></>}
            </button>
          </form>

          <p className="text-center text-sm text-ink-400 mt-5">
            Already have an account?{' '}
            <Link to="/login" className="text-vivid hover:text-vivid-light font-display font-600">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  )
}
