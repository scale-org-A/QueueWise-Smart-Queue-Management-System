import { useState } from 'react'
import { Link, useNavigate, useLocation } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import toast from 'react-hot-toast'
import { getErrorMessage } from '../utils/helpers'
import { Zap, Mail, Lock, ArrowRight } from 'lucide-react'

export default function LoginPage() {
  const [form, setForm]     = useState({ email: '', password: '' })
  const [loading, setLoading] = useState(false)
  const { login, isAdmin }  = useAuth()
  const navigate            = useNavigate()
  const location            = useLocation()
  const from                = location.state?.from || '/'

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      const user = await login(form.email, form.password)
      toast.success(`Welcome back, ${user.name}!`)
      navigate(user.role === 'ADMIN' ? '/admin' : '/queues', { replace: true })
    } catch (err) {
      toast.error(getErrorMessage(err))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center px-4">
      {/* Background decoration */}
      <div className="absolute inset-0 overflow-hidden pointer-events-none">
        <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-vivid/5 rounded-full blur-3xl" />
        <div className="absolute bottom-1/4 right-1/4 w-64 h-64 bg-teal/5 rounded-full blur-3xl" />
      </div>

      <div className="w-full max-w-md relative animate-fade-in">
        {/* Logo */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center justify-center w-14 h-14 rounded-2xl bg-vivid mb-4">
            <Zap size={24} className="text-white" />
          </div>
          <h1 className="font-display font-800 text-3xl text-ink-50 mb-1">Welcome back</h1>
          <p className="text-ink-400 text-sm">Sign in to your QueueWise account</p>
        </div>

        <div className="card-glow">
          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="label">Email</label>
              <div className="relative">
                <Mail size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500 pointer-events-none" />
                <input
                  type="email" required
                  value={form.email}
                  onChange={e => setForm(p => ({ ...p, email: e.target.value }))}
                  className="input pl-10"
                  placeholder="you@example.com"
                />
              </div>
            </div>

            <div>
              <label className="label">Password</label>
              <div className="relative">
                <Lock size={15} className="absolute left-3.5 top-1/2 -translate-y-1/2 text-ink-500 pointer-events-none" />
                <input
                  type="password" required
                  value={form.password}
                  onChange={e => setForm(p => ({ ...p, password: e.target.value }))}
                  className="input pl-10"
                  placeholder="••••••••"
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="btn-primary w-full py-3 mt-2 text-base"
            >
              {loading ? (
                <svg className="animate-spin w-5 h-5" viewBox="0 0 24 24" fill="none">
                  <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeDasharray="40" strokeDashoffset="10" opacity="0.3" />
                  <path d="M12 2a10 10 0 0 1 10 10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
                </svg>
              ) : (
                <>Sign in <ArrowRight size={16} /></>
              )}
            </button>
          </form>

          <p className="text-center text-sm text-ink-400 mt-5">
            Don't have an account?{' '}
            <Link to="/register" className="text-vivid hover:text-vivid-light font-display font-600">
              Register
            </Link>
          </p>

          {/* Demo credentials */}
          <div className="mt-5 pt-4 border-t border-ink-700">
            <p className="text-xs text-ink-500 text-center mb-2 font-display">Demo credentials</p>
            <div className="grid grid-cols-2 gap-2">
              <DemoBtn label="User" email="john@example.com" pass="user123" setForm={setForm} />
              <DemoBtn label="Admin" email="admin@queuewise.com" pass="admin123" setForm={setForm} />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

function DemoBtn({ label, email, pass, setForm }) {
  return (
    <button
      type="button"
      onClick={() => setForm({ email, password: pass })}
      className="btn-ghost py-1.5 text-xs w-full"
    >
      {label} demo
    </button>
  )
}
