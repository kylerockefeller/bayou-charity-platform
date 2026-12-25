import Image from 'next/image';
import Link from 'next/link';
import { BrochureActions } from '@/components/science/BrochureActions';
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

const BUILDING_BLOCKS = [
  {
    number: '1',
    title: '24/7 off-grid live video and piling tide marker',
    body: 'A self-contained modular solar system keeps Starlink Mini and a 4K canal camera broadcasting even when camp power is off, aimed at a high-contrast piling gauge tied to NAVD88.',
  },
  {
    number: '2',
    title: 'Local Fishing Almanac and live telemetry',
    body: 'Stage 2 adds continuous water level, salinity, water temperature, wind, and rainfall for Bayou Charity’s Fishing Almanac, compared against NOAA Grand Isle and USGS Wilkinson Bayou.',
  },
  {
    number: '3',
    title: 'Open, verifiable coastal dataset',
    body: 'CRMS-style water monitoring, documented calibration logs, NOAA CWOP weather reporting, and open data sharing for coastal researchers at LSU, LUMCON, CPRA, and USGS.',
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
          Bayou Charity is building practical coastal tools for anglers, families, and researchers.
          This page is the home for those projects. The first is the Myrtle Grove Tide and Weather
          Station at Camp Innisfree on Wilkinson Canal.
        </p>
      </div>

      <div className="container mx-auto px-4 max-w-6xl pb-20">
        <nav aria-label="Science and Technology projects" className="glass-card p-6 mb-10">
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
          <div className="glass-card overflow-hidden">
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
                A two-stage, donor-funded station that brings 24/7 solar-powered live eyes on the
                water first, then research-grade coastal telemetry, for local anglers, boaters, and
                coastal science.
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

          <div className="glass-card p-8">
            <h3 className="font-display text-2xl text-green-deep dark:text-gold mb-1">
              Distant coastal gauges don’t tell the inland marsh story
            </h3>
            <p className="font-serif text-xs text-text-mid dark:text-cream/60 mb-4 uppercase tracking-widest">
              Why this station matters
            </p>
            <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed mb-4">
              Every angler who fishes the marsh around Myrtle Grove and Wilkinson Canal knows the
              feeling: you check the tide forecast from a far-away coastal buoy like Grand Isle, make
              the run, and find the water doing something completely different. Inland marsh tides
              lag hours behind the coastal stations, and the wind can push water out of the shallow
              ponds or pile it back in, in ways an offshore chart never shows.
            </p>
            <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed mb-4">
              The nearest official NOAA tide gauge sits miles away on the open coast at Grand Isle.
              By the time tidal water works inland through Barataria Basin and up Wilkinson Canal,
              the timing lags hours behind the chart, and the height rarely matches. In South
              Louisiana’s shallow marsh ponds, wind is often the real tide. A stiff north wind can
              blow the water right out of the ponds while a distant gauge still calls for a rising
              tide; a steady southeast push can stack water over the grass for days.
            </p>
            <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
              Bayou Charity is building one dedicated station at Camp Innisfree on Wilkinson Canal,
              near Myrtle Grove. Stage 1 puts a 24/7 live dockside camera on a survey-calibrated
              piling marker so anyone can see local water, wind, fog, and canal conditions before
              leaving the dock. Stage 2 adds research-grade sensors for water level, salinity, water
              temperature, and weather right where people actually fish.
            </p>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-8" style={{ alignItems: 'start' }}>
            <div className="glass-card p-8">
              <h3 className="font-display text-2xl text-green-deep dark:text-gold mb-1">
                Fund Stage 1: eyes on the water
              </h3>
              <p className="font-serif text-xs text-text-mid dark:text-cream/60 mb-4 uppercase tracking-widest">
                Phase 1 / Stage 1 campaign · $3,500 goal
              </p>
              <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed mb-4">
                The Myrtle Grove Tide and Weather Station on Wilkinson Canal is our answer to
                guessing from a distant chart. The current Zeffy campaign funds Phase 1 / Stage 1:
                a live video feed, off-grid solar power, Starlink, and a NAVD88 piling marker.
                Supporters will be able to check real-time canal conditions with their own eyes
                before they ever leave the dock.
              </p>
              <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed mb-4">
                After Stage 1 is on the piling, Stage 2 adds the research-grade instruments that
                measure local tides and water level, wind, water temperature, salinity, and weather.
                Those readings will feed a local Fishing Almanac that pairs station data with marsh
                conditions and catch observations over time. Because the station is built to
                scientific standards, with readings checked against staff gauges and compared with
                NOAA and USGS stations, the data is meant to be verifiable and useful to coastal
                researchers studying marsh health and restoration.
              </p>
              <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed mb-6">
                Your Stage 1 gift puts live local eyes on Wilkinson Canal. The full two-stage build
                is what gives anglers local tides, wind, water conditions, a live look, and an
                almanac that gets smarter every season.
              </p>
              <a
                href={ZEFFY_CAMPAIGN_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center font-serif font-semibold text-green-deep bg-amber rounded-full px-6 py-3 hover:bg-[#d4802e] transition-colors"
              >
                Donate to Stage 1 on Zeffy
              </a>
            </div>

            <div className="glass-card p-6 lg:sticky lg:top-28">
              <h3 className="font-display text-xl text-green-deep dark:text-gold mb-1">
                Stage 1 progress
              </h3>
              <p className="font-serif text-sm text-text-mid dark:text-cream/70 mb-4 leading-relaxed">
                This thermometer tracks Phase 1 / Stage 1 fundraising toward the $3,500 goal for
                live eyes, solar power, Starlink, and the NAVD88 piling marker.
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
              Download or send the fundraising brochure and two-stage build roadmap. It covers
              Stage 1, Stage 2, the budget, and how partners can help.
            </p>
            <BrochureActions />
          </div>

          <div className="glass-card p-8">
            <h3 className="font-display text-2xl text-green-deep dark:text-gold mb-1">
              What supporters are building
            </h3>
            <p className="font-serif text-xs text-text-mid dark:text-cream/60 mb-6 uppercase tracking-widest">
              Built for anglers and coastal science
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {BUILDING_BLOCKS.map(({ number, title, body }) => (
                <div key={number} className="rounded-xl border border-green-water/20 dark:border-cream/10 p-5">
                  <p className="font-display text-amber-700 dark:text-amber text-2xl mb-2">{number}</p>
                  <h4 className="font-display text-lg text-green-deep dark:text-gold mb-2">{title}</h4>
                  <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">{body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card--dark p-8 rounded-xl">
            <h3 className="font-display text-2xl text-gold mb-2">Two-stage build roadmap</h3>
            <p className="font-serif text-sm text-cream/95 leading-relaxed mb-6">
              Single site at Camp Innisfree. Stage 1 comes first so the canal has live eyes and a
              surveyed piling before the scientific suite goes in.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {ROADMAP.map(({ phase, title, body }) => (
                <div key={phase} className="rounded-xl border border-gold/20 bg-green-deep/40 p-5">
                  <p className="font-serif text-xs text-gold uppercase tracking-widest mb-2">{phase}</p>
                  <h4 className="font-display text-lg text-cream mb-2">{title}</h4>
                  <p className="font-serif text-sm text-cream/90 leading-relaxed">{body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-8">
            <h3 className="font-display text-2xl text-green-deep dark:text-gold mb-1">
              Stage 1 hardware
            </h3>
            <p className="font-serif text-xs text-text-mid dark:text-cream/60 mb-6 uppercase tracking-widest">
              Self-contained, always-on value from day one
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 mb-8">
              {STAGE1_HARDWARE.map(({ title, body }) => (
                <div key={title} className="rounded-xl border-l-[3px] border-amber bg-cream dark:bg-green-deep/40 px-4 py-3">
                  <h4 className="font-display text-base text-green-deep dark:text-gold mb-1">{title}</h4>
                  <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">{body}</p>
                </div>
              ))}
            </div>
            <h4 className="font-display text-xl text-green-deep dark:text-gold mb-2">
              How we calibrate the piling marker
            </h4>
            <p className="font-serif text-sm text-text-mid dark:text-cream/70 mb-4">
              Survey-grade NAVD88, not an eyeballed staff.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {CALIBRATION_STEPS.map(({ step, title, body }) => (
                <div key={step} className="rounded-xl border border-green-water/20 dark:border-cream/10 p-5">
                  <p className="font-serif text-xs text-text-mid dark:text-cream/60 uppercase tracking-widest mb-2">{step}</p>
                  <h5 className="font-display text-base text-green-deep dark:text-gold mb-2">{title}</h5>
                  <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">{body}</p>
                </div>
              ))}
            </div>
          </div>

          <div className="glass-card p-8">
            <h3 className="font-display text-2xl text-green-deep dark:text-gold mb-1">
              Stage 2 scientific build-out
            </h3>
            <p className="font-serif text-xs text-text-mid dark:text-cream/60 mb-4 uppercase tracking-widest">
              Automated tide, salinity, and weather suite
            </p>
            <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed mb-4">
              Building on Stage 1’s modular solar power, Starlink Mini link, and NAVD88 piling
              benchmark, Stage 2 adds CRMS-style research-grade water sensors and a hurricane-rated
              weather station. Camp Innisfree becomes a continuous coastal observatory for South
              Louisiana fishermen and coastal scientists.
            </p>
            <ul className="space-y-3 mb-4">
              <li className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
                <strong className="text-green-deep dark:text-gold">In-Situ Aqua TROLL 200.</strong>{' '}
                Titanium logger in a locked PVC stilling well, recording water level referenced to
                NAVD88, salinity, and water temperature.
              </li>
              <li className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
                <strong className="text-green-deep dark:text-gold">In-Situ Rugged BaroTROLL.</strong>{' '}
                Mounted in air above flood height so unvented Aqua TROLL readings stay compensated
                when a cold front passes.
              </li>
              <li className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
                <strong className="text-green-deep dark:text-gold">Davis Vantage Pro2.</strong>{' '}
                Wind speed and direction, rainfall, air temperature, humidity, and NOAA CWOP sharing.
              </li>
            </ul>
            <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
              Public feeds will show the area name only — Myrtle Grove / Wilkinson Canal — never
              exact GPS coordinates or private lease names. Side-by-side overlays will compare Camp
              Innisfree readings with NOAA Grand Isle (8761724) and USGS Wilkinson Bayou
              (292939089544400), with clear datum labels.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="glass-card p-8">
              <h3 className="font-display text-2xl text-green-deep dark:text-gold mb-1">
                Stage 1 budget
              </h3>
              <p className="font-serif text-xs text-text-mid dark:text-cream/60 mb-4 uppercase tracking-widest">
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
                Itemized range $2,359–$3,609. The $3,500 goal covers hardware, modular solar power,
                the NAVD88 piling survey, and Year 1 Starlink. Excludes tax and shipping.
              </p>
            </div>
            <div className="glass-card p-8">
              <h3 className="font-display text-2xl text-green-deep dark:text-gold mb-1">
                Stage 2 budget
              </h3>
              <p className="font-serif text-xs text-text-mid dark:text-cream/60 mb-4 uppercase tracking-widest">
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
                Itemized range $3,956–$4,811. Combined full-build goal: $8,000. Prices checked
                November 2026; exclude tax and shipping.
              </p>
            </div>
          </div>

          <div className="glass-card--dark p-8 rounded-xl">
            <h3 className="font-display text-2xl text-gold mb-2">Built to be self-sustaining</h3>
            <p className="font-serif text-sm text-cream/95 leading-relaxed mb-4">
              After the build, ongoing annual costs run about $757–$857 a year for Starlink Roam,
              optional WeatherLink Pro, and upkeep. About 38–45 Bayou Charity Live Data Members at
              $20 a year cover those operating costs, with every dollar above that funding military
              family fishing trips and coastal projects.
            </p>
            <p className="font-serif text-sm text-cream/95 leading-relaxed">
              Beyond real-time conditions for anglers, Camp Innisfree and the Myrtle Grove station
              are being built as a working coastal classroom. Bayou Charity plans to welcome local
              high school and university students and faculty to use the camp, scientific equipment,
              and boats for hands-on coastal biology, marsh restoration monitoring, and student-led
              field research in Plaquemines Parish.
            </p>
          </div>

          <div className="glass-card p-8">
            <h3 className="font-display text-2xl text-green-deep dark:text-gold mb-1">
              Partner with Bayou Charity
            </h3>
            <p className="font-serif text-xs text-text-mid dark:text-cream/60 mb-6 uppercase tracking-widest">
              Help put real local eyes and science on Wilkinson Canal
            </p>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="rounded-xl border border-amber/30 bg-amber/10 p-5">
                <h4 className="font-display text-lg text-green-deep dark:text-gold mb-2">Launch Stage 1 · $3,500</h4>
                <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
                  Put live 4K video, off-grid solar power, and a surveyed NAVD88 marker on the dock.
                </p>
              </div>
              <div className="rounded-xl border border-green-water/20 dark:border-cream/10 p-5">
                <h4 className="font-display text-lg text-green-deep dark:text-gold mb-2">Sponsor a sensor · $500+</h4>
                <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
                  Underwrite the solar system, BaroTROLL, Davis weather suite, or Aqua TROLL 200.
                </p>
              </div>
              <div className="rounded-xl border border-green-water/20 dark:border-cream/10 p-5">
                <h4 className="font-display text-lg text-green-deep dark:text-gold mb-2">Founding member · $20/yr</h4>
                <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
                  Live portal charts help keep the station self-sustaining year after year.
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

          <div className="glass-card p-6">
            <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
              The Myrtle Grove Tide and Weather Station is an independent, community-funded Bayou
              Charity field observatory. It is not an official NOAA CO-OPS tide station, and
              readings will be labeled with their vertical datum and QA status. Station data and
              video feeds are provided for informational, recreational, and educational use only —
              not for navigation or safety-of-life decisions.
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
