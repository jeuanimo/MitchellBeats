import { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';

import { MvpBeat, mvpApi } from '../../lib/mvpApi';

export default function BeatsPage() {
  const [beats, setBeats] = useState<MvpBeat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string>('');
  const [query, setQuery] = useState('');
  const [genre, setGenre] = useState('all');
  const [sort, setSort] = useState('newest');

  useEffect(() => {
    mvpApi
      .listBeats()
      .then((data) => setBeats(data))
      .catch((err: any) => setError(err?.message || 'Failed to load beats'))
      .finally(() => setLoading(false));
  }, []);

  const genres = useMemo(() => {
    return Array.from(new Set(beats.map((beat) => beat.genre_name))).sort();
  }, [beats]);

  const filteredBeats = useMemo(() => {
    const normalizedQuery = query.trim().toLowerCase();

    const filtered = beats.filter((beat) => {
      const matchesQuery =
        !normalizedQuery ||
        beat.title.toLowerCase().includes(normalizedQuery) ||
        beat.producer_username.toLowerCase().includes(normalizedQuery) ||
        beat.genre_name.toLowerCase().includes(normalizedQuery);
      const matchesGenre = genre === 'all' || beat.genre_name === genre;
      return matchesQuery && matchesGenre;
    });

    return filtered.sort((a, b) => {
      if (sort === 'price-low') return Number(a.price) - Number(b.price);
      if (sort === 'price-high') return Number(b.price) - Number(a.price);
      if (sort === 'bpm') return a.bpm - b.bpm;
      return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
    });
  }, [beats, genre, query, sort]);

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <div className="max-w-6xl mx-auto px-4 py-10">
        <div className="flex items-center justify-between mb-8">
          <div>
            <h1 className="text-3xl font-bold">Beat Catalog</h1>
            <p className="text-gray-400 mt-1">Browse active beats and purchase a license in one click.</p>
          </div>
          <Link href="/beats/upload" className="px-4 py-2 rounded-lg bg-blue-600 hover:bg-blue-700 text-white font-semibold text-sm">
            Upload Beat
          </Link>
        </div>

        <div className="rounded-2xl border border-gray-800 bg-gray-900/70 p-4 mb-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search title, producer, or genre"
              className="rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 text-sm outline-none focus:border-blue-500"
            />
            <select
              value={genre}
              onChange={(e) => setGenre(e.target.value)}
              className="rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              <option value="all">All genres</option>
              {genres.map((genreName) => (
                <option key={genreName} value={genreName}>{genreName}</option>
              ))}
            </select>
            <select
              value={sort}
              onChange={(e) => setSort(e.target.value)}
              className="rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 text-sm outline-none focus:border-blue-500"
            >
              <option value="newest">Newest</option>
              <option value="price-low">Price: Low to High</option>
              <option value="price-high">Price: High to Low</option>
              <option value="bpm">BPM</option>
            </select>
          </div>
          <p className="mt-3 text-xs text-gray-400">
            Showing {filteredBeats.length} of {beats.length} active beats.
          </p>
        </div>

        {loading && <p className="text-gray-400">Loading beats...</p>}
        {error && <p className="text-red-400">{error}</p>}

        {!loading && !error && beats.length === 0 && (
          <div className="rounded-xl border border-gray-800 bg-gray-900 p-8 text-gray-400">
            No active beats yet.
          </div>
        )}

        {!loading && !error && beats.length > 0 && filteredBeats.length === 0 && (
          <div className="rounded-2xl border border-dashed border-gray-700 bg-gray-900 p-10 text-center">
            <p className="text-4xl mb-3">🔎</p>
            <p className="text-white font-semibold">No beats match your filters</p>
            <p className="text-sm text-gray-400 mt-2">Try a different search term or reset the genre filter.</p>
          </div>
        )}

        {!loading && !error && filteredBeats.length > 0 && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {filteredBeats.map((beat) => (
              <Link
                key={beat.id}
                href={`/beats/${beat.slug}`}
                className="rounded-xl border border-gray-800 bg-gray-900 p-5 hover:border-blue-500/60 hover:-translate-y-0.5 transition"
              >
                <div className="mb-4 rounded-lg h-32 bg-gradient-to-br from-blue-900/50 to-purple-900/50 border border-white/10 flex items-center justify-center text-3xl">
                  🎵
                </div>
                <p className="text-lg font-semibold">{beat.title}</p>
                <p className="text-sm text-gray-400 mt-1">{beat.producer_username}</p>
                <p className="text-sm text-gray-400 mt-2">{beat.genre_name} · {beat.bpm} BPM · {beat.musical_key}</p>
                <div className="mt-4 flex items-center justify-between">
                  <span className="text-blue-400 font-semibold">${Number(beat.price).toFixed(2)}</span>
                  <span className="text-xs text-gray-500">View details →</span>
                </div>
              </Link>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
