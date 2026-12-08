import Link from 'next/link';
const steps = [['Capture the issue', 'Take a photo and add the location.'], ['Submit your report', 'Receive your complaint ID instantly.'],
  ['Track the response', 'Follow assignment and cleaning progress.'], ['Verify it together', 'Confirm completed work.']];
export default function Home() {
  return (
    <main className="mx-auto max-w-6xl space-y-20 px-6 py-6">
      <header className="flex items-center justify-between">
        <b className="font-display text-xl text-olive">CIVICCLEAN</b>
        <nav className="flex items-center gap-6"><a href="#how" className="hidden sm:block">How it works</a><Link href="/community">Community</Link><Link href="/login">Sign in</Link><Link href="/report" className="btn">Report an issue</Link></nav>
      </header>
      <section className="py-10">
        <p className="inline-block rounded-full bg-mist px-4 py-2 text-sm font-bold text-olive">COMMUNITY-POWERED SANITATION</p>
        <h1 className="mt-6 max-w-2xl font-display text-6xl tracking-tight md:text-8xl">Cleaner streets start with <span className="border-b-4 border-clay text-olive">us.</span></h1>
        <p className="mt-6 max-w-xl text-lg">Spot an issue, report it in seconds, and follow every step to resolution.</p>
        <div className="mt-8 flex gap-4"><Link href="/report" className="btn">Report an issue</Link><Link href="/community" className="btn-light py-3">Explore reports</Link></div>
      </section>
      <section id="how">
        <h2 className="font-display text-4xl">From report to resolution</h2>
        <ol className="mt-8 grid gap-6 md:grid-cols-4">{steps.map(([t, d], i) => (
          <li key={t} className="card"><span className="text-3xl font-bold text-olive/30">0{i + 1}</span><h3 className="mt-8 font-display text-xl">{t}</h3><p className="mt-2">{d}</p></li>
        ))}</ol>
      </section>
      <section className="rounded-3xl bg-forest p-12 text-white">
        <h2 className="font-display text-4xl">See it. Report it. Make a difference.</h2>
        <Link href="/report" className="btn-light mt-6 text-forest">Report your first issue</Link>
      </section>
    </main>
  );
}
