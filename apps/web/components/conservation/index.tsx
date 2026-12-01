// Conservation — Server Component
// Public essay. Reachable at /conservation. Not in the main nav yet.

import type { ReactNode } from 'react';

const SOURCES = [
  {
    label: 'NWS Lake Charles, Jan 20-24 2025',
    href: 'https://www.weather.gov/lch/20250120-24',
  },
  {
    label: 'LDWF update on cold-weather fish mortality, Feb 7 2025',
    href: 'https://www.wlf.louisiana.gov/news/ldwf-updates-lwfc-on-cold-weatherrelated-fish-mortality-in-louisiana-coastal-waters',
  },
  {
    label: 'LDWF preliminary freeze assessment (PDF)',
    href: 'https://www.wlf.louisiana.gov/assets/NEWSROOM/February_2025/Jan-2025-Freeze-Preliminary-assessment-no-table---0205625-for-PDF.pdf',
  },
  {
    label: 'NOLA.com report',
    href: 'https://www.nola.com/news/environment/louisiana-fishing-weather-snow-trout-redfish/article_93b57f16-e572-11ef-a236-4353fba60f0f.html',
  },
  {
    label: 'LDWF new speckled trout regulations, Nov 20 2023',
    href: 'https://www.wlf.louisiana.gov/news/new-speckled-trout-regulations-go-into-effect-november-20',
  },
  {
    label: 'LDWF spotted seatrout page',
    href: 'https://www.wlf.louisiana.gov/page/spotted-seatrout',
  },
  {
    label: 'LDWF new red drum regulations, June 20 2024',
    href: 'https://www.wlf.louisiana.gov/news/new-red-drum-regulations-go-into-effect-june-20',
  },
  {
    label: '2026 Louisiana Recreational Fishing Regulations',
    href: 'https://www.wlf.louisiana.gov/assets/Resources/Publications/Regulations/26LAFW.pdf',
  },
  {
    label: 'Release Over 20',
    href: 'https://releaseover20.org/',
  },
  {
    label: 'Alaska Dept of Fish and Game on the catch-and-release ethic (Pinchot 1936, Wulff 1939)',
    href: 'https://www.adfg.alaska.gov/index.cfm?adfg=wildlifenews.view_article&articles_id=89',
  },
] as const;

function ExternalLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className="text-amber hover:underline break-all"
    >
      {children}
    </a>
  );
}

export default function Conservation() {
  return (
    <article id="conservation" className="py-16 px-4">
      <div className="glass-card p-6 md:p-10 max-w-3xl mx-auto">
        <h1 className="font-display text-4xl md:text-5xl text-green-deep dark:text-gold mb-6">
          Taking Care of the Water
        </h1>

        <div className="space-y-4 text-base text-text-dark dark:text-cream/90 leading-relaxed [&_p:not(.font-display)]:font-serif">
          <p>
            I&apos;m Kyle Rockefeller. I fish and work these waters around Myrtle Grove and Wilkinson Canal, in Port Sulphur, Plaquemines Parish. Capt. John MacMurray of Approach Angling Co., Bayou Charity&apos;s resident fly fishing guide, has inspired me to get informed about conservation. He is a licensed guide and an FFI certified casting instructor. In fall and winter he guides the Louisiana coastal marsh for redfish; from April through September, the Greater Yellowstone out of Jackson Hole, Wyoming. His approach, in his own words: &ldquo;put people on fish, take care of the water, and let the experience speak for itself.&rdquo; The marsh is not scenery behind the cast. Taking care of the water is part of the fishing.
          </p>

          <h2 className="font-display text-2xl md:text-3xl text-green-deep dark:text-gold pt-6">
            Not wasting the catch
          </h2>
          <p>
            We love Louisiana roots, culture, and food, and a fish supper is part of who we are. Enjoy it. Revere it. Cook what you keep, and keep only what you&apos;ll eat. Be mindful that every life taken has a purpose.
          </p>
          <blockquote className="my-8 border-l-4 border-gold pl-5">
            <p className="font-display text-2xl md:text-3xl italic text-green-deep dark:text-gold leading-snug">
              We only kill what we eat.
            </p>
          </blockquote>
          <p>
            These amazing, beautiful fish are gifts we receive, and we treat them that way.
          </p>

          <h2 className="font-display text-2xl md:text-3xl text-green-deep dark:text-gold pt-6">
            A conservation mindset
          </h2>
          <p>
            I borrowed this mindset from fly fishermen: light impact on the marsh, reverence for the environment, and a connection to everything around you. It is not about a meat haul, or a pile of fish on the ground to prove greatness or feed a big ego. It is about the experience, connecting to nature, and enjoying time with family.
          </p>
          <p>
            That ethic belongs to all traditional fishing: fly, spin, spearfishing, and bow fishing. With a rod, it can mean enjoying the fight and letting the fish go to live and fight another day, as Gifford Pinchot wrote in 1936. Lee Wulff later said a game fish is too valuable to be caught only once. With a spear or a bow, it means knowing your target and taking only what you&apos;ll eat. Same respect. Different tools.
          </p>
          <p>
            This is the message I want Bayou Family Fishing, our members&apos; club (BFF), to carry. BFF members can access boats, attend events, get discounts on charters, and support our community. When we teach fishing, we already teach catch-and-release along with the basics.
          </p>

          <h2 className="font-display text-2xl md:text-3xl text-green-deep dark:text-gold pt-6">
            The freeze, and the rules that followed
          </h2>
          <p>
            In January 2025, a hard freeze and historic snowstorm hit our coast. The National Weather Service in Lake Charles called January 20 to 24 a record snowfall and record cold. Snow fell as far south as Grand Isle. When saltwater stays below 40 degrees for more than a day, fish can die. The Louisiana Department of Wildlife and Fisheries (LDWF) found water below 40 in every coastal basin, and as low as 32 in some shallow water. By February 6, they had investigated about 77 fish kills and counted roughly 12,552 speckled trout and 6,568 redfish among the dead. The highest trout losses they observed were in the Terrebonne and Timbalier Basin; the highest redfish losses were in the Barataria Basin, close to home for us in Plaquemines. LDWF said the full effect may not show for a year or two.
          </p>
          <p>
            Louisiana had already tightened the rules to help these fish recover. On November 20, 2023, the speckled trout limit went from 25 fish at 12 inches to 15 a day, 13 to 20 inches, with only two fish over 20 inches allowed in that limit. Those rules sunset January 1, 2028, unless the Wildlife and Fisheries Commission changes them after a stock assessment. On June 20, 2024, the redfish limit went from five fish, 16 to 27 inches with one over 27 allowed, to four a day, 18 to 27 inches, with none over 27. LDWF made that change because the red drum stock was being overfished. Check current rules with LDWF before you go:{' '}
            <ExternalLink href="https://www.wlf.louisiana.gov/page/recreational-saltwater-finfish">
              Recreational Saltwater Finfish
            </ExternalLink>
            .
          </p>
          <p>
            The law still lets you keep two speckled trout over 20 inches. Many of us are choosing to let every one of those big trout go.{' '}
            <ExternalLink href="https://releaseover20.org/">Release Over 20</ExternalLink>
            , a nonprofit campaign started by angler David Fladd, asks fishermen to release all speckled trout over 20 inches even when the regulations allow keeping them. The bigger trout are usually the fish this fishery needs most in the water.
          </p>
          <p>
            That is the mindset I want us to live by on this coast, and the one I hope we pass along.
          </p>

          <p className="font-display text-xl md:text-2xl text-center text-green-deep dark:text-gold leading-snug mt-10 pt-8 border-t border-gold/50">
            Help preserve the fisheries for the next generation and beyond.
          </p>

          <h2 className="font-display text-2xl md:text-3xl text-green-deep dark:text-gold pt-10">
            Sources
          </h2>
          <ul className="list-disc pl-5 space-y-3 font-serif text-sm">
            {SOURCES.map((source) => (
              <li key={source.href} className="break-words">
                {source.label}
                {': '}
                <ExternalLink href={source.href}>{source.href}</ExternalLink>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </article>
  );
}
