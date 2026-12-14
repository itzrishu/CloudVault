import {
  Download,
  File,
  FileImage,
  FileText,
  MoreHorizontal,
  RefreshCw,
  Search,
  Star,
  Trash2,
  UploadCloud,
} from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import toast from 'react-hot-toast'
import { useSearchParams } from 'react-router-dom'
import EmptyState from '../components/EmptyState'
import Modal from '../components/Modal'
import { useAuth } from '../context/AuthContext'
import { apiRequest, uploadFile } from '../services/api'
import { formatBytes, formatDate } from '../utils/format'

const labels = {
  files: ['My Files', 'All active files in your cloud storage'],
  starred: ['Starred Files', 'Files you marked for quick access'],
  recent: ['Recent Files', 'Your latest uploads'],
  trash: ['Trash', 'Deleted files can be restored or permanently removed'],
}

export default function FilesPage({ mode = 'files' }) {
  const { token } = useAuth()
  const [params] = useSearchParams()
  const folderId = params.get('folderId') || ''
  const [files, setFiles] = useState([])
  const [folders, setFolders] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState(params.get('q') || '')
  const [type, setType] = useState('all')
  const [sort, setSort] = useState('uploadedAt')
  const [progress, setProgress] = useState({})
  const [preview, setPreview] = useState(null)
  const [renameId, setRenameId] = useState(null)
  const [renameValue, setRenameValue] = useState('')
  const fileInput = useRef(null)

  const load = async () => {
    setLoading(true)
    try {
      const search = new URLSearchParams()
      if (query) search.set('q', query)
      if (type !== 'all') search.set('type', type)
      if (folderId) search.set('folderId', folderId)
      search.set('sort', sort)
      if (mode === 'starred') search.set('starred', 'true')
      if (mode === 'recent') search.set('recent', 'true')
      if (mode === 'trash') search.set('trash', 'true')
      const [fileData, folderData] = await Promise.all([
        apiRequest(`/files?${search}`, { token }),
        apiRequest('/folders', { token }),
      ])
      setFiles(fileData.files || [])
      setFolders(folderData.folders || [])
    } catch (error) {
      toast.error(error.message)
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    load()
  }, [token, folderId, mode, query, type, sort])

  const handleUpload = async (event) => {
    const selected = [...event.target.files]
    event.target.value = ''
    if (!selected.length) return
    for (const file of selected) {
      setProgress((current) => ({ ...current, [file.name]: 0 }))
      try {
        await uploadFile(file, folderId || null, token, (percent) =>
          setProgress((current) => ({ ...current, [file.name]: percent })),
        )
        toast.success(`${file.name} uploaded`)
      } catch (error) {
        toast.error(`${file.name}: ${error.message}`)
      }
    }
    setProgress({})
    load()
  }

  const updateFile = async (fileId, body, successMessage) => {
    try {
      await apiRequest(`/files/${fileId}`, { token, method: 'PATCH', body })
      toast.success(successMessage)
      load()
    } catch (error) {
      toast.error(error.message)
    }
  }

  const deleteFile = async (file, permanent = false) => {
    if (!window.confirm(permanent ? 'Permanently delete this file?' : 'Move this file to Trash?')) return
    try {
      await apiRequest(`/files/${file.fileId}${permanent ? '?permanent=true' : ''}`, {
        token,
        method: 'DELETE',
      })
      toast.success(permanent ? 'File permanently deleted' : 'File moved to Trash')
      load()
    } catch (error) {
      toast.error(error.message)
    }
  }

  const restoreFile = async (file) => {
    try {
      await apiRequest(`/files/${file.fileId}/restore`, { token, method: 'POST' })
      toast.success('File restored')
      load()
    } catch (error) {
      toast.error(error.message)
    }
  }

  const downloadFile = async (file) => {
    try {
      const data = await apiRequest(`/files/${file.fileId}/download`, { token })
      const link = document.createElement('a')
      link.href = data.downloadUrl
      link.download = file.fileName
      document.body.appendChild(link)
      link.click()
      link.remove()
    } catch (error) {
      toast.error(error.message)
    }
  }

  const openPreview = async (file) => {
    try {
      const data = await apiRequest(`/files/${file.fileId}/download`, { token })
      setPreview({ ...file, url: data.downloadUrl })
    } catch (error) {
      toast.error(error.message)
    }
  }

  const currentFolder = folders.find((folder) => folder.folderId === folderId)
  const title = currentFolder?.folderName || labels[mode][0]

  return (
    <div>
      <div className="flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
        <div>
          <p className="text-sm font-semibold text-indigo-600">{mode === 'files' ? 'STORAGE' : 'COLLECTION'}</p>
          <h1 className="mt-1 text-3xl font-bold">{title}</h1>
          <p className="mt-2 text-slate-500">{currentFolder ? 'Files inside this folder' : labels[mode][1]}</p>
        </div>
        {mode !== 'trash' && (
          <button onClick={() => fileInput.current?.click()} className="flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-5 py-3 font-semibold text-white shadow-lg shadow-indigo-200 hover:bg-indigo-700">
            <UploadCloud size={19} /> Upload files
          </button>
        )}
        <input ref={fileInput} type="file" multiple className="hidden" onChange={handleUpload} />
      </div>
      {!!Object.keys(progress).length && (
        <div className="mt-5 rounded-2xl border border-indigo-100 bg-indigo-50 p-4">
          {Object.entries(progress).map(([name, percent]) => (
            <div key={name} className="mb-3 last:mb-0">
              <div className="flex justify-between text-sm"><span className="truncate font-medium">{name}</span><span>{percent}%</span></div>
              <div className="mt-2 h-2 rounded-full bg-white"><div className="h-full rounded-full bg-indigo-600" style={{ width: `${percent}%` }} /></div>
            </div>
          ))}
        </div>
      )}
      <div className="mt-6 flex flex-col gap-3 rounded-2xl border border-slate-200 bg-white p-4 md:flex-row">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
          <input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search files..." className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-indigo-400" />
        </div>
        <select value={type} onChange={(event) => setType(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="all">All types</option><option value="image">Images</option><option value="pdf">PDFs</option><option value="document">Documents</option>
        </select>
        <select value={sort} onChange={(event) => setSort(event.target.value)} className="rounded-xl border border-slate-200 px-3 py-2 text-sm">
          <option value="uploadedAt">Newest first</option><option value="fileName">Alphabetical</option><option value="fileSize">Largest first</option>
        </select>
        <button onClick={load} className="rounded-xl border border-slate-200 p-2.5 text-slate-500"><RefreshCw size={18} /></button>
      </div>
      <section className="mt-5 overflow-hidden rounded-2xl border border-slate-200 bg-white">
        {loading ? (
          <div className="grid min-h-72 place-items-center text-slate-500">Loading files...</div>
        ) : files.length ? (
          <div className="divide-y divide-slate-100">
            {files.map((file) => (
              <div key={file.fileId} className="grid gap-4 p-4 hover:bg-slate-50 md:grid-cols-[1fr_auto] md:items-center">
                <div className="flex min-w-0 items-center gap-4">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-indigo-50 text-indigo-600">
                    {file.mimeType?.startsWith('image/') ? <FileImage size={20} /> : file.mimeType === 'application/pdf' ? <FileText size={20} /> : <File size={20} />}
                  </div>
                  <div className="min-w-0">
                    {renameId === file.fileId ? (
                      <form onSubmit={(event) => { event.preventDefault(); updateFile(file.fileId, { fileName: renameValue }, 'File renamed'); setRenameId(null) }} className="flex gap-2">
                        <input value={renameValue} onChange={(event) => setRenameValue(event.target.value)} className="rounded-lg border border-indigo-300 px-2 py-1" autoFocus />
                        <button className="text-sm font-semibold text-indigo-600">Save</button>
                      </form>
                    ) : (
                      <button onClick={() => openPreview(file)} className="truncate font-semibold hover:text-indigo-600">{file.fileName}</button>
                    )}
                    <p className="mt-1 text-sm text-slate-500">{formatBytes(file.fileSize)} · {formatDate(file.uploadedAt)}</p>
                  </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {mode !== 'trash' && (
                    <>
                      <button onClick={() => updateFile(file.fileId, { starred: !file.starred }, file.starred ? 'Removed from starred' : 'Added to starred')} className={`rounded-lg p-2 ${file.starred ? 'text-amber-500' : 'text-slate-400 hover:text-amber-500'}`} title="Star"><Star size={18} fill={file.starred ? 'currentColor' : 'none'} /></button>
                      <button onClick={() => downloadFile(file)} className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600" title="Download"><Download size={18} /></button>
                      <button onClick={() => { setRenameId(file.fileId); setRenameValue(file.fileName) }} className="rounded-lg p-2 text-slate-500 hover:bg-indigo-50 hover:text-indigo-600" title="Rename"><MoreHorizontal size={18} /></button>
                      <select aria-label="Move file" value={file.folderId || ''} onChange={(event) => updateFile(file.fileId, { folderId: event.target.value || null }, 'File moved')} className="rounded-lg border border-slate-200 px-2 py-2 text-xs">
                        <option value="">Root</option>{folders.map((folder) => <option key={folder.folderId} value={folder.folderId}>{folder.folderName}</option>)}
                      </select>
                      <button onClick={() => deleteFile(file)} className="rounded-lg p-2 text-slate-400 hover:bg-rose-50 hover:text-rose-600" title="Delete"><Trash2 size={18} /></button>
                    </>
                  )}
                  {mode === 'trash' && (
                    <>
                      <button onClick={() => restoreFile(file)} className="rounded-lg bg-indigo-50 px-3 py-2 text-sm font-semibold text-indigo-600">Restore</button>
                      <button onClick={() => deleteFile(file, true)} className="rounded-lg bg-rose-50 px-3 py-2 text-sm font-semibold text-rose-600">Delete forever</button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        ) : (
          <div className="p-6"><EmptyState title="No files found" message="Try another filter or upload a file." /></div>
        )}
      </section>
      <Modal open={Boolean(preview)} title="File preview" onClose={() => setPreview(null)}>
        {preview && (
          <div>
            {preview.mimeType?.startsWith('image/') && <img src={preview.url} alt={preview.fileName} className="max-h-[60vh] w-full rounded-xl object-contain" />}
            {preview.mimeType === 'application/pdf' && <iframe src={preview.url} title={preview.fileName} className="h-[60vh] w-full rounded-xl" />}
            <div className="mt-4 rounded-xl bg-slate-50 p-4">
              <p className="font-bold">{preview.fileName}</p>
              <p className="mt-1 text-sm text-slate-500">{preview.mimeType} · {formatBytes(preview.fileSize)} · {formatDate(preview.uploadedAt)}</p>
            </div>
          </div>
        )}
      </Modal>
    </div>
  )
}
