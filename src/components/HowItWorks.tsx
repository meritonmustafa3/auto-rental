const steps = [
  {
    step: "01",
    title: "Select dates",
    description: "Pick pickup and return date & time — each 24-hour block counts as one day.",
  },
  {
    step: "02",
    title: "Pick a car",
    description: "Compare total costs side by side and choose the vehicle that fits your trip.",
  },
  {
    step: "03",
    title: "Submit request",
    description: "Enter your contact details and confirm — the price is already locked in.",
  },
  {
    step: "04",
    title: "Get confirmed",
    description: "We review your request and confirm within 24 hours.",
  },
];

export function HowItWorks() {
  return (
    <section id="how-it-works" className="border-t border-border bg-surface/50 py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="mb-16 text-center">
          <p className="mb-2 text-sm uppercase tracking-[0.3em] text-accent">Simple process</p>
          <h2 className="font-[family-name:var(--font-syne)] text-4xl font-bold md:text-5xl">
            Book in 4 easy steps
          </h2>
        </div>

        <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-4">
          {steps.map((item) => (
            <div key={item.step} className="relative rounded-2xl border border-border bg-surface p-6">
              <span className="font-[family-name:var(--font-syne)] text-4xl font-bold text-accent/30">
                {item.step}
              </span>
              <h3 className="mt-4 font-[family-name:var(--font-syne)] text-lg font-bold">
                {item.title}
              </h3>
              <p className="mt-2 text-sm text-muted">{item.description}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
