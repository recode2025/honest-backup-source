import PageStatus from '@/components/PageStatus';

export const metadata = { robots: { index: false, follow: false } };

export default function ForbiddenPage() {
  return <PageStatus status="forbidden" />;
}
