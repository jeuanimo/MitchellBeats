import React, { useEffect, useMemo, useState } from 'react';
import { useRouter } from 'next/router';
import Image from 'next/image';
import Link from 'next/link';
import { mvpApi } from '../../lib/mvpApi';
import { isLoggedIn } from '../../lib/auth';

export default function UploadBeatPage() {
  const router = useRouter();
  const maxDescriptionLength = 5000;

  const [title, setTitle] = useState('');
  const [bpm, setBpm] = useState('140');
  const [description, setDescription] = useState('');
  const [musicalKey, setMusicalKey] = useState('C#m');
  const [genreId, setGenreId] = useState('');
  const [price, setPrice] = useState('29.99');
  const [isActive, setIsActive] = useState(true);
  const [genres, setGenres] = useState<Array<{ id: number; name: string }>>([]);

  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [coverFile, setCoverFile] = useState<File | null>(null);
  const [coverPreview, setCoverPreview] = useState<string | null>(null);

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string>('');
  const [touched, setTouched] = useState<Record<string, boolean>>({});

  useEffect(() => {
    if (!isLoggedIn()) {
      router.replace('/login?next=/beats/upload');
    }
  }, [router]);

  useEffect(() => {
    mvpApi
      .listGenres()
      .then((data) => {
        setGenres(data);
        if (data.length > 0) setGenreId(String(data[0].id));
      })
      .catch(() => setGenres([]));
  }, []);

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
    return !!title.trim() && !!bpm && !!musicalKey.trim() && !!genreId && !!price;
  }, [title, bpm, musicalKey, genreId, price]);

  const fieldErrors = useMemo(() => {
    const errors: Record<string, string> = {};

    if (!title.trim()) errors.title = 'Title is required.';
    else if (title.trim().length < 3) errors.title = 'Title must be at least 3 characters.';

    if (!bpm) errors.bpm = 'BPM is required.';
    else if (Number(bpm) < 1 || Number(bpm) > 300) errors.bpm = 'BPM must be between 1 and 300.';

    if (!musicalKey.trim()) errors.musicalKey = 'Key is required.';
    if (!genreId) errors.genreId = 'Genre is required.';

    if (!price) errors.price = 'Price is required.';
    else if (Number(price) < 0 || Number(price) > 999) errors.price = 'Price must be between $0 and $999.';

    if (description.length > maxDescriptionLength) {
      errors.description = `Description must be ${maxDescriptionLength} characters or fewer.`;
    }

    return errors;
  }, [bpm, description, genreId, musicalKey, price, title]);

  const showError = (field: string) => touched[field] && fieldErrors[field];

  const onSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canSubmit || submitting || Object.keys(fieldErrors).length > 0) {
      setTouched({
        title: true,
        bpm: true,
        musicalKey: true,
        genreId: true,
        price: true,
        description: true,
      });
      return;
    }

    setSubmitting(true);
    setError('');

    try {
      const form = new FormData();
      form.append('title', title.trim());
      form.append('description', description.trim());
      form.append('bpm', bpm);
      form.append('musical_key', musicalKey.trim());
      form.append('genre', genreId);
      form.append('price', price);
      form.append('is_active', String(isActive));
      if (audioFile) form.append('preview_file', audioFile);
      if (coverFile) form.append('cover_image', coverFile);

      const created = await mvpApi.createBeat(form);
      router.push(`/beats/${created.slug}`);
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
            <label className="block text-sm text-gray-300 mb-2">Title <span className="text-red-400">*</span></label>
            <input
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, title: true }))}
              placeholder="Midnight Bounce"
              className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 outline-none focus:border-blue-500"
              required
            />
            {showError('title') && <p className="mt-2 text-xs text-red-400">{fieldErrors.title}</p>}
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-2">Description</label>
            <textarea
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              onBlur={() => setTouched((prev) => ({ ...prev, description: true }))}
              rows={4}
              placeholder="Describe the beat mood, instruments, and intended use"
              className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 outline-none focus:border-blue-500"
            />
            <div className="mt-2 flex items-center justify-between">
              <p className="text-xs text-gray-500">Help buyers understand the vibe and best use case.</p>
              <p className={`text-xs ${description.length > maxDescriptionLength ? 'text-red-400' : 'text-gray-500'}`}>
                {description.length}/{maxDescriptionLength}
              </p>
            </div>
            {showError('description') && <p className="mt-2 text-xs text-red-400">{fieldErrors.description}</p>}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-300 mb-2">BPM <span className="text-red-400">*</span></label>
              <input
                type="number"
                min={1}
                value={bpm}
                onChange={(e) => setBpm(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, bpm: true }))}
                className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 outline-none focus:border-blue-500"
                required
              />
              {showError('bpm') && <p className="mt-2 text-xs text-red-400">{fieldErrors.bpm}</p>}
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-2">Key <span className="text-red-400">*</span></label>
              <input
                value={musicalKey}
                onChange={(e) => setMusicalKey(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, musicalKey: true }))}
                placeholder="C#m"
                className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 outline-none focus:border-blue-500"
                required
              />
              {showError('musicalKey') && <p className="mt-2 text-xs text-red-400">{fieldErrors.musicalKey}</p>}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm text-gray-300 mb-2">Genre <span className="text-red-400">*</span></label>
              <select
                value={genreId}
                onChange={(e) => setGenreId(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, genreId: true }))}
                className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 outline-none focus:border-blue-500"
              >
                {genres.map((g) => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
              {showError('genreId') && <p className="mt-2 text-xs text-red-400">{fieldErrors.genreId}</p>}
            </div>
            <div>
              <label className="block text-sm text-gray-300 mb-2">Price ($) <span className="text-red-400">*</span></label>
              <input
                type="number"
                min={0}
                step="0.01"
                value={price}
                onChange={(e) => setPrice(e.target.value)}
                onBlur={() => setTouched((prev) => ({ ...prev, price: true }))}
                className="w-full rounded-lg bg-gray-800 border border-gray-700 px-3 py-2 outline-none focus:border-blue-500"
                required
              />
              {showError('price') && <p className="mt-2 text-xs text-red-400">{fieldErrors.price}</p>}
            </div>
          </div>

          <div>
            <label className="block text-sm text-gray-300 mb-2">Preview file (MP3/WAV, optional)</label>
            <input
              type="file"
              accept="audio/*"
              onChange={(e) => setAudioFile(e.target.files?.[0] || null)}
              className="block w-full text-sm text-gray-300 file:mr-3 file:rounded-md file:border-0 file:bg-blue-600 file:px-3 file:py-2 file:text-white hover:file:bg-blue-700"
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
              checked={isActive}
              onChange={(e) => setIsActive(e.target.checked)}
              className="h-4 w-4 accent-blue-600"
            />
            List beat in catalog
          </label>

          {error && <p className="text-red-400 text-sm rounded-lg border border-red-500/30 bg-red-500/10 px-3 py-2">{error}</p>}

          <button
            type="submit"
            disabled={!canSubmit || submitting || Object.keys(fieldErrors).length > 0}
            className="w-full rounded-lg bg-blue-600 hover:bg-blue-700 disabled:bg-gray-700 disabled:text-gray-400 text-white py-2.5 font-semibold transition"
          >
            {submitting ? 'Uploading beat...' : 'Upload Beat'}
          </button>
        </form>
      </div>
    </div>
  );
}
