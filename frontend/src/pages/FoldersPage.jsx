import { Folder, FolderPlus, Pencil, Trash2 } from 'lucide-react'
import { useEffect, useState } from 'react'
import toast from 'react-hot-toast'
import { useNavigate } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import Modal from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import { apiRequest } from '../services/api'
import { formatDate } from '../utils/format'

export default function FoldersPage() {
  const { token } = useAuth()
  const navigate = useNavigate()
  const [folders, setFolders] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null)
  const [name, setName] = useState('')

  const load = async () => {
    setLoading(true)
    try {
      setFolders((await apiRequest('/folders', { token })).folders || [])
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => { load() }, [token])

  const submit = async (event) => {
    event.preventDefault()
    try {
      if (modal?.folderId) {
        await apiRequest(`/folders/${modal.folderId}`, { token, method: 'PATCH', body: { folderName: name } })
        toast.success('Folder renamed')
      } else {
        await apiRequest('/folders', { token, method: 'POST', body: { folderName: name } })
        toast.success('Folder created')
      }
      setModal(null)
      setName('')
      load()
    } catch (error) {
      toast.error(error.message)
    }
  }

  const remove = async (folder) => {
    if (!window.confirm(`Delete "${folder.folderName}"? Files will move to My Files.`)) return
    try {
      await apiRequest(`/folders/${folder.folderId}`, { token, method: 'DELETE' })
      toast.success('Folder deleted')
      load()
    } catch (error) {
      toast.error(error.message)
    }
  }

  return (
    <div>
      <div className="flex items-end justify-between">
        <div><p className="text-sm font-semibold text-indigo-600">ORGANIZE</p><h1 className="mt-1 text-3xl font-bold">Folders</h1><p className="mt-2 text-slate-500">Keep related files together.</p></div>
        <button onClick={() => { setModal({}); setName('') }} className="flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-lg shadow-indigo-200"><FolderPlus size={19} /> New folder</button>
      </div>
      {loading ? (
        <div className="grid min-h-72 place-items-center text-slate-500">Loading folders...</div>
      ) : folders.length ? (
        <div className="mt-8 grid gap-5 sm:grid-cols-2 xl:grid-cols-3">
          {folders.map((folder) => (
            <div key={folder.folderId} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
              <button onClick={() => navigate(`/files?folderId=${folder.folderId}`)} className="flex w-full items-start gap-4 text-left">
                <div className="grid h-12 w-12 place-items-center rounded-xl bg-violet-50 text-violet-600"><Folder size={23} /></div>
                <div className="min-w-0"><p className="truncate text-lg font-bold">{folder.folderName}</p><p className="mt-1 text-sm text-slate-500">{folder.fileCount || 0} files · {formatDate(folder.createdAt)}</p></div>
              </button>
              <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button onClick={() => { setModal(folder); setName(folder.folderName) }} className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600" title="Rename"><Pencil size={18} /></button>
                <button onClick={() => remove(folder)} className="rounded-lg p-2 text-slate-500 hover:bg-rose-50 hover:text-rose-600" title="Delete"><Trash2 size={18} /></button>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="mt-8"><EmptyState title="No folders yet" message="Create a folder to organize your files." /></div>
      )}
      <Modal open={Boolean(modal)} title={modal?.folderId ? 'Rename folder' : 'Create folder'} onClose={() => setModal(null)}>
        <form onSubmit={submit}>
          <label className="text-sm font-semibold">Folder name<input value={name} onChange={(event) => setName(event.target.value)} required maxLength={80} className="mt-2 w-full rounded-xl border border-slate-300 px-4 py-3 outline-none focus:border-indigo-400" /></label>
          <button className="mt-5 w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white">{modal?.folderId ? 'Save changes' : 'Create folder'}</button>
        </form>
      </Modal>
    </div>
  )
}
