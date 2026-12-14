import { Cloud, ExternalLink, Eye, EyeOff, LockKeyhole, Mail } from 'lucide-react'
import { useState } from 'react'
import toast from 'react-hot-toast'
import { Navigate, useNavigate } from 'react-router-dom'
import { useAuth } from '../context/AuthContext'
import {
  confirmSignUp,
  forgotPassword,
  resetPassword,
  signUp,
} from '../services/cognito'

export default function AuthPage() {
  const { user, login, isConfigured } = useAuth()
  const navigate = useNavigate()
  const [mode, setMode] = useState('login')
  const [showPassword, setShowPassword] = useState(false)
  const [busy, setBusy] = useState(false)
  const [form, setForm] = useState({ email: '', password: '', name: '', code: '' })

  if (user) return <Navigate to="/dashboard" replace />

  const update = (event) =>
    setForm((current) => ({ ...current, [event.target.name]: event.target.value }))

  const submit = async (event) => {
    event.preventDefault()
    setBusy(true)
    try {
      if (mode === 'login') {
        await login(form.email, form.password)
        navigate('/dashboard')
      } else if (mode === 'signup') {
        await signUp(form)
        setMode('confirm')
        toast.success('Check your email for the verification code.')
      } else if (mode === 'confirm') {
        await confirmSignUp(form.email, form.code)
        setMode('login')
        toast.success('Email verified. Sign in to continue.')
      } else if (mode === 'forgot') {
        await forgotPassword(form.email)
        setMode('reset')
        toast.success('Password reset code sent.')
      } else {
        await resetPassword(form.email, form.code, form.password)
        setMode('login')
        toast.success('Password reset successfully.')
      }
    } catch (error) {
      toast.error(error.message || 'Authentication failed')
    } finally {
      setBusy(false)
    }
  }

  const titles = {
    login: ['Welcome back', 'Sign in to your CloudVault workspace'],
    signup: ['Create your account', 'Start storing files securely on AWS'],
    confirm: ['Verify your email', 'Enter the code sent to your inbox'],
    forgot: ['Forgot your password?', 'We will send a reset code to your email'],
    reset: ['Reset password', 'Enter your code and choose a strong password'],
  }

  return (
    <div className="grid min-h-screen lg:grid-cols-[1.1fr_0.9fr]">
      <section className="relative hidden overflow-hidden bg-indigo-950 p-12 text-white lg:flex lg:flex-col lg:justify-between">
        <div className="absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(99,102,241,.65),transparent_35%),radial-gradient(circle_at_bottom_right,rgba(168,85,247,.45),transparent_40%)]" />
        <div className="relative flex items-center gap-3 text-xl font-bold">
          <span className="grid h-11 w-11 place-items-center rounded-xl bg-white/10"><Cloud /></span>
          CloudVault
        </div>
        <div className="relative max-w-xl">
          <p className="text-sm font-semibold uppercase tracking-[0.25em] text-indigo-200">Serverless storage</p>
          <h1 className="mt-5 text-5xl font-bold leading-tight">Your files, secure and always within reach.</h1>
          <p className="mt-5 text-lg leading-8 text-indigo-100">
            A production-style cloud storage platform built with AWS S3, Lambda, DynamoDB, and Cognito.
          </p>
        </div>
        <p className="relative text-sm text-indigo-200">Private by default · Encrypted at rest · Serverless</p>
      </section>
      <section className="grid place-items-center bg-slate-50 px-5 py-10">
        <div className="w-full max-w-md">
          <div className="mb-8 lg:hidden flex items-center gap-3 text-xl font-bold"><Cloud /> CloudVault</div>
          <div className="mb-7 rounded-2xl border border-indigo-100 bg-indigo-50/70 p-4">
            <p className="text-sm leading-6 text-slate-600">
              CloudVault is a serverless file storage platform built with AWS S3, Lambda, DynamoDB, and Cognito.
            </p>
            <a
              href="https://github.com/itzrishu/CloudVault"
              target="_blank"
              rel="noreferrer"
              className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-indigo-700 hover:text-indigo-900"
            >
              <ExternalLink size={17} /> View project on GitHub
            </a>
          </div>
          <h2 className="text-3xl font-bold">{titles[mode][0]}</h2>
          <p className="mt-2 text-slate-500">{titles[mode][1]}</p>
          {!isConfigured && (
            <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              Cognito environment variables are not configured.
            </div>
          )}
          <form onSubmit={submit} className="mt-8 space-y-4">
            {mode === 'signup' && (
              <label className="block text-sm font-semibold text-slate-700">
                Full name
                <input name="name" value={form.name} onChange={update} required className="auth-input" />
              </label>
            )}
            {mode !== 'reset' && (
              <label className="block text-sm font-semibold text-slate-700">
                Email address
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input name="email" type="email" value={form.email} onChange={update} required className="auth-input auth-input-with-left-icon" />
                </div>
              </label>
            )}
            {(mode === 'login' || mode === 'signup' || mode === 'reset') && (
              <label className="block text-sm font-semibold text-slate-700">
                Password
                <div className="relative">
                  <LockKeyhole className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" size={18} />
                  <input
                    name="password"
                    type={showPassword ? 'text' : 'password'}
                    value={form.password}
                    onChange={update}
                    required
                    minLength={8}
                    className="auth-input auth-input-with-both-icons"
                  />
                  <button type="button" onClick={() => setShowPassword((value) => !value)} className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400">
                    {showPassword ? <EyeOff size={18} /> : <Eye size={18} />}
                  </button>
                </div>
              </label>
            )}
            {(mode === 'confirm' || mode === 'reset') && (
              <label className="block text-sm font-semibold text-slate-700">
                Verification code
                <input name="code" value={form.code} onChange={update} required className="auth-input" />
              </label>
            )}
            {mode === 'reset' && (
              <label className="block text-sm font-semibold text-slate-700">
                Email address
                <input name="email" type="email" value={form.email} onChange={update} required className="auth-input" />
              </label>
            )}
            <button disabled={busy || !isConfigured} className="w-full rounded-xl bg-indigo-600 py-3 font-semibold text-white shadow-lg shadow-indigo-200 transition hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60">
              {busy ? 'Please wait...' : mode === 'login' ? 'Sign in' : mode === 'signup' ? 'Create account' : mode === 'confirm' ? 'Verify email' : mode === 'forgot' ? 'Send reset code' : 'Reset password'}
            </button>
          </form>
          <div className="mt-6 text-center text-sm text-slate-500">
            {mode === 'login' && (
              <>
                <button onClick={() => setMode('forgot')} className="text-indigo-600 hover:underline">Forgot password?</button>
                <p className="mt-3">New to CloudVault? <button onClick={() => setMode('signup')} className="font-semibold text-indigo-600">Create account</button></p>
              </>
            )}
            {mode !== 'login' && (
              <button onClick={() => setMode('login')} className="font-semibold text-indigo-600">Back to sign in</button>
            )}
          </div>
        </div>
      </section>
    </div>
  )
}
