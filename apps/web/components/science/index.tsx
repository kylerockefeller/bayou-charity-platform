import Image from 'next/image';
import Link from 'next/link';
import { BrochureActions } from '@/components/science/BrochureActions';
import { ScienceDetails } from '@/components/science/ScienceDetails';
import { ZeffyEmbed } from '@/components/shared/ZeffyEmbed';

const ZEFFY_CAMPAIGN_URL =
  'https://www.zeffy.com/en-US/donation-form/myrtle-grove-tide-and-weather-station';
const ZEFFY_THERMOMETER_SRC =
  'https://www.zeffy.com/embed/thermometer/myrtle-grove-tide-and-weather-station';

const PROJECTS = [
  {
    id: 'myrtle-grove',
    label: 'Myrtle Grove Tide & Weather Station',
    status: 'Stage 1 fundraising',
  },
] as const;

const ROADMAP = [
  {
    phase: 'Phase 0 · Prep',
    title: 'Permits and site recon',
    body: 'Written existing-piling exemption check with LA OCM and the parish; confirm piling depth and open sky for solar and Starlink.',
  },
  {
    phase: 'Stage 1 · $3,500 goal',
    title: 'Live eyes, solar, and piling',
    body: 'Install the 4K camera, Starlink Mini, modular off-grid solar power, and a NAVD88-surveyed piling tide marker.',
  },
  {
    phase: 'Stage 2 · $4,500 goal',
    title: 'Full scientific suite',
    body: 'Add Aqua TROLL 200 for tide, salinity, and temperature, BaroTROLL, a stilling well, and a Davis Vantage Pro2 weather station.',
  },
  {
    phase: 'Launch · Ongoing',
    title: 'QA, almanac, and open data',
    body: 'Two to four weeks of QA against NOAA and USGS, live Fishing Almanac charts, a CWOP weather feed, and partner data sharing.',
  },
] as const;

const STAGE1_HARDWARE = [
  {
    title: 'Outdoor 4K live IP camera',
    body: 'IP67 marine-ready bullet camera aimed at Wilkinson Canal and the piling marker for real-time water height, chop, fog, and clarity.',
  },
  {
    title: 'Starlink Mini and mount',
    body: 'Low-power satellite link that keeps video, and later Stage 2 sensor uploads, online 24/7.',
  },
  {
    title: 'Modular off-grid solar power',
    body: '300–400W panels, LiFePO4 battery, MPPT controller, and a weatherproof box providing dedicated continuous power independent of the camp grid.',
  },
  {
    title: 'Piling tide marker (NAVD88)',
    body: 'High-contrast staff gauge plate and bold numerals on a sturdy dock piling, camera-legible and used as a permanent QA check.',
  },
] as const;

const CALIBRATION_STEPS = [
  {
    step: 'Step 1 · Benchmark',
    title: 'Tie to NAVD88 datum',
    body: 'A licensed Louisiana surveyor ties into a nearby NGS or CPRA mark, or runs RTK-GNSS static / OPUS, to set a durable Camp Innisfree benchmark.',
  },
  {
    step: 'Step 2 · Transfer',
    title: 'Level to piling zero',
    body: 'An optical or laser level transfers the exact elevation onto the dock piling to mark 0.0 ft NAVD88 and record the local Mean Lower Low Water offset.',
  },
  {
    step: 'Step 3 · Mount',
    title: 'Camera-legible marks',
    body: 'Porcelain-enameled or aluminum staff plates, or marine enamel graduations, go on in feet and tenths with bold numerals that stay crisp on the live feed.',
  },
  {
    step: 'Step 4 · QA log',
    title: 'Track subsidence',
    body: 'Publish an as-built elevation log and periodically re-check the piling against the camp benchmark to catch coastal settlement.',
  },
] as const;

const STAGE2_SENSORS = [
  {
    title: 'In-Situ Aqua TROLL 200',
    body: 'Titanium logger in a locked PVC stilling well, recording water level referenced to NAVD88, salinity, and water temperature.',
  },
  {
    title: 'In-Situ Rugged BaroTROLL',
    body: 'Mounted in air above flood height so unvented Aqua TROLL readings stay compensated when a cold front passes.',
  },
  {
    title: 'Davis Vantage Pro2',
    body: 'Wind speed and direction, rainfall, air temperature, humidity, and NOAA CWOP sharing.',
  },
] as const;

const STAGE1_BUDGET = [
  { item: 'Starlink Mini satellite kit', amount: '$149' },
  { item: 'Starlink Roam 100GB, Year 1', amount: '$660' },
  { item: 'Modular off-grid solar power system', amount: '$500–$900 EST' },
  { item: 'Outdoor 4K IP camera and cabling', amount: '$250–$450 EST' },
  { item: 'Piling tide marker and marine paint', amount: '$200–$300 EST' },
  { item: 'Weatherproof enclosure and mounts', amount: '$100–$150 EST' },
  { item: 'Licensed LA NAVD88 survey', amount: '$500–$1,000 EST' },
] as const;

const STAGE2_BUDGET = [
  { item: 'In-Situ Aqua TROLL 200 (CTD and level)', amount: '~$2,160' },
  { item: 'In-Situ Rugged BaroTROLL', amount: '~$495' },
  { item: 'Wireless/USB TROLL Com', amount: '$0–$655 VERIFY' },
  { item: 'PVC stilling well, cable, and lock', amount: '$200–$300 EST' },
  { item: 'Davis Vantage Pro2 and pole kit', amount: '~$1,004' },
  { item: 'WeatherLink Pro and Year 1 upkeep', amount: '$97–$197 EST' },
] as const;

function BulletList({ items }: { items: readonly string[] }) {
  return (
    <ul className="space-y-2 list-disc pl-5">
      {items.map((item) => (
        <li key={item} className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
          {item}
        </li>
      ))}
    </ul>
  );
}

export default function ScienceAndTechnology() {
  return (
    <section id="science-and-technology" className="py-0 min-h-screen">
      <div className="py-20 px-4 text-center">
        <p className="font-accent text-amber text-lg mb-1">Field science for the marsh</p>
        <h1
          className="font-display text-5xl md:text-6xl text-white mb-4"
          style={{ textShadow: '0 2px 12px rgba(13,43,62,0.7)' }}
        >
          Science and <em>Technology</em>
        </h1>
        <div className="w-16 h-0.5 bg-gold mx-auto mb-6" />
        <p
          className="font-serif text-cream/90 max-w-2xl mx-auto leading-relaxed text-lg"
          style={{ textShadow: '0 1px 6px rgba(13,43,62,0.6)' }}
        >
          Practical coastal tools for anglers, families, and researchers. First up: the Myrtle Grove
          Tide and Weather Station at Camp Innisfree on Wilkinson Canal.
        </p>
      </div>

      <div className="container mx-auto px-4 max-w-6xl pb-20">
        <nav aria-label="Science and Technology projects" className="glass-card dark:glass-card--dark p-6 mb-10">
          <p className="font-serif text-xs text-text-mid dark:text-cream/60 mb-3 uppercase tracking-widest">
            Project sections
          </p>
          <ul className="flex flex-col sm:flex-row sm:flex-wrap gap-3 list-none">
            {PROJECTS.map(({ id, label, status }) => (
              <li key={id}>
                <a
                  href={`#${id}`}
                  className="inline-flex flex-col rounded-xl border border-green-water/20 dark:border-cream/10 bg-cream dark:bg-green-deep/40 px-4 py-3 hover:border-amber transition-colors"
                >
                  <span className="font-display text-base text-green-deep dark:text-gold">{label}</span>
                  <span className="font-serif text-xs text-text-mid dark:text-cream/70">{status}</span>
                </a>
              </li>
            ))}
          </ul>
        </nav>

        <article id="myrtle-grove" className="scroll-mt-28 space-y-8">
          <div className="glass-card dark:glass-card--dark overflow-hidden">
            <div className="relative w-full aspect-[16/9]">
              <Image
                src="/images/myrtle-grove-stage-1-tidal-station-high-piling.jpg"
                alt="Proposed Stage 1 Myrtle Grove Tide and Weather Station at Camp Innisfree: solar panels, Starlink dish, 4K camera, and a numbered staff gauge on a Wilkinson Canal piling"
                fill
                priority
                className="object-cover"
                sizes="(min-width: 1152px) 1152px, 100vw"
              />
            </div>
            <div className="p-8">
              <p className="font-serif text-xs text-text-mid dark:text-cream/60 mb-2 uppercase tracking-widest">
                Plaquemines Parish · Louisiana
              </p>
              <h2 className="font-display text-3xl md:text-4xl text-green-deep dark:text-gold mb-3">
                Myrtle Grove Tide &amp; Weather Station
              </h2>
              <p className="font-serif text-sm text-text-mid dark:text-cream/70 mb-4">
                Camp Innisfree · Wilkinson Canal · Myrtle Grove / Port Sulphur, LA
              </p>
              <p className="font-serif text-text-dark dark:text-cream/90 leading-relaxed mb-6">
                Two-stage, donor-funded station: live eyes on the water first, then research-grade
                coastal telemetry.
              </p>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                <div className="rounded-xl bg-amber/10 border border-amber/30 p-4">
                  <p className="font-display text-2xl text-amber-700 dark:text-amber">$3,500</p>
                  <p className="font-serif text-sm text-text-dark dark:text-cream/80">Stage 1 goal · live camera, solar, Starlink, and NAVD88 piling</p>
                </div>
                <div className="rounded-xl bg-green-water/10 border border-green-water/20 dark:border-cream/10 p-4">
                  <p className="font-display text-2xl text-green-deep dark:text-gold">$4,500</p>
                  <p className="font-serif text-sm text-text-dark dark:text-cream/80">Stage 2 goal · tide, salinity, and weather instruments</p>
                </div>
                <div className="rounded-xl bg-green-water/10 border border-green-water/20 dark:border-cream/10 p-4">
                  <p className="font-display text-2xl text-green-deep dark:text-gold">$8,000</p>
                  <p className="font-serif text-sm text-text-dark dark:text-cream/80">Combined full-build goal for both stages</p>
                </div>
              </div>
            </div>
          </div>

          <div className="glass-card dark:glass-card--dark p-8">
            <h3 className="font-display text-2xl text-green-deep dark:text-gold mb-1">
              Why it matters
            </h3>
            <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed mb-4">
              Distant coastal gauges miss how the inland marsh actually moves.
            </p>
            <BulletList
              items={[
                'NOAA Grand Isle sits miles away; tides lag hours by the time water reaches Wilkinson Canal.',
                'In shallow marsh ponds, wind is often the real tide.',
                'One station at Camp Innisfree shows local water, wind, fog, and canal conditions where people fish.',
              ]}
            />
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8" style={{ alignItems: 'start' }}>
            <div className="glass-card dark:glass-card--dark p-8">
              <h3 className="font-display text-2xl text-green-deep dark:text-gold mb-1">
                Fund Stage 1
              </h3>
              <p className="font-serif text-xs text-text-mid dark:text-cream/60 mb-4 uppercase tracking-widest">
                $3,500 goal · live eyes on the water
              </p>
              <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed mb-4">
                The current Zeffy campaign puts a live look on Wilkinson Canal before anyone leaves the dock.
              </p>
              <div className="mb-6">
                <BulletList
                  items={[
                    '4K live camera, Starlink Mini, modular solar, and a NAVD88 piling marker.',
                    'Check canal water, chop, fog, and clarity in real time.',
                    'Stage 2 later adds research-grade sensors and a local Fishing Almanac.',
                  ]}
                />
              </div>
              <a
                href={ZEFFY_CAMPAIGN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center font-serif font-semibold text-green-deep bg-amber rounded-full px-6 py-3 hover:bg-[#d4802e] transition-colors"
              >
                Donate to Stage 1 on Zeffy
              </a>
            </div>

            <div className="glass-card dark:glass-card--dark p-6 lg:sticky lg:top-28">
              <h3 className="font-display text-xl text-green-deep dark:text-gold mb-1">
                Stage 1 progress
              </h3>
              <p className="font-serif text-sm text-text-mid dark:text-cream/70 mb-4 leading-relaxed">
                Live thermometer toward the $3,500 Stage 1 goal.
              </p>
              <div className="rounded-xl overflow-hidden border border-green-water/20 dark:border-cream/10 bg-cream/40">
                <ZeffyEmbed
                  src={ZEFFY_THERMOMETER_SRC}
                  title="Stage 1 fundraising thermometer powered by Zeffy"
                  height="120px"
                  allowTransparency
                  loadingLabel="Loading Stage 1 thermometer…"
                />
              </div>
              <p className="font-serif text-xs text-text-mid dark:text-cream/70 mt-3 text-center">
                Stage 2 is a separate $4,500 goal. Combined full-build goal: $8,000.
              </p>
              <p className="font-serif text-xs text-center mt-2">
                <a
                  href={ZEFFY_CAMPAIGN_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-amber hover:underline"
                >
                  View Stage 1 progress on Zeffy
                </a>
              </p>
            </div>
          </div>

          <div className="glass-card--dark p-8 rounded-xl">
            <h3 className="font-display text-2xl text-gold mb-2">Share the two-stage brochure</h3>
            <p className="font-serif text-sm text-cream/95 leading-relaxed mb-5">
              Download or send the Stage 1 / Stage 2 plan, budget, and partner notes.
            </p>
            <BrochureActions />
          </div>

          <ScienceDetails
            title="Build roadmap and Stage 1 hardware"
            lead="Phase 0 through launch, plus the four always-on Stage 1 pieces."
          >
            <h4 className="font-display text-lg text-green-deep dark:text-gold mb-3">Roadmap</h4>
            <ul className="space-y-3 mb-8">
              {ROADMAP.map(({ phase, title, body }) => (
                <li key={phase} className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
                  <strong className="text-green-deep dark:text-gold">{phase}: {title}.</strong>{' '}
                  {body}
                </li>
              ))}
            </ul>
            <h4 className="font-display text-lg text-green-deep dark:text-gold mb-3">Stage 1 hardware</h4>
            <ul className="space-y-3">
              {STAGE1_HARDWARE.map(({ title, body }) => (
                <li key={title} className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
                  <strong className="text-green-deep dark:text-gold">{title}.</strong> {body}
                </li>
              ))}
            </ul>
          </ScienceDetails>

          <ScienceDetails
            title="Piling calibration and Stage 2 sensors"
            lead="NAVD88 survey steps, research instruments, privacy, and NOAA/USGS comparison."
          >
            <h4 className="font-display text-lg text-green-deep dark:text-gold mb-3">
              How we calibrate the piling
            </h4>
            <ul className="space-y-3 mb-8">
              {CALIBRATION_STEPS.map(({ step, title, body }) => (
                <li key={step} className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
                  <strong className="text-green-deep dark:text-gold">{step}: {title}.</strong>{' '}
                  {body}
                </li>
              ))}
            </ul>
            <h4 className="font-display text-lg text-green-deep dark:text-gold mb-3">
              Stage 2 scientific sensors
            </h4>
            <ul className="space-y-3 mb-6">
              {STAGE2_SENSORS.map(({ title, body }) => (
                <li key={title} className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
                  <strong className="text-green-deep dark:text-gold">{title}.</strong> {body}
                </li>
              ))}
            </ul>
            <BulletList
              items={[
                'Public feeds show the area name only — Myrtle Grove / Wilkinson Canal — never exact GPS coordinates or private lease names.',
                'Side-by-side overlays compare Camp Innisfree with NOAA Grand Isle (8761724) and USGS Wilkinson Bayou (292939089544400), with clear datum labels.',
              ]}
            />
          </ScienceDetails>

          <ScienceDetails
            title="Itemized budgets and operating costs"
            lead="Stage 1 and Stage 2 line items, yearly upkeep, and the coastal classroom plan."
          >
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-8">
              <div>
                <h4 className="font-display text-lg text-green-deep dark:text-gold mb-1">Stage 1 budget</h4>
                <p className="font-serif text-xs text-text-mid dark:text-cream/60 mb-3 uppercase tracking-widest">
                  $3,500 fundraising goal
                </p>
                <div className="divide-y divide-green-water/15 dark:divide-cream/10">
                  {STAGE1_BUDGET.map(({ item, amount }) => (
                    <div key={item} className="flex justify-between gap-4 py-3">
                      <span className="font-serif text-sm text-text-dark dark:text-cream/80">{item}</span>
                      <span className="font-serif text-sm text-amber-700 dark:text-amber shrink-0">{amount}</span>
                    </div>
                  ))}
                </div>
                <p className="font-serif text-xs text-text-mid dark:text-cream/70 mt-4">
                  Itemized range $2,359–$3,609. Covers hardware, modular solar, the NAVD88 survey, and Year 1 Starlink. Excludes tax and shipping.
                </p>
              </div>
              <div>
                <h4 className="font-display text-lg text-green-deep dark:text-gold mb-1">Stage 2 budget</h4>
                <p className="font-serif text-xs text-text-mid dark:text-cream/60 mb-3 uppercase tracking-widest">
                  $4,500 fundraising goal
                </p>
                <div className="divide-y divide-green-water/15 dark:divide-cream/10">
                  {STAGE2_BUDGET.map(({ item, amount }) => (
                    <div key={item} className="flex justify-between gap-4 py-3">
                      <span className="font-serif text-sm text-text-dark dark:text-cream/80">{item}</span>
                      <span className="font-serif text-sm text-amber-700 dark:text-amber shrink-0">{amount}</span>
                    </div>
                  ))}
                </div>
                <p className="font-serif text-xs text-text-mid dark:text-cream/70 mt-4">
                  Itemized range $3,956–$4,811. Combined full-build goal: $8,000. Prices checked November 2026; exclude tax and shipping.
                </p>
              </div>
            </div>
            <h4 className="font-display text-lg text-green-deep dark:text-gold mb-3">
              Ongoing costs and classroom use
            </h4>
            <BulletList
              items={[
                'Annual operating cost is about $757–$857 for Starlink Roam, optional WeatherLink Pro, and upkeep.',
                'About 38–45 Live Data Members at $20/year cover those costs; extra dollars fund military family fishing trips and coastal projects.',
                'Camp Innisfree is also planned as a working coastal classroom for local high school and university students and faculty.',
              ]}
            />
          </ScienceDetails>

          <div className="glass-card dark:glass-card--dark p-8">
            <h3 className="font-display text-2xl text-green-deep dark:text-gold mb-1">
              Partner with Bayou Charity
            </h3>
            <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed mb-6">
              Three ways to help put local eyes and science on Wilkinson Canal.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="rounded-xl border border-amber/30 bg-amber/10 p-5">
                <h4 className="font-display text-lg text-green-deep dark:text-gold mb-2">Launch Stage 1 · $3,500</h4>
                <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
                  Live 4K video, off-grid solar, and a surveyed NAVD88 marker.
                </p>
              </div>
              <div className="rounded-xl border border-green-water/20 dark:border-cream/10 p-5">
                <h4 className="font-display text-lg text-green-deep dark:text-gold mb-2">Sponsor a sensor · $500+</h4>
                <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
                  Solar, BaroTROLL, Davis weather suite, or Aqua TROLL 200.
                </p>
              </div>
              <div className="rounded-xl border border-green-water/20 dark:border-cream/10 p-5">
                <h4 className="font-display text-lg text-green-deep dark:text-gold mb-2">Founding member · $20/yr</h4>
                <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
                  Live portal charts that keep the station running year after year.
                </p>
              </div>
            </div>
            <div className="flex flex-col sm:flex-row gap-3">
              <a
                href={ZEFFY_CAMPAIGN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center font-serif font-semibold text-green-deep bg-amber rounded-full px-6 py-3 hover:bg-[#d4802e] transition-colors"
              >
                Give to Stage 1
              </a>
              <Link
                href="/members"
                className="inline-flex items-center justify-center font-serif font-semibold text-amber border border-amber rounded-full px-6 py-3 hover:bg-amber hover:text-green-deep transition-colors"
              >
                See membership
              </Link>
            </div>
          </div>

          <div className="glass-card dark:glass-card--dark p-6">
            <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
              Independent Bayou Charity field observatory — not an official NOAA CO-OPS tide station.
              Data and video are for information, recreation, and education, not navigation or
              safety-of-life decisions.
            </p>
            <p className="font-serif text-sm text-text-mid dark:text-cream/70 mt-3">
              Questions:{' '}
              <a href="mailto:kyle.rockefeller@bayoucharity.org" className="text-amber hover:underline">
                kyle.rockefeller@bayoucharity.org
              </a>
            </p>
          </div>
        </article>
      </div>
    </section>
  );
}
