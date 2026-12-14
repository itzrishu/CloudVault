import { FolderOpen } from 'lucide-react'

export default function EmptyState({ title = 'Nothing here yet', message = 'Start by adding something.' }) {
  return (
    <div className="grid min-h-52 place-items-center rounded-2xl border border-dashed border-slate-300 bg-white p-8 text-center">
      <div>
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-2xl bg-indigo-50 text-indigo-600">
          <FolderOpen />
        </div>
        <h3 className="mt-4 font-bold">{title}</h3>
        <p className="mt-1 text-sm text-slate-500">{message}</p>
      </div>
    </div>
  )
}
