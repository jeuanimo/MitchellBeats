import Link from 'next/link';
import { useEffect, useState } from 'react';
import { isLoggedIn } from '../lib/auth';
import { mvpApi, MvpBeat } from '../lib/mvpApi';

export default function HomePage() {
  const [loggedIn, setLoggedIn] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [featuredBeats, setFeaturedBeats] = useState<MvpBeat[]>([]);

  useEffect(() => {
    setMounted(true);
    setLoggedIn(isLoggedIn());
  }, []);

  useEffect(() => {
    mvpApi
      .listBeats()
      .then((beats) => setFeaturedBeats(beats.slice(0, 3)))
      .catch(() => setFeaturedBeats([]));
  }, []);

  if (!mounted) return null;

  return (
    <main className="min-h-screen bg-gradient-to-br from-slate-900 via-blue-900 to-slate-900">
      {/* Hero Section */}
      <div className="relative px-6 py-32 sm:py-48">
        <div className="mx-auto max-w-2xl text-center">
          <div className="inline-block rounded-full bg-blue-500/10 px-4 py-2 border border-blue-500/30 mb-4">
            <p className="text-sm font-semibold text-blue-300">
              🚀 The indie producer's music store
            </p>
          </div>
          <h1 className="mt-4 text-5xl font-bold tracking-tight text-white sm:text-6xl">
            Buy & Sell Beats
            <br />
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-blue-400 to-blue-600">
              Your Way
            </span>
          </h1>
          <p className="mt-6 text-lg leading-8 text-gray-300">
            Producers upload beats with flexible licensing. Buyers find exactly what they need and support creators directly. 
            No middleman. Fair pricing. Real community.
          </p>

          {/* CTA Buttons */}
          <div className="mt-10 flex items-center justify-center gap-x-6">
            {loggedIn ? (
              <>
                <Link
                  href="/beats"
                  className="rounded-lg bg-blue-600 px-8 py-4 text-base font-semibold text-white hover:bg-blue-700 transition shadow-lg shadow-blue-500/50"
                >
                  Start Browsing
                </Link>
                <Link
                  href="/beats/upload"
                  className="rounded-lg bg-white/10 px-8 py-4 text-base font-semibold text-white hover:bg-white/20 transition border border-white/30"
                >
                  Upload a Beat
                </Link>
              </>
            ) : (
              <>
                <Link
                  href="/register"
                  className="rounded-lg bg-blue-600 px-8 py-4 text-base font-semibold text-white hover:bg-blue-700 transition shadow-lg shadow-blue-500/50"
                >
                  Join Free Today
                </Link>
                <Link
                  href="/login"
                  className="rounded-lg bg-white/10 px-8 py-4 text-base font-semibold text-white hover:bg-white/20 transition border border-white/30"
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
          <div className="text-center mb-16">
            <h2 className="text-3xl font-bold text-white mb-4">Why Mitchell Beats?</h2>
            <p className="text-gray-300">Everything producers and buyers need to succeed in music.</p>
          </div>
          <div className="grid grid-cols-1 gap-12 sm:grid-cols-2 lg:grid-cols-3">
            {/* Feature 1 */}
            <div className="rounded-lg bg-white/5 p-8 backdrop-blur-sm border border-white/10 hover:border-blue-500/50 transition">
              <div className="text-4xl mb-4">🎵</div>
              <h3 className="text-xl font-bold text-white mb-2">Browse Thousands of Beats</h3>
              <p className="text-gray-300">
                Filter by genre, BPM, and musical key. Find the perfect track in seconds.
              </p>
            </div>

            {/* Feature 2 */}
            <div className="rounded-lg bg-white/5 p-8 backdrop-blur-sm border border-white/10 hover:border-blue-500/50 transition">
              <div className="text-4xl mb-4">💰</div>
              <h3 className="text-xl font-bold text-white mb-2">Earn on Your Beats</h3>
              <p className="text-gray-300">
                Set your own prices and licensing tiers. Get paid directly with every sale.
              </p>
            </div>

            {/* Feature 3 */}
            <div className="rounded-lg bg-white/5 p-8 backdrop-blur-sm border border-white/10 hover:border-blue-500/50 transition">
              <div className="text-4xl mb-4">🔐</div>
              <h3 className="text-xl font-bold text-white mb-2">Secure & Fair</h3>
              <p className="text-gray-300">
                Powered by Stripe. Clear licensing terms. Your work is protected.
              </p>
            </div>

            {/* Feature 4 */}
            <div className="rounded-lg bg-white/5 p-8 backdrop-blur-sm border border-white/10 hover:border-blue-500/50 transition">
              <div className="text-4xl mb-4">⚡</div>
              <h3 className="text-xl font-bold text-white mb-2">Fast Checkout</h3>
              <p className="text-gray-300">
                One-click purchasing with flexible license options. No barriers.
              </p>
            </div>

            {/* Feature 5 */}
            <div className="rounded-lg bg-white/5 p-8 backdrop-blur-sm border border-white/10 hover:border-blue-500/50 transition">
              <div className="text-4xl mb-4">🎛️</div>
              <h3 className="text-xl font-bold text-white mb-2">Collaboration Tools</h3>
              <p className="text-gray-300">
                Share DAW projects, preview files, and connect with other creators.
              </p>
            </div>

            {/* Feature 6 */}
            <div className="rounded-lg bg-white/5 p-8 backdrop-blur-sm border border-white/10 hover:border-blue-500/50 transition">
              <div className="text-4xl mb-4">📊</div>
              <h3 className="text-xl font-bold text-white mb-2">Know Your Audience</h3>
              <p className="text-gray-300">
                Track sales, monitor analytics, and understand what buyers want.
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="px-6 pb-20">
        <div className="mx-auto max-w-7xl">
          <div className="flex items-center justify-between mb-8">
            <div>
              <h2 className="text-3xl font-bold text-white">Featured Beats</h2>
              <p className="text-gray-400 text-sm mt-1">Fresh tracks from our community</p>
            </div>
            <Link href="/beats" className="text-blue-400 hover:text-blue-300 text-sm font-semibold">
              View all →
            </Link>
          </div>

          {featuredBeats.length === 0 ? (
            <div className="rounded-xl border border-white/10 bg-white/5 p-12 text-center">
              <p className="text-gray-400 mb-4">No beats uploaded yet.</p>
              <Link href="/register" className="text-blue-400 hover:text-blue-300 text-sm font-semibold">
                Be the first producer →
              </Link>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {featuredBeats.map((beat) => (
                <Link
                  key={beat.id}
                  href={`/beats/${beat.slug}`}
                  className="group rounded-lg border border-white/10 bg-gradient-to-br from-white/10 to-white/5 p-6 hover:border-blue-500/60 hover:from-white/15 hover:to-white/10 transition"
                >
                  <div className="mb-4 h-40 rounded-lg bg-gradient-to-br from-blue-500/30 to-purple-500/30 flex items-center justify-center border border-white/10">
                    <span className="text-3xl">🎵</span>
                  </div>
                  <p className="text-white font-semibold group-hover:text-blue-300 transition">{beat.title}</p>
                  <p className="text-xs text-gray-400 mt-2">{beat.producer_username}</p>
                  <div className="flex items-center justify-between mt-4">
                    <span className="text-xs px-2 py-1 rounded-full bg-white/10 text-gray-300">{beat.genre_name}</span>
                    <span className="text-sm text-blue-400 font-semibold">${Number(beat.price).toFixed(2)}</span>
                  </div>
                </Link>
              ))}
            </div>
          )}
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
