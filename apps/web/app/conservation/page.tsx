// Conservation page — App Router Server Component
// Nav padding rule: interior page → pt-24
// Not linked from the main nav until Kyle chooses a place for it.

import type { Metadata } from 'next';
import Conservation from '@/components/conservation';
import PageBackground from '@/components/shared/PageBackground';

const DESCRIPTION =
  'I\'m Kyle Rockefeller. I fish and work these waters around Myrtle Grove and Wilkinson Canal, in Port Sulphur, Plaquemines Parish. Capt. John MacMurray of Approach Angling Co., Bayou Charity\'s resident fly fishing guide, has inspired me to get informed about conservation. He is a licensed guide and an FFI certified casting instructor. In fall and winter he guides the Louisiana coastal marsh for redfish; from April through September, the Greater Yellowstone out of Jackson Hole, Wyoming. His approach, in his own words: "put people on fish, take care of the water, and let the experience speak for itself." The marsh is not scenery behind the cast. Taking care of the water is part of the fishing.';

export const metadata: Metadata = {
  title: 'Conservation | Bayou Charity',
  description: DESCRIPTION,
  openGraph: {
    title: 'Conservation | Bayou Charity',
    description: DESCRIPTION,
    url: 'https://bayoucharity.org/conservation',
    type: 'website',
  },
};

export default function ConservationPage() {
  return (
    <>
      <PageBackground page="conservation" />
      <main className="relative z-10 pt-24">
        <Conservation />
      </main>
    </>
  );
}
