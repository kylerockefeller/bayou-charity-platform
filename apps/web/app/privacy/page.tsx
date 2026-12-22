import Link from 'next/link'

export const metadata = {
  title: 'Privacy Policy — Bayou Charity',
  description:
    'How Bayou Charity collects, uses, and protects your information.',
}

export default function PrivacyPage() {
  return (
    <main className="relative z-10 pt-24 pb-16 px-4">
      <div className="max-w-3xl mx-auto">
        <div className="glass-card dark:glass-card--dark rounded-2xl p-8 md:p-12 bg-[var(--cream)] dark:bg-[var(--green-deep)]">
          {/* Page title */}
          <h1 className="font-playfair text-4xl md:text-5xl text-[var(--green-deep)] dark:text-[var(--gold)] mb-2">
            Privacy Policy
          </h1>
          <p className="font-serif text-[var(--text-mid)] dark:text-[var(--cream)] text-sm mb-10">
            Effective date: [DRAFT — not yet in effect]
          </p>

          <div className="space-y-10 font-serif text-[var(--text-dark)] dark:text-[var(--cream)] leading-relaxed">

            {/* Section 1 */}
            <section>
              <h2 className="font-playfair text-2xl text-[var(--green-deep)] dark:text-[var(--gold)] mb-3">
                1. Information We Collect
              </h2>
              <p className="mb-3">
                When you sign in to Bayou Charity using Google or Facebook, we
                receive basic profile information from those providers — your name, email address,
                and profile photo. We store only what&apos;s needed to create and manage your account.
              </p>
              <p className="mb-3">
                If you use the Members Portal, we also collect the content you voluntarily
                contribute: fishing trip photos, pin locations, species caught, captions, and
                comments.
              </p>
              <p className="mb-3">
                We do not collect payment information, Social Security numbers, or sensitive
                personal data.
              </p>
              <p>
                Like most websites, our site and the services that run it automatically receive
                some technical information whenever you visit — such as your device&apos;s IP
                address, browser type, the page you asked for, and the date and time. We use this
                only to keep the site working and secure, not to build a profile of you. See
                Sections 3, 5 and 7.
              </p>
            </section>

            {/* Section 2 */}
            <section>
              <h2 className="font-playfair text-2xl text-[var(--green-deep)] dark:text-[var(--gold)] mb-3">
                2. How We Use Your Information
              </h2>
              <ul className="list-disc list-inside space-y-2 mb-3">
                <li>Create and manage your member account</li>
                <li>Display your pins and posts to other members on the community map and feed</li>
                <li>Send admin notifications and service communications</li>
                <li>Respond to your questions and requests</li>
                <li>Improve the site and member experience over time</li>
              </ul>
              <p>
                We do not sell, rent, or share your personal information with third parties for
                marketing purposes.
              </p>
            </section>

            {/* Section 3 */}
            <section>
              <h2 className="font-playfair text-2xl text-[var(--green-deep)] dark:text-[var(--gold)] mb-3">
                3. How We Store Your Information
              </h2>
              <p className="mb-3">
                Your account data is stored in a secure cloud database hosted by{' '}
                <a
                  href="https://supabase.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--amber)] hover:underline"
                >
                  Supabase
                </a>
                . Our website is delivered through{' '}
                <a
                  href="https://www.cloudflare.com/privacypolicy/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--amber)] hover:underline"
                >
                  Cloudflare
                </a>
                . Both services keep ordinary technical server logs (for example, IP address,
                browser type, pages requested and timestamps) to keep the site running and
                secure. All data is transmitted over encrypted HTTPS connections. Access to the
                account database is restricted by role-based security policies — only you and
                authorized administrators can access your account data.
              </p>
              <p>
                We retain your data as long as your account is active. You may request deletion at
                any time (see Section 8).
              </p>
            </section>

            {/* Section 4 */}
            <section>
              <h2 className="font-playfair text-2xl text-[var(--green-deep)] dark:text-[var(--gold)] mb-3">
                4. Third-Party Login Providers
              </h2>
              <p className="mb-3">
                We support sign-in via{' '}
                <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--amber)] hover:underline"
                >
                  Google
                </a>{' '}
                and{' '}
                <a
                  href="https://www.facebook.com/policy.php"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--amber)] hover:underline"
                >
                  Facebook
                </a>
                . Their privacy policies govern how they handle your data on their platforms.
              </p>
              <p>
                Bayou Charity only receives basic profile information from these providers. We do not receive
                passwords or payment information.
              </p>
            </section>

            {/* Section 5 */}
            <section>
              <h2 className="font-playfair text-2xl text-[var(--green-deep)] dark:text-[var(--gold)] mb-3">
                5. Counting Visits to Our Website
              </h2>
              <p className="mb-3">
                We&apos;d like to know how many people find our website, which pages are helpful,
                and where visitors come from, so we can tell whether our outreach is working. To
                do that we use Cloudflare Web Analytics, a privacy-focused counting tool run by{' '}
                <a
                  href="https://www.cloudflare.com/privacypolicy/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--amber)] hover:underline"
                >
                  Cloudflare
                </a>
                .
              </p>
              <p className="mb-3">
                It adds up totals — not people. Here is what gets counted:
              </p>
              <ul className="list-disc list-inside space-y-2 mb-3">
                <li>page views and visits</li>
                <li>which website or link sent you here (for example, &quot;facebook.com&quot;), when there is one</li>
                <li>the country you are visiting from</li>
                <li>the general type of device, browser and operating system you use</li>
                <li>how quickly our pages load</li>
              </ul>
              <p className="mb-3">
                What it does <strong>not</strong> do: it does not use cookies or store anything on
                your device, does not follow you from one website to another, does not build a
                profile of you, and does not use your IP address to identify you. We see only
                combined totals and cannot look up what any one person did. We do not use this
                information for advertising and we do not sell it.
              </p>
              <p className="mb-3">
                We switch the counter off on the sign-in page and in the Members Portal. If you
                move from a public page into the Members Portal without reloading the page, the
                counter may record only the page address (for example, &quot;/members/feed&quot;)
                as one more page view — never your name, account or anything you post.
              </p>
              <p>
                Some browsers and ad blockers stop the counter from running, so our totals are
                only estimates.
              </p>
            </section>

            {/* Section 6 */}
            <section>
              <h2 className="font-playfair text-2xl text-[var(--green-deep)] dark:text-[var(--gold)] mb-3">
                6. Cookies and Browser Storage
              </h2>
              <p className="mb-3">
                We use session cookies to keep you signed in while you use the site. We do not use
                advertising cookies, tracking pixels, or third-party analytics cookies. Our visit
                counter described in Section 5 does not use cookies.
              </p>
              <p className="mb-3">
                Some features save small preferences in your own browser, such as your light or
                dark display choice and the map style you pick in the Members Portal. These stay
                on your device and are not used to track you.
              </p>
              <p>
                A few services we use for donations, volunteer and shop sign-up forms, and video
                (see Section 7) run in their own frames on our pages. They may set their own
                cookies under their own policies.
              </p>
            </section>

            {/* Section 7 */}
            <section>
              <h2 className="font-playfair text-2xl text-[var(--green-deep)] dark:text-[var(--gold)] mb-3">
                7. Other Services on Our Site
              </h2>
              <p className="mb-3">
                To run the site we rely on a few outside services. When your browser loads their
                content, they can see standard technical information such as your IP address and
                browser type, under their own privacy policies.
              </p>
              <ul className="list-disc list-inside space-y-2 mb-3">
                <li>
                  <strong>Cloudflare</strong> — delivers and protects our website and provides the
                  visit counter (Section 5).
                </li>
                <li>
                  <strong>Supabase</strong> — stores account and Members Portal data (Section 3).
                </li>
                <li>
                  <strong>Zeffy</strong> — handles donations, memberships and sign-up forms in a
                  frame on our Donate, Shop and Volunteer pages. Bayou Charity does not receive or
                  store your card details. See{' '}
                  <a
                  href="https://support.zeffy.com/privacy-policy-6d7zh"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--amber)] hover:underline"
                >
                  Zeffy’s privacy policy
                </a>
                  .
                </li>
                <li>
                  <strong>YouTube (privacy-enhanced mode, youtube-nocookie.com)</strong> — plays
                  videos on the homepage and on a guide page. The homepage player stays
                  unloaded until you press play. See{' '}
                  <a
                  href="https://policies.google.com/privacy"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[var(--amber)] hover:underline"
                >
                  Google’s privacy policy
                </a>
                  .
                </li>
                <li>
                  <strong>Maps and map data</strong> — maps on our site load map pictures from
                  Esri (server.arcgisonline.com) and OpenStreetMap, and the Members Portal map
                  also uses NOAA nautical charts and a place-search service from OpenStreetMap
                  (Nominatim). The map code and its icons are loaded from unpkg.com.
                </li>
                <li>
                  <strong>Weather</strong> — the Members Portal weather widget gets forecasts from
                  Open-Meteo.
                </li>
                <li>
                  <strong>Google and Facebook</strong> — only if you choose to sign in with them
                  (Section 4).
                </li>
              </ul>
              <p>
                We do not sell your personal information or share it with these services for
                marketing.
              </p>
            </section>

            {/* Section 8 */}
            <section>
              <h2 className="font-playfair text-2xl text-[var(--green-deep)] dark:text-[var(--gold)] mb-3">
                8. Your Rights
              </h2>
              <p className="mb-3">
                You have the right to request a copy of your data, correct inaccurate information,
                or have your account and associated data deleted. To exercise any of these rights,
                email us at{' '}
                <a
                  href="mailto:kyle@bayoucharity.org"
                  className="text-[var(--amber)] hover:underline"
                >
                  kyle@bayoucharity.org
                </a>{' '}
                or visit our{' '}
                <Link href="/data-deletion" className="text-[var(--amber)] hover:underline">
                  data deletion page
                </Link>
                .
              </p>
              <p>We will respond to all requests within 30 days.</p>
            </section>

            {/* Section 9 */}
            <section>
              <h2 className="font-playfair text-2xl text-[var(--green-deep)] dark:text-[var(--gold)] mb-3">
                9. Children&apos;s Privacy
              </h2>
              <p>
                We do not knowingly collect personal information from children under 13. If you
                believe a child under 13 has provided us with their information, please contact us
                at{' '}
                <a
                  href="mailto:kyle@bayoucharity.org"
                  className="text-[var(--amber)] hover:underline"
                >
                  kyle@bayoucharity.org
                </a>{' '}
                and we will delete it promptly.
              </p>
            </section>

            {/* Section 10 */}
            <section>
              <h2 className="font-playfair text-2xl text-[var(--green-deep)] dark:text-[var(--gold)] mb-3">
                10. Changes to This Policy
              </h2>
              <p>
                If we update this privacy policy, the revised version will be posted on this page
                and is effective immediately upon posting. We encourage you to check back
                periodically.
              </p>
            </section>

            {/* Contact */}
            <section>
              <h2 className="font-playfair text-2xl text-[var(--green-deep)] dark:text-[var(--gold)] mb-3">
                Contact
              </h2>
              <address className="not-italic space-y-1">
                <p className="font-semibold">Bayou Charity</p>
                <p>
                  <a
                    href="mailto:kyle@bayoucharity.org"
                    className="text-[var(--amber)] hover:underline"
                  >
                    kyle@bayoucharity.org
                  </a>
                </p>
                <p>
                  <a href="tel:5045411838" className="text-[var(--amber)] hover:underline">
                    504-541-1838
                  </a>
                </p>
                <p>Louisiana, USA</p>
              </address>
            </section>
          </div>

          {/* Back to Home */}
          <div className="mt-12 pt-8 border-t border-[var(--green-water)]/30">
            <Link
              href="/"
              className="inline-flex items-center gap-2 text-[var(--amber)] hover:text-[var(--gold)] transition-colors font-serif"
            >
              <span aria-hidden="true">←</span> Back to Home
            </Link>
          </div>
        </div>
      </div>
    </main>
  )
}
