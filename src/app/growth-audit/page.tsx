import Link from 'next/link';
import { selectedMarket } from '@/lib/agency-intake';
import AuditForm from './AuditForm';

export const dynamic = 'force-dynamic';
export const metadata = {
  title: 'Request a growth audit',
  alternates: { canonical: '/growth-audit' },
  robots: { index: false, follow: false },
};

type Query = Promise<{ market?: string | string[] }>;

export default async function GrowthAuditPage({ searchParams }: { searchParams: Query }) {
  const market = selectedMarket((await searchParams).market);
  return (
    <section style={{ maxWidth: 680, margin: '3rem auto', padding: '0 1rem' }}>
      <h1>Request a growth audit</h1>
      {process.env.AGENCY_INTAKE_ENABLED === 'true' ? (
        <AuditForm key={market} market={market} />
      ) : (
        <p>Online audit requests are currently closed. <Link href="/contact">Contact our team</Link> to discuss your goals.</p>
      )}
    </section>
  );
}
