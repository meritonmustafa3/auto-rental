import { RENTAL_COMPANY_NAME } from "@/lib/company";

export function Hero() {
  return (
    <section className="relative flex min-h-screen items-center justify-center overflow-hidden pt-20">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_rgba(225,6,0,0.1)_0%,_transparent_60%)]" />
      <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1492144534655-ae79c964c9d7?w=1920&q=80')] bg-cover bg-center opacity-10" />

      <div className="relative mx-auto max-w-7xl px-6 text-center">
        <p className="animate-fade-up mb-4 text-sm uppercase tracking-[0.3em] text-accent">
          {RENTAL_COMPANY_NAME}
        </p>
        <h1 className="animate-fade-up animate-delay-100 font-[family-name:var(--font-syne)] text-5xl font-bold leading-tight tracking-tight md:text-7xl">
          Drive what you
          <br />
          <span className="gradient-text">deserve.</span>
        </h1>
        <p className="animate-fade-up animate-delay-200 mx-auto mt-6 max-w-xl text-lg text-muted">
          Set your dates, see the exact price for each car, and submit a request in under a minute.
        </p>
        <div className="animate-fade-up animate-delay-300 mt-10 flex flex-col items-center justify-center gap-4 sm:flex-row">
          <a
            href="#fleet"
            className="rounded-full bg-accent px-8 py-3.5 text-base font-medium text-white transition hover:bg-accent-hover"
          >
            Explore fleet
          </a>
          <a
            href="#how-it-works"
            className="rounded-full border border-border px-8 py-3.5 text-base font-medium transition hover:border-accent hover:text-accent"
          >
            How it works
          </a>
        </div>

        <div className="animate-fade-up animate-delay-300 mt-20 grid grid-cols-3 gap-8 border-t border-border pt-10">
          {[
            { value: "6+", label: "Premium vehicles" },
            { value: "24h", label: "Fast confirmation" },
            { value: "100%", label: "Transparent pricing" },
          ].map((stat) => (
            <div key={stat.label}>
              <p className="font-[family-name:var(--font-syne)] text-2xl font-bold text-accent md:text-3xl">
                {stat.value}
              </p>
              <p className="mt-1 text-sm text-muted">{stat.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
