'use client'
import { useState, useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { motion } from 'framer-motion'
import { Users, UserPlus, Shield, AlertTriangle } from 'lucide-react'
import { useAuth } from '@/contexts/AuthContext'
import { getSupabase } from '@/lib/supabase'
import { formatRelativeTime } from '@/lib/utils'

interface TeamMember {
  id: string
  full_name: string | null
  role: 'admin' | 'editor'
  created_at: string
}

export default function AdminPage() {
  const { role } = useAuth()
  const router = useRouter()
  const [members, setMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [inviteEmail, setInviteEmail] = useState('')
  const [inviteRole, setInviteRole] = useState<'admin' | 'editor'>('editor')
  const [invitePassword, setInvitePassword] = useState('')
  const [inviteFullName, setInviteFullName] = useState('')
  const [creating, setCreating] = useState(false)
  const [error, setError] = useState('')
  const [success, setSuccess] = useState('')

  useEffect(() => {
    if (role !== null && role !== 'admin') {
      router.push('/app')
    } else if (role === 'admin') {
      fetchMembers()
    }
  }, [role, router])

  async function fetchMembers() {
    const supabase = getSupabase()
    const { data } = await supabase.from('user_roles').select('user_id, role')
    if (!data) { setLoading(false); return }

    const list: TeamMember[] = []
    for (const row of data) {
      const { data: profile } = await supabase
        .from('profiles')
        .select('full_name, created_at')
        .eq('id', row.user_id)
        .single()
      list.push({
        id: row.user_id,
        full_name: profile?.full_name ?? null,
        role: row.role as 'admin' | 'editor',
        created_at: profile?.created_at ?? new Date().toISOString(),
      })
    }
    setMembers(list)
    setLoading(false)
  }

  async function createAccount(e: React.FormEvent) {
    e.preventDefault()
    setCreating(true)
    setError('')
    setSuccess('')
    try {
      const supabase = getSupabase()
      const { data: { session } } = await supabase.auth.getSession()
      const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL
      const res = await fetch(`${supabaseUrl}/functions/v1/ai-assistant`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session?.access_token}`,
        },
        body: JSON.stringify({
          feature: 'admin_create_user',
          email: inviteEmail,
          password: invitePassword,
          full_name: inviteFullName,
          role: inviteRole,
        }),
      })
      if (!res.ok) throw new Error(await res.text())
      setSuccess(`Account created for ${inviteEmail}`)
      setInviteEmail(''); setInvitePassword(''); setInviteFullName('')
      fetchMembers()
    } catch (err) {
      setError((err as Error).message)
    } finally {
      setCreating(false)
    }
  }

  if (role !== 'admin') return null

  return (
    <div className="max-w-4xl mx-auto px-6 py-8 space-y-8">
      <div className="flex items-center gap-3">
        <div className="w-10 h-10 rounded-xl flex items-center justify-center" style={{ background: 'oklch(0.72 0.18 230 / 0.15)' }}>
          <Shield className="w-5 h-5" style={{ color: 'var(--color-info)' }} />
        </div>
        <div>
          <h1 className="text-2xl font-bold font-display" style={{ color: 'var(--color-fg)' }}>Admin Panel</h1>
          <p className="text-sm" style={{ color: 'var(--color-fg-muted)' }}>Manage team accounts and roles</p>
        </div>
      </div>

      {/* Create Account */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-xl p-6"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
      >
        <h2 className="text-base font-semibold font-display flex items-center gap-2 mb-4" style={{ color: 'var(--color-fg)' }}>
          <UserPlus className="w-4 h-4" style={{ color: 'var(--color-accent)' }} />
          Create Account
        </h2>
        <form onSubmit={createAccount} className="grid grid-cols-2 gap-4">
          {[
            { label: 'Full Name', value: inviteFullName, setter: setInviteFullName, type: 'text', placeholder: 'Alex Editor' },
            { label: 'Email', value: inviteEmail, setter: setInviteEmail, type: 'email', placeholder: 'editor@agedits.com' },
            { label: 'Password', value: invitePassword, setter: setInvitePassword, type: 'password', placeholder: 'Min 8 characters' },
          ].map((f) => (
            <div key={f.label}>
              <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-fg-muted)' }}>{f.label}</label>
              <input
                type={f.type}
                required
                minLength={f.type === 'password' ? 8 : undefined}
                value={f.value}
                onChange={(e) => f.setter(e.target.value)}
                placeholder={f.placeholder}
                className="w-full rounded-lg px-3.5 py-2.5 text-sm"
                style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', color: 'var(--color-fg)', outline: 'none' }}
              />
            </div>
          ))}
          <div>
            <label className="block text-xs font-medium mb-1.5" style={{ color: 'var(--color-fg-muted)' }}>Role</label>
            <select
              value={inviteRole}
              onChange={(e) => setInviteRole(e.target.value as 'admin' | 'editor')}
              className="w-full rounded-lg px-3.5 py-2.5 text-sm"
              style={{ background: 'var(--color-surface-2)', border: '1px solid var(--color-border)', color: 'var(--color-fg)', outline: 'none' }}
            >
              <option value="editor">Editor</option>
              <option value="admin">Admin</option>
            </select>
          </div>

          {error && (
            <div className="col-span-2 flex items-center gap-2 text-sm rounded-lg px-3.5 py-2.5" style={{ background: 'oklch(0.65 0.22 25 / 0.1)', color: 'var(--color-error)', border: '1px solid oklch(0.65 0.22 25 / 0.3)' }}>
              <AlertTriangle className="w-4 h-4 flex-shrink-0" />{error}
            </div>
          )}
          {success && (
            <div className="col-span-2 text-sm rounded-lg px-3.5 py-2.5" style={{ background: 'oklch(0.78 0.17 155 / 0.1)', color: 'var(--color-success)', border: '1px solid oklch(0.78 0.17 155 / 0.3)' }}>
              ✓ {success}
            </div>
          )}

          <div className="col-span-2 flex justify-end">
            <button
              type="submit"
              disabled={creating}
              className="flex items-center gap-2 px-5 py-2.5 rounded-lg text-sm font-semibold font-display"
              style={{ background: 'var(--color-accent)', color: 'oklch(0.12 0.01 270)', cursor: creating ? 'not-allowed' : 'pointer', opacity: creating ? 0.7 : 1 }}
            >
              <UserPlus className="w-4 h-4" />
              {creating ? 'Creating…' : 'Create Account'}
            </button>
          </div>
        </form>
      </motion.div>

      {/* Team list */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="rounded-xl overflow-hidden"
        style={{ background: 'var(--color-surface)', border: '1px solid var(--color-border)' }}
      >
        <div className="flex items-center gap-2 px-5 py-4" style={{ borderBottom: '1px solid var(--color-border)' }}>
          <Users className="w-4 h-4" style={{ color: 'var(--color-fg-muted)' }} />
          <h2 className="text-base font-semibold font-display" style={{ color: 'var(--color-fg)' }}>
            Team Members ({members.length})
          </h2>
        </div>
        {loading ? (
          <div className="p-8 text-center" style={{ color: 'var(--color-muted)' }}>Loading…</div>
        ) : members.length === 0 ? (
          <div className="p-8 text-center" style={{ color: 'var(--color-muted)' }}>No team members yet.</div>
        ) : (
          members.map((m, i) => (
            <div
              key={m.id}
              className="flex items-center justify-between px-5 py-4"
              style={{ borderBottom: i < members.length - 1 ? '1px solid var(--color-border)' : 'none' }}
            >
              <div>
                <p className="text-sm font-medium" style={{ color: 'var(--color-fg)' }}>{m.full_name ?? 'Unknown'}</p>
                <p className="text-xs" style={{ color: 'var(--color-muted)' }}>Joined {formatRelativeTime(m.created_at)}</p>
              </div>
              <span
                className="text-xs px-2.5 py-1 rounded-full font-medium"
                style={m.role === 'admin'
                  ? { background: 'oklch(0.72 0.18 230 / 0.15)', color: 'var(--color-info)' }
                  : { background: 'var(--color-accent-subtle)', color: 'var(--color-accent)' }}
              >
                {m.role}
              </span>
            </div>
          ))
        )}
      </motion.div>
    </div>
  )
}
