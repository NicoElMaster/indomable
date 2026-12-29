import { useState } from 'react'
import { motion } from 'motion/react'
import { Eye, EyeOff, Lock, Mail } from 'lucide-react'
import { supabase } from '../lib/supabase'
import { Button } from '../components/ui'
import Tiger from '../mascot/Tiger'

export default function Login() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [show, setShow] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const submit = async (e) => {
    e.preventDefault()
    setBusy(true)
    setError('')
    const { error } = await supabase.auth.signInWithPassword({ email: email.trim(), password })
    if (error) setError(error.message.includes('Invalid') ? 'Correo o contraseña incorrectos' : error.message)
    setBusy(false)
  }
  const field = 'w-full rounded-2xl border-2 border-b-4 border-line bg-white py-3.5 pr-4 pl-11 text-[15px] font-bold outline-none focus:border-chung'
  return (
    <div className="pt-safe pb-safe mx-auto flex min-h-dvh max-w-md flex-col justify-center px-6">
      <motion.div initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} className="text-center">
        <div className="flex justify-center">
          <Tiger mood={error ? 'worried' : busy ? 'kick' : 'happy'} size={150} />
        </div>
        <h1 className="mt-1 text-4xl font-black">Indomable</h1>
        <p className="mt-1 font-bold text-muted">Disciplina diaria · Racha 2027</p>
      </motion.div>
      <motion.form onSubmit={submit} initial={{ opacity: 0, y: 30 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.1 }} className="mt-8 space-y-3">
        <div className="relative">
          <Mail size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="Correo" className={field} />
        </div>
        <div className="relative">
          <Lock size={18} className="absolute top-1/2 left-4 -translate-y-1/2 text-muted" />
          <input type={show ? 'text' : 'password'} autoComplete="current-password" required value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Contraseña" className={field} />
          <button type="button" onClick={() => setShow(!show)} className="absolute top-1/2 right-4 -translate-y-1/2 text-muted">{show ? <EyeOff size={18} /> : <Eye size={18} />}</button>
        </div>
        {error && <motion.p initial={{ x: -8 }} animate={{ x: [0, -6, 6, -3, 0] }} className="text-center text-sm font-black text-hong">{error}</motion.p>}
        <Button type="submit" color="green" className="w-full py-4 text-base" disabled={busy}>{busy ? 'Entrando…' : 'Entrar'}</Button>
      </motion.form>
      <p className="mt-8 text-center text-xs font-bold text-muted">“El que se domina a sí mismo es poderoso.” — Lao Tse</p>
    </div>
  )
}
