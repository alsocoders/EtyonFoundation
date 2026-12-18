import React, { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  Building2,
  Users,
  Briefcase,
  ShieldCheck,
  Loader2,
  Mail,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Checkbox } from '@/components/ui/checkbox'
import { PanelPasswordInput } from '@/components/common/PanelPasswordInput'
import { useStore } from '@/services/store'
import { toast } from 'sonner'

const highlights = [
  {
    icon: Users,
    title: 'Customers',
    text: 'Aadhaar, PAN and guarantor records verification.',
  },
  {
    icon: Briefcase,
    title: 'Loans & EMI',
    text: 'Multi-stage sanctioning and field collections.',
  },
  {
    icon: ShieldCheck,
    title: 'Vault & Audit',
    text: 'Bank slips, UTR verification and daily reconciliation.',
  },
]

export function PanelLoginForm() {
  const navigate = useNavigate()
  const { login } = useStore()

  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [rememberMe, setRememberMe] = useState(true)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (event: React.FormEvent) => {
    event.preventDefault()
    const cleanId = identifier.trim()
    if (!cleanId || !password) {
      setError('Please enter your work email / employee ID and password.')
      return
    }

    setSubmitting(true)
    setError('')

    try {
      const user = await login(cleanId, password)
      toast.success(`Welcome back, ${user.name}! Access granted as ${user.role.replace(/_/g, ' ')}.`)
      navigate('/')
    } catch (err: any) {
      setError(err?.message || 'Authentication failed. Please verify your credentials.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="panel-login panel-app min-h-screen bg-background text-foreground">
      <div className="grid min-h-screen lg:grid-cols-[minmax(0,500px)_minmax(0,1fr)] xl:grid-cols-[minmax(0,540px)_minmax(0,1fr)]">
        {/* Left Side: Brand Showcase */}
        <section className="panel-login-brand relative hidden overflow-hidden lg:flex lg:min-h-screen lg:flex-col lg:justify-between lg:p-10 xl:p-12 text-white bg-slate-900">
          {/* Subtle Grid Dot Texture */}
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.06]"
            style={{
              backgroundImage: 'radial-gradient(circle, #ffffff 1px, transparent 1px)',
              backgroundSize: '24px 24px',
            }}
            aria-hidden
          />

          {/* Brand Header */}
          <div className="relative z-10 flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center overflow-hidden rounded-xl bg-white text-blue-700 shadow-md">
              <Building2 className="h-6 w-6" />
            </div>
            <div>
              <p className="text-lg font-bold tracking-tight text-white leading-tight">Etyon Foundation</p>
              <p className="text-xs text-white/70 font-medium">Microfinance Core Workspace</p>
            </div>
          </div>

          {/* Hero Pitch */}
          <div className="relative z-10 my-auto py-10 min-w-0">
            <h2 className="text-3xl font-bold leading-tight tracking-tight text-white xl:text-4xl">
              Microfinance operations, simplified and secured.
            </h2>

            <p className="mt-3 text-sm leading-relaxed text-white/80 max-w-md">
              Sign in to customers, loans and collections.
            </p>

            {/* Feature Highlights Grid */}
            <div className="mt-8 grid grid-cols-3 gap-3">
              {highlights.map((item) => {
                const Icon = item.icon
                return (
                  <div
                    key={item.title}
                    className="flex min-w-0 flex-col gap-2 rounded-xl border border-white/10 bg-white/5 p-3.5 backdrop-blur-sm shadow-xs"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white">
                      <Icon className="h-4 w-4" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-xs font-semibold leading-snug text-white truncate">{item.title}</p>
                      <p className="mt-1 text-[10px] leading-snug text-white/70">{item.text}</p>
                    </div>
                  </div>
                )
              })}
            </div>
          </div>

          {/* Footer Notice */}
          <div className="relative z-10 pt-4 border-t border-white/10 text-xs text-white/60 flex items-center justify-between">
            <span>Authorized branch staff and management portal.</span>
            <span className="text-[11px] text-white/40 font-mono">v2.4.0</span>
          </div>
        </section>

        {/* Right Side: Clean Login Form */}
        <section className="relative flex flex-col justify-center min-h-screen bg-white sm:bg-[#f4f6fa]">
          {/* Mobile Brand Header */}
          <div className="relative overflow-hidden px-6 py-6 lg:hidden text-white bg-slate-900">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center overflow-hidden rounded-xl bg-white text-blue-700">
                <Building2 className="h-6 w-6" />
              </div>
              <div>
                <p className="text-base font-bold text-white leading-tight">Etyon Foundation</p>
                <p className="text-xs text-white/75">Microfinance Core Workspace</p>
              </div>
            </div>
          </div>

          <div className="mx-auto w-full max-w-[420px] px-6 py-10 sm:px-8">
            {/* Login Card */}
            <div className="rounded-2xl border border-slate-200 bg-white p-7 sm:p-8 shadow-none">
              <div className="mb-6">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sign in</h1>
                <p className="mt-1.5 text-xs text-slate-500 leading-normal">
                  Enter your registered work email or employee ID to continue.
                </p>
              </div>

              <form onSubmit={handleSubmit} className="space-y-4">
                <div className="space-y-1.5">
                  <Label htmlFor="panel-identifier" className="text-xs font-semibold">
                    Work Email or Employee ID
                  </Label>
                  <div className="relative">
                    <Mail className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 size-4 text-muted-foreground" />
                    <Input
                      id="panel-identifier"
                      type="text"
                      autoComplete="username"
                      value={identifier}
                      onChange={(e) => setIdentifier(e.target.value)}
                      placeholder="e.g. admin@etyonfoundation.org or ETY-EMP-001"
                      className="h-10 pl-9 text-sm rounded-lg"
                      required
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <div className="flex items-center justify-between">
                    <Label htmlFor="panel-password" className="text-xs font-semibold">
                      Password
                    </Label>
                    <a
                      href="#"
                      onClick={(e) => {
                        e.preventDefault()
                        toast.info('For password resets or login assistance, please contact your systems administrator.')
                      }}
                      className="text-xs text-blue-600 hover:text-blue-700 dark:text-blue-400 font-medium"
                    >
                      Forgot password?
                    </a>
                  </div>
                  <PanelPasswordInput
                    id="panel-password"
                    autoComplete="current-password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="rounded-lg"
                    required
                  />
                </div>

                <div className="flex items-center space-x-2 pt-1">
                  <Checkbox
                    id="remember"
                    checked={rememberMe}
                    onCheckedChange={(checked) => setRememberMe(Boolean(checked))}
                  />
                  <label
                    htmlFor="remember"
                    className="text-xs font-medium text-muted-foreground leading-none peer-disabled:cursor-not-allowed peer-disabled:opacity-70 cursor-pointer"
                  >
                    Keep workstation signed in
                  </label>
                </div>

                {error ? (
                  <div className="rounded-lg border border-destructive/30 bg-destructive/10 px-3.5 py-2.5 text-xs text-destructive flex items-start gap-2">
                    <span className="font-semibold shrink-0">Error:</span>
                    <span>{error}</span>
                  </div>
                ) : null}

                <Button
                  type="submit"
                  disabled={submitting}
                  className="h-10 w-full bg-blue-600 text-white hover:bg-blue-700 font-semibold shadow-xs cursor-pointer rounded-lg text-sm transition-all"
                >
                  {submitting ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 className="size-4 animate-spin" />
                      Authenticating session...
                    </span>
                  ) : (
                    'Sign in to panel'
                  )}
                </Button>
              </form>
            </div>

            <p className="mt-6 text-center text-xs text-muted-foreground">
              © {new Date().getFullYear()} Etyon Foundation. Protected Microfinance Workspace.
            </p>
          </div>
        </section>
      </div>
    </div>
  )
}

export default PanelLoginForm
