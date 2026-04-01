import { useRouter } from 'next/router';
import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

import { isLoggedIn } from '../../lib/auth';
import { LicenseType, MvpBeat, mvpApi } from '../../lib/mvpApi';

function computePrice(beatPrice: number, license: LicenseType): number {
  if (license.fixed_price) return Number(license.fixed_price);
  const multiplier = license.price_multiplier ? Number(license.price_multiplier) : 1;
  return Number((beatPrice * multiplier).toFixed(2));
}

function Skeleton({ className }: { className?: string }) {
  return <div className={`animate-pulse bg-gray-800 rounded ${className ?? ''}`} />;
}

export default function BeatDetailPage() {
  const router = useRouter();
  const slug = router.query.slug as string;

  const [beat, setBeat] = useState<MvpBeat | null>(null);
  const [licenseTypes, setLicenseTypes] = useState<LicenseType[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [buyingCode, setBuyingCode] = useState<string>('');
  const [confirmLicense, setConfirmLicense] = useState<LicenseType | null>(null);
  const [successMessage, setSuccessMessage] = useState('');

  useEffect(() => {
    if (!slug) return;

    setLoading(true);
    Promise.all([mvpApi.getBeat(slug), mvpApi.listLicenseTypes()])
      .then(([beatData, licenseData]) => {
        setBeat(beatData);
        setLicenseTypes(licenseData);
      })
      .catch((err: any) => setError(err?.message || 'Failed to load beat'))
      .finally(() => setLoading(false));
  }, [slug]);

  const beatPrice = useMemo(() => Number(beat?.price || 0), [beat]);

  const handleBuyClick = (license: LicenseType) => {
    if (!beat) return;
    if (!isLoggedIn()) {
      router.push(`/login?next=/beats/${beat.slug}`);
      return;
    }
    setConfirmLicense(license);
  };

  const handleConfirmCheckout = async () => {
    if (!beat || !confirmLicense) return;

    setBuyingCode(confirmLicense.code);
    setConfirmLicense(null);
    setError('');

    try {
      const order = await mvpApi.checkout(beat.slug, confirmLicense.code);
      setSuccessMessage(`✅ Purchase complete! Order #${order.id}`);
    } catch (err: any) {
      setError(err?.message || 'Checkout failed. Please try again.');
    } finally {
      setBuyingCode('');
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen bg-gray-950 text-gray-100">
        <nav className="border-b border-gray-800 px-4 py-4">
          <div className="max-w-5xl mx-auto">
            <Link href="/" className="text-blue-400 font-bold text-lg">Mitchell Beats</Link>
          </div>
        </nav>
        <div className="max-w-5xl mx-auto px-4 py-10">
          <Skeleton className="h-4 w-32 mb-6" />
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2">
              <Skeleton className="h-10 w-3/4 mb-3" />
              <Skeleton className="h-4 w-1/4 mb-6" />
              <Skeleton className="h-20 w-full mb-4" />
              <div className="flex gap-2 mt-6">
                <Skeleton className="h-7 w-20 rounded-full" />
                <Skeleton className="h-7 w-20 rounded-full" />
                <Skeleton className="h-7 w-20 rounded-full" />
              </div>
            </div>
            <div className="rounded-xl bg-gray-900 border border-gray-800 p-6">
              <Skeleton className="h-6 w-3/4 mb-4" />
              <Skeleton className="h-16 w-full mb-3" />
              <Skeleton className="h-16 w-full mb-3" />
              <Skeleton className="h-16 w-full" />
            </div>
          </div>
        </div>
      </div>
    );
  }

  if (!beat && error) {
    return (
      <div className="min-h-screen bg-gray-950 text-gray-100 flex flex-col items-center justify-center gap-4">
        <p className="text-5xl">😕</p>
        <p className="text-xl font-semibold">Beat not found</p>
        <p className="text-red-400 text-sm">{error}</p>
        <Link href="/beats" className="mt-4 px-6 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white text-sm font-semibold transition">
          Browse other beats
        </Link>
      </div>
    );
  }

  if (!beat) return null;

  const licenseColors: Record<string, string> = {
    basic: 'border-blue-500/50 hover:border-blue-400',
    premium: 'border-purple-500/50 hover:border-purple-400',
    exclusive: 'border-amber-500/50 hover:border-amber-400',
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <nav className="border-b border-gray-800 px-4 py-4 sticky top-0 bg-gray-950/95 backdrop-blur z-10">
        <div className="max-w-5xl mx-auto flex items-center justify-between">
          <Link href="/" className="text-blue-400 font-bold text-lg">Mitchell Beats</Link>
          <div className="flex items-center gap-4 text-sm">
            <Link href="/beats" className="text-gray-400 hover:text-white transition">Catalog</Link>
            {isLoggedIn() && (
              <Link href="/profile" className="text-gray-400 hover:text-white transition">Profile</Link>
            )}
          </div>
        </div>
      </nav>

      <div className="max-w-5xl mx-auto px-4 py-10">
        <Link href="/beats" className="inline-flex items-center gap-1 text-blue-400 hover:text-blue-300 text-sm mb-6 transition">
          ← Back to catalog
        </Link>

        {successMessage && (
          <div className="mb-6 rounded-lg bg-green-500/10 border border-green-500/50 px-4 py-3 text-green-300 text-sm">
            {successMessage}
            <span className="ml-4">
              <Link href="/beats" className="underline hover:text-white">Keep browsing →</Link>
            </span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 rounded-xl bg-gray-900 border border-gray-800 p-6">
            <div className="mb-5 rounded-lg h-48 bg-gradient-to-br from-blue-900/60 to-purple-900/60 flex items-center justify-center border border-white/10">
              <span className="text-5xl">🎵</span>
            </div>

            <h1 className="text-3xl font-bold">{beat.title}</h1>
            <p className="text-gray-400 mt-1 text-sm">
              By <span className="text-blue-400 font-medium">{beat.producer_username}</span>
            </p>

            {beat.description ? (
              <p className="text-gray-300 mt-4 whitespace-pre-wrap leading-relaxed text-sm">
                {beat.description}
              </p>
            ) : (
              <p className="text-gray-500 mt-4 text-sm italic">No description provided yet.</p>
            )}

            <div className="mt-6 flex flex-wrap gap-2 text-sm">
              <span className="px-3 py-1 rounded-full bg-blue-900/40 border border-blue-500/30 text-blue-300">
                🎼 {beat.genre_name}
              </span>
              <span className="px-3 py-1 rounded-full bg-gray-800 border border-gray-700 text-gray-300">
                ⚡ {beat.bpm} BPM
              </span>
              <span className="px-3 py-1 rounded-full bg-gray-800 border border-gray-700 text-gray-300">
                🎹 {beat.musical_key}
              </span>
            </div>
          </div>

          <div className="rounded-xl bg-gray-900 border border-gray-800 p-6 h-fit lg:sticky lg:top-24">
            <h2 className="text-lg font-semibold mb-1">Get this beat</h2>
            <p className="text-xs text-gray-400 mb-4">
              Base price: <strong className="text-white">${beatPrice.toFixed(2)}</strong>
            </p>

            <div className="space-y-2">
              {licenseTypes.map((license) => {
                const total = computePrice(beatPrice, license);
                const colorClass = licenseColors[license.code] ?? 'border-gray-700 hover:border-gray-500';
                const isProcessing = buyingCode === license.code;

                return (
                  <button
                    key={license.code}
                    onClick={() => handleBuyClick(license)}
                    disabled={!!buyingCode || !!successMessage}
                    className={`w-full text-left rounded-lg border ${colorClass} bg-gray-800/50 p-3 transition disabled:opacity-50 disabled:cursor-not-allowed`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-semibold text-sm">{license.name}</span>
                      <span className={`font-bold text-sm ${
                        license.code === 'exclusive' ? 'text-amber-400' :
                        license.code === 'premium' ? 'text-purple-300' : 'text-blue-400'
                      }`}>
                        {isProcessing ? '...' : `$${total.toFixed(2)}`}
                      </span>
                    </div>
                    {license.description && (
                      <p className="text-xs text-gray-400 mt-1">{license.description}</p>
                    )}
                  </button>
                );
              })}
            </div>

            {error && (
              <p className="text-xs text-red-400 mt-3 rounded bg-red-500/10 border border-red-500/30 px-3 py-2">
                {error}
              </p>
            )}

            {!isLoggedIn() && !successMessage && (
              <p className="text-xs text-gray-500 mt-4 text-center">
                <Link href={`/login?next=/beats/${beat.slug}`} className="text-blue-400 hover:underline">
                  Sign in
                </Link>{' '}to purchase
              </p>
            )}
          </div>
        </div>
      </div>

      {confirmLicense && (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50 px-4">
          <div className="bg-gray-900 border border-gray-700 rounded-2xl p-6 max-w-sm w-full shadow-2xl">
            <h3 className="text-lg font-bold mb-1">Confirm Purchase</h3>
            <p className="text-sm text-gray-400 mb-4">
              You&apos;re buying <strong className="text-white">{beat.title}</strong> with the{' '}
              <strong className="text-white">{confirmLicense.name}</strong>.
            </p>

            <div className="rounded-lg bg-gray-800 border border-gray-700 px-4 py-3 mb-5">
              <div className="flex justify-between items-center">
                <span className="text-sm text-gray-300">Total</span>
                <span className="text-xl font-bold text-green-400">
                  ${computePrice(beatPrice, confirmLicense).toFixed(2)}
                </span>
              </div>
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => setConfirmLicense(null)}
                className="flex-1 rounded-lg border border-gray-600 text-gray-300 py-2 text-sm hover:border-gray-400 transition"
              >
                Cancel
              </button>
              <button
                onClick={handleConfirmCheckout}
                className="flex-1 rounded-lg bg-blue-600 hover:bg-blue-700 text-white py-2 text-sm font-semibold transition"
              >
                Confirm &amp; Buy
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
