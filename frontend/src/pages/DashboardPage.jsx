import {
  Archive,
  FileText,
  Folder,
  HardDrive,
  Image,
  RefreshCw,
  TrendingUp,
} from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import EmptyState from '../components/EmptyState'
import { useAuth } from '../context/AuthContext'
import { apiRequest } from '../services/api'
import { formatBytes, formatDate } from '../utils/format'

export default function DashboardPage() {
  const { token } = useAuth()
  const [data, setData] = useState(null)
  const [loading, setLoading] = useState(true)

  const load = async () => {
    setLoading(true)
    try {
      setData(await apiRequest('/dashboard', { token }))
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [token])

  if (loading) return <div className="grid min-h-96 place-items-center text-slate-500">Loading dashboard...</div>
  if (!data) return <EmptyState title="Dashboard unavailable" message="Check the API configuration and try again." />

  const quotaPercent = Math.min(100, Math.round((data.storageUsed / data.quotaBytes) * 100))
  const typeColors = ['bg-indigo-500', 'bg-violet-500', 'bg-cyan-500', 'bg-amber-500', 'bg-rose-500']

  return (
    <div>
      <div className="flex items-end justify-between">
        <div>
          <p className="text-sm font-semibold text-indigo-600">OVERVIEW</p>
          <h1 className="mt-1 text-3xl font-bold">Good to see you, {data.profile?.name || 'there'}.</h1>
          <p className="mt-2 text-slate-500">Your cloud storage at a glance.</p>
        </div>
        <button onClick={load} className="rounded-xl border border-slate-200 bg-white p-3 text-slate-500 hover:text-indigo-600">
          <RefreshCw size={19} />
        </button>
      </div>
      <div className="mt-8 grid gap-5 md:grid-cols-2 xl:grid-cols-4">
        {[
          ['Total files', data.totalFiles, HardDrive, 'text-indigo-600', 'bg-indigo-50'],
          ['Folders', data.totalFolders, Folder, 'text-violet-600', 'bg-violet-50'],
          ['Storage used', formatBytes(data.storageUsed), Archive, 'text-cyan-600', 'bg-cyan-50'],
          ['Available', formatBytes(data.availableBytes), TrendingUp, 'text-emerald-600', 'bg-emerald-50'],
        ].map(([label, value, Icon, color, bg]) => (
          <div key={label} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
            <div className={`grid h-11 w-11 place-items-center rounded-xl ${bg} ${color}`}><Icon size={21} /></div>
            <p className="mt-5 text-sm font-medium text-slate-500">{label}</p>
            <p className="mt-1 text-2xl font-bold">{value}</p>
          </div>
        ))}
      </div>
      <div className="mt-5 grid gap-5 xl:grid-cols-[1.4fr_0.6fr]">
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold">Storage usage</h2>
          <div className="mt-6 flex items-end justify-between">
            <div><span className="text-3xl font-bold">{formatBytes(data.storageUsed)}</span><span className="text-slate-500"> / {formatBytes(data.quotaBytes)}</span></div>
            <span className="font-semibold text-indigo-600">{quotaPercent}%</span>
          </div>
          <div className="mt-4 h-3 overflow-hidden rounded-full bg-slate-100">
            <div className="h-full rounded-full bg-gradient-to-r from-indigo-600 to-violet-500" style={{ width: `${quotaPercent}%` }} />
          </div>
          <p className="mt-3 text-sm text-slate-500">{formatBytes(data.availableBytes)} available in your account.</p>
        </section>
        <section className="rounded-2xl border border-slate-200 bg-white p-6">
          <h2 className="text-lg font-bold">File types</h2>
          <div className="mt-5 space-y-4">
            {(data.fileTypes || []).slice(0, 5).map((item, index) => (
              <div key={item.label}>
                <div className="mb-2 flex justify-between text-sm"><span>{item.label}</span><span className="font-semibold">{item.count}</span></div>
                <div className="h-2 rounded-full bg-slate-100"><div className={`h-full rounded-full ${typeColors[index % typeColors.length]}`} style={{ width: `${item.percent}%` }} /></div>
              </div>
            ))}
            {!data.fileTypes?.length && <p className="text-sm text-slate-500">No file types yet.</p>}
          </div>
        </section>
      </div>
      <section className="mt-5 rounded-2xl border border-slate-200 bg-white p-6">
        <div className="flex items-center justify-between">
          <h2 className="text-lg font-bold">Recently uploaded</h2>
          <span className="text-sm text-slate-500">Latest 5 files</span>
        </div>
        <div className="mt-5 grid gap-3">
          {(data.recentFiles || []).map((file) => (
            <div key={file.fileId} className="flex items-center gap-4 rounded-xl border border-slate-100 p-4">
              <div className="grid h-11 w-11 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                {file.mimeType?.startsWith('image/') ? <Image size={20} /> : <FileText size={20} />}
              </div>
              <div className="min-w-0 flex-1"><p className="truncate font-semibold">{file.fileName}</p><p className="text-sm text-slate-500">{formatBytes(file.fileSize)} · {formatDate(file.uploadedAt)}</p></div>
            </div>
          ))}
          {!data.recentFiles?.length && <EmptyState title="No uploads yet" message="Upload your first file from My Files." />}
        </div>
      </section>
    </div>
  )
}
