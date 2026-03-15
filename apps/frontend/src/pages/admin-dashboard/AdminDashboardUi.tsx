import type { ReactNode } from 'react';

import { Card } from '../../components/ui/Card';

interface KpiCardProps {
  label: string | string[];
  value: number | string;
  sub?: string | string[];
}

export function KpiCard({ label, value, sub }: KpiCardProps) {
  return (
    <Card variant="bordered" className="flex flex-col gap-1">
      <span className="text-xs text-gray-500 uppercase tracking-wide">{label}</span>
      <span className="text-3xl font-bold text-gray-900">{value}</span>
      {sub && <span className="text-xs text-gray-400">{sub}</span>}
    </Card>
  );
}

interface SectionProps {
  title: string | string[];
  children: ReactNode;
}

export function Section({ title, children }: SectionProps) {
  return (
    <section className="min-w-0">
      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-gray-500">{title}</h2>
      {children}
    </section>
  );
}
