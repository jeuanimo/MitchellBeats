import Link from 'next/link';
import { useEffect, useState } from 'react';
import { isLoggedIn } from '../lib/auth';

export default function HomePage() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setLoggedIn(isLoggedIn());
  }, []);

  if (!mounted) return null;

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Hero Section */}
      <div className="relative px-6 py-32 sm:py-48">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-semibold leading-8 text-blue-400 uppercase tracking-widest">
            Mitchell Beats
          </p>
          <h1 className="mt-4 text-5xl font-bold tracking-tight text-white sm:text-6xl">
            Beats Marketplace Platform
          </h1>
          <p className="mt-6 text-lg leading-8 text-gray-300">
            Discover, create, and sell beats. Collaborate on DAW projects. Manage your music business all in one place.
          </p>

          {/* CTA Buttons */}
          <div className="mt-10 flex items-center justify-center gap-x-6">
            {loggedIn ? (
              <>
                <Link
                  href="/beats"
                  className="rounded-lg bg-blue-600 px-8 py-3 text-base font-semibold text-white hover:bg-blue-700 transition"
                >
                  Browse Beats
                </Link>
                <Link
                  href="/profile"
                  className="rounded-lg bg-blue-600/20 px-8 py-3 text-base font-semibold text-white hover:bg-blue-600/30 transition border border-blue-500"
                >
                  Go to Profile
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/register"
                  className="rounded-lg bg-blue-600 px-8 py-3 text-base font-semibold text-white hover:bg-blue-700 transition"
                >
                  Get Started
                </Link>
                <Link
                  href="/login"
                  className="rounded-lg bg-blue-600/20 px-8 py-3 text-base font-semibold text-white hover:bg-blue-600/30 transition border border-blue-500"
                >
                  Sign In
                </Link>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Features Section */}
      <div className="relative px-6 py-20 sm:py-32">
        <div className="mx-auto max-w-7xl">
          <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-3">
            {/* Feature 1 */}
            <div className="rounded-lg bg-white/5 p-8 backdrop-blur-sm border border-white/10 hover:border-blue-500/50 transition">
              <div className="text-3xl mb-4">🎵</div>
              <h3 className="text-xl font-bold text-white mb-2">Browse Beats</h3>
              <p className="text-gray-300">
                Explore thousands of beats from producers worldwide. Filter by genre, BPM, and key.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="rounded-lg bg-white/5 p-8 backdrop-blur-sm border border-white/10 hover:border-blue-500/50 transition">
              <div className="text-3xl mb-4">🎛️</div>
              <h3 className="text-xl font-bold text-white mb-2">DAW Projects</h3>
              <p className="text-gray-300">
                Upload and collaborate on FL Studio, Ableton, and Logic Pro projects with other producers.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="rounded-lg bg-white/5 p-8 backdrop-blur-sm border border-white/10 hover:border-blue-500/50 transition">
              <div className="text-3xl mb-4">💰</div>
              <h3 className="text-xl font-bold text-white mb-2">Sell Your Music</h3>
              <p className="text-gray-300">
                Upload your beats and set your own prices. Get paid directly for each sale.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="rounded-lg bg-white/5 p-8 backdrop-blur-sm border border-white/10 hover:border-blue-500/50 transition">
              <div className="text-3xl mb-4">📊</div>
              <h3 className="text-xl font-bold text-white mb-2">Admin Dashboard</h3>
              <p className="text-gray-300">
                Track sales, manage users, and monitor platform activity with detailed analytics.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="rounded-lg bg-white/5 p-8 backdrop-blur-sm border border-white/10 hover:border-blue-500/50 transition">
              <div className="text-3xl mb-4">💬</div>
              <h3 className="text-xl font-bold text-white mb-2">Direct Messaging</h3>
              <p className="text-gray-300">
                Connect with other producers and buyers. Collaborate and negotiate directly.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="rounded-lg bg-white/5 p-8 backdrop-blur-sm border border-white/10 hover:border-blue-500/50 transition">
              <div className="text-3xl mb-4">🔐</div>
              <h3 className="text-xl font-bold text-white mb-2">Secure Payments</h3>
              <p className="text-gray-300">
                Powered by Stripe. Safe, secure transactions with instant payout processing.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Footer */}
      <div className="border-t border-white/10 px-6 py-12">
        <div className="mx-auto max-w-7xl text-center text-gray-400">
          <p>&copy; 2026 Mitchell Beats. All rights reserved.</p>
        </div>
      </div>
    </main>
  );
}
