import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeft } from 'lucide-react'
import api from '../services/api'
import toast from 'react-hot-toast'
import { getErrorMessage } from '../utils/helpers'

export default function CreateQueuePage() {
  const navigate = useNavigate()
  const [form, setForm] = useState({
    name: '', location: '', description: '', activeCounters: 1
  })
  const [loading, setLoading] = useState(false)

  const set = (k) => (e) => setForm(p => ({ ...p, [k]: e.target.value }))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true)
    try {
      await api.post('/admin/queues', { ...form, activeCounters: Number(form.activeCounters) })
      toast.success('Queue created!')
      navigate('/admin')
    } catch (e) {
      toast.error(getErrorMessage(e))
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="max-w-lg mx-auto px-4 py-8">
      <button onClick={() => navigate('/admin')} className="flex items-center gap-1.5 text-sm text-ink-400 hover:text-ink-100 mb-6 transition-colors">
        <ArrowLeft size={14} /> Back to dashboard
      </button>

      <h1 className="font-display font-800 text-2xl text-ink-50 mb-6">Create New Queue</h1>

      <div className="card-glow">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Queue Name *</label>
            <input required value={form.name} onChange={set('name')} className="input" placeholder="e.g. City Bank Token Service" />
          </div>
          <div>
            <label className="label">Location</label>
            <input value={form.location} onChange={set('location')} className="input" placeholder="e.g. Ground Floor, Block A" />
          </div>
          <div>
            <label className="label">Description</label>
            <textarea value={form.description} onChange={set('description')} className="input resize-none" rows={3} placeholder="Brief description of services offered…" />
          </div>
          <div>
            <label className="label">Active Counters</label>
            <input type="number" min={1} max={50} value={form.activeCounters} onChange={set('activeCounters')} className="input" />
            <p className="text-xs text-ink-500 mt-1">More counters = faster service per token</p>
          </div>
          <button type="submit" disabled={loading} className="btn-primary w-full py-3 text-base mt-2">
            {loading ? 'Creating…' : 'Create Queue'}
          </button>
        </form>
      </div>
    </div>
  )
}
