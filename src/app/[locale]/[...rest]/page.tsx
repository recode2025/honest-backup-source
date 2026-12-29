import { notFound } from 'next/navigation';

// Route unmatched localized URLs through the site's translated 404 boundary.
export default function UnknownPage() {
  notFound();
}
