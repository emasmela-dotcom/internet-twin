import Link from 'next/link'

export function Nav() {
  return (
    <header className="mx-auto flex max-w-6xl items-center justify-between px-6 py-6">
      <Link href="/" className="text-xl font-bold tracking-tight">
        Internet<span className="gradient-text">Twin</span>
      </Link>
      <nav className="flex items-center gap-3">
        <Link href="/login" className="btn-ghost text-sm">
          Log in
        </Link>
        <Link href="/signup" className="btn-primary text-sm">
          Make yours
        </Link>
      </nav>
    </header>
  )
}
