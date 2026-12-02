import Image from 'next/image';
import Link from 'next/link';

// Draft page for Kyle to review. Media slots stay empty until he supplies files.
// Do not pull photos or video from approachangling.com.

function GuideClip({
  src,
  poster,
  width,
  height,
  label,
}: {
  src: string
  poster: string
  width: number
  height: number
  label: string
}) {
  return (
    <div className="overflow-hidden rounded-lg" style={{ aspectRatio: `${width} / ${height}` }}>
      <img
        src={poster}
        alt={label}
        width={width}
        height={height}
        className="hidden h-full w-full object-cover motion-reduce:block"
      />
      <video
        autoPlay
        loop
        muted
        playsInline
        preload="metadata"
        poster={poster}
        width={width}
        height={height}
        aria-label={label}
        className="h-full w-full object-cover motion-reduce:hidden"
      >
        <source src={src} type="video/mp4" />
      </video>
    </div>
  )
}

const CONTACT_LINKS = [
  { text: 'approachangling.com', href: 'https://approachangling.com' },
  { text: 'approachangling.com/louisiana', href: 'https://approachangling.com/louisiana' },
  { text: '307-453-1189', href: 'tel:+13074531189' },
  { text: 'info@approachangling.com', href: 'mailto:info@approachangling.com' },
  {
    text: 'Instagram: @approachanglingcompany',
    href: 'https://www.instagram.com/approachanglingcompany',
  },
];

export default function JohnMacMurrayGuide() {
  return (
    <section id="john-macmurray" className="py-0 min-h-screen">

      {/* Hero matches Donate: eyebrow, display title, gold rule, serif lede on the skyline */}
      <div className="py-20 px-4 text-center">
        <p className="font-accent text-amber text-lg mb-1">Resident Guide</p>
        <h1
          className="font-display text-5xl md:text-6xl text-white mb-4"
          style={{ textShadow: '0 2px 12px rgba(13,43,62,0.7)' }}
        >
          Capt. John <em>MacMurray</em>
        </h1>
        <div className="w-16 h-0.5 bg-gold mx-auto mb-6" />
        <p
          className="font-serif text-cream/90 max-w-2xl mx-auto leading-relaxed text-lg"
          style={{ textShadow: '0 1px 6px rgba(13,43,62,0.6)' }}
        >
          Capt. John MacMurray of Approach Angling Co. is Bayou Charity&apos;s resident fly
          fishing guide. He is a licensed guide and an FFI certified casting instructor. In fall
          and winter he guides the Louisiana coastal marsh for redfish. From April through
          September he guides the Greater Yellowstone, out of Jackson Hole, Wyoming.
        </p>
      </div>

      {/* Same two-column shell as Donate: sticky card left, stacked cards right */}
      <div className="container mx-auto px-4 max-w-6xl pb-20">
        <div className="grid grid-cols-1 md:grid-cols-[420px_1fr] gap-12 mt-8" style={{ alignItems: 'start' }}>

          <div className="md:sticky md:top-28 self-start glass-card p-8">
            <h2 className="font-display text-2xl text-gold mb-1">Approach Angling Co.</h2>
            <p className="font-serif text-sm text-text-mid dark:text-cream/70 mb-4 leading-relaxed">
              Capt. John MacMurray. Licensed guide. FFI certified casting instructor.{' '}
              <a
                href="https://www.google.com/maps?cid=3054594774880952712"
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber hover:underline"
              >
                5.0 Google rating
              </a>.
              <br />
              <a
                href="https://approachangling.com"
                target="_blank"
                rel="noopener noreferrer"
                className="text-amber hover:underline"
              >
                approachangling.com
              </a>
            </p>

            <div className="mb-4">
              <h3 className="font-display text-lg text-green-deep dark:text-gold mb-1">
                Casting &amp; fly fishing instruction
              </h3>
              <p className="font-serif text-sm text-text-mid dark:text-cream/70 leading-relaxed">
                John is an FFI certified casting instructor. His Louisiana trips are built around personalized instruction, whether you&apos;re making your first saltwater fly cast or you&apos;re an experienced angler looking to chase your next trophy fish.
              </p>
              <p className="font-serif text-sm text-text-mid dark:text-cream/70 leading-relaxed mt-2">
                Prime redfish season runs October through December. A 9/10-weight fly rod and reel is available, and flies and terminal tackle are included.
              </p>
              <p className="font-serif text-xs text-text-mid dark:text-cream/60 mt-2">
                From approachangling.com
              </p>
              <ul className="mt-3 list-disc space-y-1 pl-4 font-serif text-sm text-text-mid dark:text-cream/70 leading-relaxed">
                <li>For anyone interested in coming down in January: if a member books a trip, Bayou Charity will pay for casting instruction if they want to do one before the trip, and Bayou Charity will sponsor a significant portion of the cost of the trip.</li>
                <li>Bayou Charity has discounts for trips with John.</li>
              </ul>
            </div>

            <div className="bg-amber/10 border border-amber/30 rounded-xl p-4 mb-4">
              <p className="font-serif text-sm text-text-dark dark:text-cream leading-relaxed">
                Bayou Charity does not take a commission or receive any payment from bookings.
              </p>
            </div>

            <div className="rounded-xl overflow-hidden border border-green-water/20 dark:border-cream/10">
              <Image
                src="/Photos/Skyline Marsh golden hue.jpg"
                alt="Marsh and bayou at sunset in Plaquemines Parish"
                width={1920}
                height={887}
                sizes="(max-width: 768px) 100vw, 420px"
                className="aspect-[4/3] h-auto w-full object-cover object-[center_35%]"
              />
            </div>

            <div className="mt-4">
              {CONTACT_LINKS.map(({ text, href }) => (
                <a
                  key={text}
                  href={href}
                  target={href.startsWith('http') ? '_blank' : undefined}
                  rel="noopener noreferrer"
                  className="font-serif text-sm text-amber hover:underline flex items-center min-h-[36px]"
                >
                  {text}
                </a>
              ))}
              <Link
                href="/donate"
                className="font-serif text-sm text-amber hover:underline flex items-center min-h-[36px]"
              >
                Back to Donate
              </Link>
            </div>
          </div>

          <div className="space-y-8">

            <div className="glass-card p-6">
              <h2 className="font-display text-2xl text-green-deep dark:text-gold mb-1">Preserving the Marsh</h2>
              <p className="font-serif text-xs text-text-mid dark:text-cream/60 mb-4 uppercase tracking-widest">
                Fly fishing conservation
              </p>
              <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed mb-4">
                His approach, in his own words, put people on fish, take care of the water, and let the experience speak for itself.
              </p>
              <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed mb-2">
                &ldquo;Fly fishing with John has inspired me to see the marsh in a different way. It reinforced that every moment out there is special, we don&rsquo;t have to bring home a haul of meat to be successful on the water. As long as we are connecting with God&rsquo;s grandeur, the habitat, and all that it holds, the day is ours.&rdquo;
              </p>
              <p className="font-serif text-sm text-text-mid dark:text-cream/60">
                — Kyle
              </p>
            </div>

            <div className="glass-card--dark p-8 rounded-xl">
              <h3 className="font-display text-xl text-gold mb-2">Redfish on the flats</h3>
              <p className="font-serif text-xs text-cream/60 mb-4 uppercase tracking-widest">
                Coastal marsh
              </p>
              <p className="font-serif text-sm text-cream/95 leading-relaxed mb-4">
                In fall and winter he guides the Louisiana coastal marsh for redfish. The fish are in the 6–12 pound class, and they show on an incoming tide. This is shallow water: redfish on tailing flats, a skiff, and a push-pole so the boat can move in quietly.
              </p>
              <p className="font-serif text-sm text-cream/95 leading-relaxed">
                The marsh is worth learning, not only fishing. Louisiana&apos;s coast is losing land. What remains still raises fish and softens storms. Touring the marsh with John is one of the best ways to show why conserving our resources for the next generation is so important.
              </p>
            </div>

            <div className="glass-card p-8 rounded-xl">
              <h3 className="font-display text-xl text-green-deep dark:text-gold mb-2">Learn the cast</h3>
              <p className="font-serif text-xs text-text-mid dark:text-cream/60 mb-4 uppercase tracking-widest">
                Fly fishing instruction
              </p>
              <p className="font-serif text-sm text-text-dark dark:text-cream/80 leading-relaxed">
                Capt. MacMurray is an FFI certified casting instructor with Fly Fishers International. He guides with a fly rod on the Louisiana marsh in the cool months, and on the Greater Yellowstone from April through September.
              </p>
            </div>

            <div className="glass-card--dark p-8 rounded-xl">
              <h3 className="font-display text-xl text-gold mb-2">Our resident fly fishing guide</h3>
              <p className="font-serif text-sm text-cream/95 leading-relaxed mb-4">
                When Bayou Charity talks about a fly rod, this is the guide we mean. Capt. John MacMurray of Approach Angling Co. is our resident expert: a licensed guide and an FFI certified casting instructor, on the water in both seasons of his year.
              </p>
              <p className="font-serif text-sm text-cream/95 leading-relaxed">
                Fall and winter: Louisiana coastal marsh, redfish. April through September: Greater Yellowstone and Jackson Hole, Wyoming.
              </p>
            </div>

            <div className="glass-card p-8 rounded-xl">
              <h3 className="font-display text-xl text-green-deep dark:text-gold mb-4">Photos</h3>
              <div className="grid grid-cols-2 items-start gap-2">
                <Image
                  src="/images/guides/john-macmurray/marsh-pelicans.jpg"
                  alt="White pelicans resting on a shell bar in the Louisiana marsh"
                  width={1600}
                  height={739}
                  sizes="(max-width: 768px) 100vw, 560px"
                  className="col-span-2 h-auto w-full rounded-lg"
                />
                <Image
                  src="/images/guides/john-macmurray/marsh-aerial-channels.jpg"
                  alt="Aerial view of marsh channels and golden grass near Port Sulphur"
                  width={1600}
                  height={899}
                  sizes="(max-width: 768px) 45vw, 280px"
                  className="h-auto w-full rounded-lg"
                />
                <Image
                  src="/images/guides/john-macmurray/redfish-tail-detail.jpg"
                  alt="Close-up of a redfish tail fin over blue water"
                  width={1600}
                  height={1067}
                  sizes="(max-width: 768px) 45vw, 280px"
                  className="h-auto w-full rounded-lg"
                />
                <Image
                  src="/images/guides/john-macmurray/boat-ramp-sunset.jpg"
                  alt="Flats skiff at the Port Sulphur boat ramp at sunset"
                  width={1600}
                  height={1067}
                  sizes="(max-width: 768px) 45vw, 280px"
                  className="h-auto w-full rounded-lg"
                />
                <Image
                  src="/images/guides/john-macmurray/kyle-and-john-redfish.jpg"
                  alt="Kyle and John McMurray holding a big redfish on a flats boat"
                  width={2048}
                  height={1536}
                  sizes="(max-width: 768px) 45vw, 280px"
                  className="h-auto w-full rounded-lg"
                />
                <Image
                  src="/images/guides/john-macmurray/marsh-shoreline.jpg"
                  alt="Mangrove shoreline in the Louisiana marsh"
                  width={739}
                  height={1600}
                  sizes="(max-width: 768px) 45vw, 280px"
                  className="h-auto w-full rounded-lg"
                />
                <Image
                  src="/images/guides/john-macmurray/john-redfish.jpg"
                  alt="Capt. John holding a big redfish on the boat in the marsh"
                  width={1600}
                  height={901}
                  sizes="(max-width: 768px) 45vw, 280px"
                  className="h-auto w-full rounded-lg"
                />
              </div>
            </div>

            <div className="glass-card--dark p-8 rounded-xl">
              <h3 className="font-display text-xl text-gold mb-4">Video</h3>
              <GuideClip
                src="/images/guides/john-macmurray/flats-ride-loop.mp4"
                poster="/images/guides/john-macmurray/flats-ride-poster.jpg"
                width={960}
                height={720}
                label="Kyle and John on the boat in the marsh"
              />
            </div>

          </div>
        </div>
      </div>
    </section>
  );
}
