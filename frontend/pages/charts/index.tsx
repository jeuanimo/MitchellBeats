import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { mobileApi, MobileBeatSummary, MobileUserSummary } from '../../lib/api';

interface TopProducer {
  user: MobileUserSummary;
  beats_count: number;
  total_likes: number;
}

export default function ChartsPage() {
  const [topBeats, setTopBeats] = useState<MobileBeatSummary[]>([]);
  const [topProducers, setTopProducers] = useState<TopProducer[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<'beats' | 'producers'>('beats');

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Fetch top beats (large limit to sort by likes)
        const beatsRes = await mobileApi.listBeats({ limit: 50 });
        const beats = beatsRes.data || [];

        // Sort by likes descending
        const sorted = [...beats].sort((a, b) => b.likes_count - a.likes_count);
        setTopBeats(sorted.slice(0, 20));

        // Aggregate producers from beats
        const producerMap = new Map<number, TopProducer>();
        beats.forEach((beat) => {
          const existing = producerMap.get(beat.owner.id);
          if (existing) {
            existing.beats_count += 1;
            existing.total_likes += beat.likes_count;
          } else {
            producerMap.set(beat.owner.id, {
              user: beat.owner,
              beats_count: 1,
              total_likes: beat.likes_count,
            });
          }
        });

        // Sort producers by total likes then beats count
        const producers = Array.from(producerMap.values()).sort(
          (a, b) => b.total_likes - a.total_likes || b.beats_count - a.beats_count
        );
        setTopProducers(producers.slice(0, 20));
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, []);

  const getMedal = (index: number) => {
    if (index === 0) return '🥇';
    if (index === 1) return '🥈';
    if (index === 2) return '🥉';
    return `#${index + 1}`;
  };

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-800 border-b border-blue-700/40">
        <div className="max-w-6xl mx-auto px-4 py-12">
          <h1 className="text-4xl font-bold text-white mb-2">📈 Charts</h1>
          <p className="text-blue-300">Top beats and producers on the platform right now</p>

          {/* Tabs */}
          <div className="mt-8 flex gap-2">
            <button
              onClick={() => setActiveTab('beats')}
              className={`px-6 py-2.5 rounded-lg font-semibold transition ${
                activeTab === 'beats'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50'
                  : 'bg-white/10 text-gray-300 hover:bg-white/20'
              }`}
            >
              🎵 Top Beats
            </button>
            <button
              onClick={() => setActiveTab('producers')}
              className={`px-6 py-2.5 rounded-lg font-semibold transition ${
                activeTab === 'producers'
                  ? 'bg-blue-600 text-white shadow-lg shadow-blue-900/50'
                  : 'bg-white/10 text-gray-300 hover:bg-white/20'
              }`}
            >
              🎤 Top Producers
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-6xl mx-auto px-4 py-10">
        {loading ? (
          <div className="space-y-4">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="bg-gray-800 rounded-xl h-20 animate-pulse" />
            ))}
          </div>
        ) : (
          <>
            {/* Top Beats */}
            {activeTab === 'beats' && (
              <div>
                <h2 className="text-xl font-bold text-white mb-6">Most Liked Beats</h2>
                {topBeats.length === 0 ? (
                  <div className="text-center py-24">
                    <div className="text-6xl mb-4">🎵</div>
                    <p className="text-gray-400 text-xl">No beats yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {topBeats.map((beat, index) => (
                      <Link
                        key={beat.id}
                        href={`/beats/${beat.id}`}
                        className="flex items-center gap-4 bg-gray-800 hover:bg-gray-700 rounded-xl p-4 transition group border border-gray-700 hover:border-blue-600/50"
                      >
                        {/* Rank */}
                        <div className="w-12 text-center text-lg font-bold text-gray-400 flex-shrink-0">
                          {getMedal(index)}
                        </div>

                        {/* Cover */}
                        <div className="w-14 h-14 rounded-lg overflow-hidden bg-gradient-to-br from-blue-600 to-blue-900 flex-shrink-0 flex items-center justify-center">
                          {beat.cover_art_url ? (
                            <Image
                              src={beat.cover_art_url}
                              alt={beat.title}
                              width={56}
                              height={56}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-2xl">♪</span>
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-white truncate group-hover:text-blue-300 transition">
                            {beat.title}
                          </p>
                          <p className="text-sm text-gray-400">
                            by{' '}
                            <span className="text-blue-400 hover:text-blue-300">
                              {beat.owner.username}
                            </span>
                            {' · '}{beat.genre}
                            {beat.bpm ? ` · ${beat.bpm} BPM` : ''}
                          </p>
                        </div>

                        {/* Stats */}
                        <div className="flex items-center gap-6 flex-shrink-0 text-right">
                          <div>
                            <p className="text-white font-bold">{beat.likes_count.toLocaleString()}</p>
                            <p className="text-gray-500 text-xs">❤️ likes</p>
                          </div>
                          <div>
                            <p className="text-white font-bold">${parseFloat(beat.price).toFixed(2)}</p>
                            <p className="text-gray-500 text-xs">price</p>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}

            {/* Top Producers */}
            {activeTab === 'producers' && (
              <div>
                <h2 className="text-xl font-bold text-white mb-6">Top Producers by Likes</h2>
                {topProducers.length === 0 ? (
                  <div className="text-center py-24">
                    <div className="text-6xl mb-4">🎤</div>
                    <p className="text-gray-400 text-xl">No producers yet</p>
                  </div>
                ) : (
                  <div className="space-y-3">
                    {topProducers.map((producer, index) => (
                      <Link
                        key={producer.user.id}
                        href={`/users/${producer.user.id}`}
                        className="flex items-center gap-4 bg-gray-800 hover:bg-gray-700 rounded-xl p-4 transition group border border-gray-700 hover:border-blue-600/50"
                      >
                        {/* Rank */}
                        <div className="w-12 text-center text-lg font-bold text-gray-400 flex-shrink-0">
                          {getMedal(index)}
                        </div>

                        {/* Avatar */}
                        <div className="w-14 h-14 rounded-full overflow-hidden bg-gradient-to-br from-blue-600 to-blue-900 flex-shrink-0 flex items-center justify-center border-2 border-gray-700 group-hover:border-blue-500 transition">
                          {producer.user.avatar_url ? (
                            <Image
                              src={producer.user.avatar_url}
                              alt={producer.user.username}
                              width={56}
                              height={56}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <span className="text-2xl font-bold text-white">
                              {producer.user.username.charAt(0).toUpperCase()}
                            </span>
                          )}
                        </div>

                        {/* Info */}
                        <div className="flex-1 min-w-0">
                          <p className="font-bold text-white group-hover:text-blue-300 transition">
                            {producer.user.username}
                          </p>
                          <p className="text-sm text-gray-400">
                            {producer.beats_count} beat{producer.beats_count !== 1 ? 's' : ''} uploaded
                          </p>
                        </div>

                        {/* Stats */}
                        <div className="flex items-center gap-6 flex-shrink-0 text-right">
                          <div>
                            <p className="text-white font-bold">{producer.total_likes.toLocaleString()}</p>
                            <p className="text-gray-500 text-xs">❤️ total likes</p>
                          </div>
                          <div>
                            <p className="text-white font-bold">{producer.beats_count}</p>
                            <p className="text-gray-500 text-xs">🎵 beats</p>
                          </div>
                        </div>
                      </Link>
                    ))}
                  </div>
                )}
              </div>
            )}
          </>
        )}
      </div>
    </div>
  );
}
