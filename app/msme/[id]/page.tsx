import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import NavBar from '@/components/NavBar';
import HealthCard from '@/components/HealthCard';
import { getScoredMSMEById, getAllScoredMSMEs } from '@/lib/msme-data';

export function generateStaticParams() {
  return getAllScoredMSMEs().map((m) => ({ id: m.id }));
}

export default function MSMEHealthCard({ params }: { params: { id: string } }) {
  const msme = getScoredMSMEById(params.id);
  if (!msme) notFound();

  return (
    <div className="min-h-screen bg-neutral-50">
      <NavBar />
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">

        {/* Breadcrumb */}
        <div className="flex items-center gap-2 text-sm text-neutral-500 mb-6">
          <Link href="/dashboard" className="flex items-center gap-1 hover:text-neutral-900 transition-colors">
            <ArrowLeft className="w-3.5 h-3.5" />
            Dashboard
          </Link>
          <span>/</span>
          <span className="text-neutral-900 font-medium">{msme.businessName}</span>
        </div>

        <HealthCard msme={msme} copilotHref={`/msme/${msme.id}/copilot`} />
      </div>
    </div>
  );
}
