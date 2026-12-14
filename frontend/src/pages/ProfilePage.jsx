import { CalendarDays, HardDrive, Mail, ShieldCheck, UserRound } from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useAuth } from '../context/AuthContext'
import { apiRequest } from '../services/api'
import { formatBytes, formatDate } from '../utils/format'

export default function ProfilePage() {
  const { token } = useAuth()
  const [profile, setProfile] = useState(null)

  useEffect(() => {
    apiRequest('/profile', { token })
      .then(setProfile)
      .catch((error) => toast.error(error.message))
  }, [token])

  if (!profile) return <div className="grid min-h-96 place-items-center text-slate-500">Loading profile...</div>

  return (
    <div>
      <p className="text-sm font-semibold text-indigo-600">ACCOUNT</p><h1 className="mt-1 text-3xl font-bold">Profile & storage</h1>
      <div className="mt-8 grid gap-5 xl:grid-cols-[0.7fr_1.3fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6 text-center">
          <div className="mx-auto grid h-24 w-24 place-items-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-500 text-3xl font-bold text-white">{(profile.name || profile.email || 'U')[0].toUpperCase()}</div>
          <h2 className="mt-5 text-xl font-bold">{profile.name}</h2><p className="text-slate-500">{profile.email}</p>
          <div className="mt-6 flex items-center justify-center gap-2 rounded-xl bg-emerald-50 px-3 py-2 text-sm font-semibold text-emerald-700"><ShieldCheck size={18} /> Cognito authenticated</div>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold">Account details</h2>
          <div className="mt-5 grid gap-4 sm:grid-cols-2">
            {[
              [UserRound, 'Display name', profile.name],
              [Mail, 'Email', profile.email],
              [CalendarDays, 'Account created', formatDate(profile.createdAt)],
              [HardDrive, 'Storage quota', formatBytes(profile.quotaBytes)],
            ].map(([Icon, label, value]) => (
              <div key={label} className="rounded-xl bg-slate-50 p-4"><div className="flex items-center gap-2 text-sm text-slate-500"><Icon size={17} /> {label}</div><p className="mt-2 font-semibold">{value}</p></div>
            ))}
          </div>
          <div className="mt-5 rounded-xl border border-indigo-100 bg-indigo-50 p-5">
            <div className="flex justify-between text-sm"><span className="font-semibold">Storage used</span><span>{formatBytes(profile.storageUsed)} / {formatBytes(profile.quotaBytes)}</span></div>
            <div className="mt-3 h-3 rounded-full bg-white"><div className="h-full rounded-full bg-indigo-600" style={{ width: `${Math.min(100, (profile.storageUsed / profile.quotaBytes) * 100)}%` }} /></div>
            <p className="mt-3 text-sm text-slate-500">{profile.totalFiles} active files in your account.</p>
          </div>
        </section>
      </div>
    </div>
  )
}
