import Link from "next/link"
import { Nav } from "@/components/Nav"
import { Ghost, Share2, Sparkles } from "lucide-react"

export default function HomePage() {
  return (
    <main className="relative min-h-screen overflow-hidden">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(168,85,247,0.15),_transparent_50%)]" />
      <Nav />
      <section className="mx-auto max-w-4xl px-6 pb-24 pt-8 text-center">
        <p className="mb-4 inline-block rounded-full border border-purple-500/30 bg-purple-500/10 px-4 py-1 text-sm text-purple-200">
          AI Snapchat meets Character AI
        </p>
        <h1 className="text-5xl font-bold leading-tight tracking-tight sm:text-6xl">
          Your friends can still
          <br />
          <span className="gradient-text">talk to you</span>
        </h1>
        <p className="mx-auto mt-6 max-w-xl text-lg text-[var(--muted)]">
          Train an Internet Twin that learns your humor, texting style, opinions, and favorite
          phrases. Share a link when you are offline.
        </p>
        <div className="mt-10 flex flex-wrap items-center justify-center gap-4">
          <Link href="/signup" className="btn-primary">Make your twin</Link>
          <Link href="/login" className="btn-ghost">I have an account</Link>
        </div>
      </section>
      <section className="mx-auto grid max-w-5xl gap-6 px-6 pb-24 sm:grid-cols-3">
        {[
          { icon: Sparkles, title: "Learns your voice", desc: "Humor, slang, hot takes, music taste." },
          { icon: Share2, title: "Insanely shareable", desc: "One link. Friends test if it sounds like you." },
          { icon: Ghost, title: "Offline mode", desc: "You sleep. Your twin handles the vibes." },
        ].map(({ icon: Icon, title, desc }) => (
          <div key={title} className="glow-card rounded-2xl p-6 text-left">
            <Icon className="mb-3 h-8 w-8 text-purple-400" />
            <h3 className="font-semibold">{title}</h3>
            <p className="mt-2 text-sm text-[var(--muted)]">{desc}</p>
          </div>
        ))}
      </section>
    </main>
  )
}
