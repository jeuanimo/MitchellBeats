import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import Image from 'next/image';
import Link from 'next/link';
import { mobileApi } from '../../lib/api';
import { isLoggedIn } from '../../lib/auth';

const GENRES = [
  'Hip Hop',
  'Trap',
  'R&B',
  'Pop',
  'Drill',
  'Lo-fi',
  'Afrobeats',
  'Dancehall',
  'House',
  'Reggaeton',
  'Other',
];

export default function UploadBeatPage() {
  const router = useRouter();

  const [title, setTitle] = useState('');
  const [bpm, setBpm] = useState('140');
  const [musicalKey, setMusicalKey] = useState('C#m');
  const [genre, setGenre] = useState('Hip Hop');
  const [price, setPrice] = useState('29.99');
  const [isPublished, setIsPublished] = useState(true);

  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>('');

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace('/login?next=/beats/upload');
    }
  }, [router]);

  useEffect(() => {
    if (!coverFile) {
      setCoverPreview(null);
      return;
    }
    const url = URL.createObjectURL(coverFile);
    setCoverPreview(url);
    return () => URL.revokeObjectURL(url);
  }, [coverFile]);

  const canSubmit = useMemo(() => {
    return !!title.trim() && !!bpm && !!musicalKey.trim() && !!genre.trim() && !!price && !!audioFile;
  }, [title, bpm, musicalKey, genre, price, audioFile]);

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || submitting) return;

    setSubmitting(true);
    setError('');

    try {
      const form = new FormData();
      form.append('title', title.trim());
      form.append('bpm', bpm);
      form.append('musical_key', musicalKey.trim());
      form.append('genre', genre.trim());
      form.append('price', price);
      form.append('is_published', String(isPublished));
      if (audioFile) form.append('file', audioFile);
      if (coverFile) form.append('cover_art', coverFile);

      const created = await mobileApi.createBeat(form);
      router.push(`/profile?uploaded=${created.id}`);
    } catch (err: any) {
      setError(err?.message || 'Failed to upload beat');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-950 text-gray-100">
      <div className="max-w-3xl mx-auto px-4 py-10">
        <div className="mb-6">
          <Link href="/profile" className="text-blue-400 hover:text-blue-300 text-sm">
            ← Back to profile
          </Link>
          <h1 className="text-3xl font-bold mt-2">Upload Beat</h1>
          <p className="text-gray-400 mt-1">Publish a new beat to the marketplace.</p>
        </div>

        <form onSubmit={onSubmit} className="bg-gray-900 border border-gray-800 rounded-2xl p-6 space-y-5">
          <div>
            <label className="block text-sm text-gray-300 mb-2">Title</label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Midnight Bounce"
              className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 outline-none focus:border-blue-500"
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-300 mb-2">BPM</label>
              <input
                type="number"
                min={1}
                value={bpm}
                onChange={(e) => setBpm(e.target.value)}
                className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 outline-none focus:border-blue-500"
                required
              />
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-2">Key</label>
              <input
                value={musicalKey}
                onChange={(e) => setMusicalKey(e.target.value)}
                placeholder="C#m"
                className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 outline-none focus:border-blue-500"
                required
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-300 mb-2">Genre</label>
              <select
                value={genre}
                onChange={(e) => setGenre(e.target.value)}
                className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 outline-none focus:border-blue-500"
              >
                {GENRES.map((g) => (
                  <option key={g} value={g}>{g}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-2">Price ($)</label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 outline-none focus:border-blue-500"
                required
              />
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-2">Audio file (MP3/WAV)</label>
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
              className="block w-full text-sm text-gray-300 file:mr-3 file:rounded-md file:border-0 file:bg-blue-600 file:px-3 file:py-2 file:text-white hover:file:bg-blue-700"
              required
            />
            {audioFile && <p className="text-xs text-gray-400 mt-2">Selected: {audioFile.name}</p>}
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-2">Cover image (optional)</label>
            <input
              type="file"
              accept="image/*"
              onChange={(e) => setCoverFile(e.target.files?.[0] || null)}
              className="block w-full text-sm text-gray-300 file:mr-3 file:rounded-md file:border-0 file:bg-gray-700 file:px-3 file:py-2 file:text-white hover:file:bg-gray-600"
            />
            {coverPreview && (
              <div className="mt-3 relative w-44 aspect-square rounded-lg overflow-hidden border border-gray-700">
                <Image src={coverPreview} alt="Cover preview" fill className="object-cover" unoptimized />
              </div>
            )}
          </div>

          <label className="flex items-center gap-3 text-sm text-gray-300">
            <input
              type="checkbox"
              checked={isPublished}
              onChange={(e) => setIsPublished(e.target.checked)}
              className="h-4 w-4 accent-blue-600"
            />
            Publish immediately
          </label>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button
            type="submit"
            disabled={!canSubmit || submitting}
            className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:text-gray-400 text-white py-2.5 font-semibold transition"
          >
            {submitting ? 'Uploading...' : 'Upload Beat'}
          </button>
        </form>
      </div>
    </div>
  );
}
