import React, { useState, useEffect, useRef } from 'react';
import { useRouter } from 'next/router';
import Link from 'next/link';
import Image from 'next/image';
import { mobileApi, authApi, MobileUserProfile, MobileBeatSummary } from '../../lib/api';
import { clearTokens, isLoggedIn } from '../../lib/auth';
import ImageCropModal from '../../components/ImageCropModal';

type CropTarget = 'avatar' | 'cover' | null;

export default function Profile() {
	const router = useRouter();
	const [user, setUser] = useState<MobileUserProfile | null>(null);
	const [avatarUrl, setAvatarUrl] = useState<string | null>(null);
	const [coverUrl, setCoverUrl] = useState<string | null>(null);
	const [beats, setBeats] = useState<MobileBeatSummary[]>([]);
	const [activeTab, setActiveTab] = useState('beats');
	const [loading, setLoading] = useState(true);
	const [error, setError] = useState('');

	const [cropTarget, setCropTarget] = useState<CropTarget>(null);
	const [cropImageSrc, setCropImageSrc] = useState<string>('');
	const avatarInputRef = useRef<HTMLInputElement>(null);
	const coverInputRef = useRef<HTMLInputElement>(null);

	useEffect(() => {
		if (!isLoggedIn()) {
			router.push('/login');
			return;
		}

		const fetchProfileData = async () => {
			try {
				const userData = await mobileApi.getMe();
				setUser(userData);

				// Profile endpoint is optional for page render.
				// If it fails, we still render using mobile profile data.
				let profileData: Awaited<ReturnType<typeof authApi.me>> | null = null;
				try {
					profileData = await authApi.me();
				} catch (profileErr) {
					console.warn('Profile details request failed, using mobile data fallback.', profileErr);
				}

				setAvatarUrl(profileData?.avatar_url ?? userData.avatar_url ?? null);
				setCoverUrl(profileData?.cover_image_url ?? null);

				const beatsData = await mobileApi.getUserBeats(userData.id);
				setBeats(beatsData.data ?? []);
			} catch (err: any) {
				if (err?.status === 401) {
					clearTokens();
					router.push('/login');
					return;
				}
				setError(err?.message || 'Failed to load profile');
				console.error(err);
			} finally {
				setLoading(false);
			}
		};

		fetchProfileData();
	}, [router]);

	const openFilePicker = (target: CropTarget) => {
		if (target === 'avatar') avatarInputRef.current?.click();
		else coverInputRef.current?.click();
	};

	const handleFileSelected = (e: React.ChangeEvent<HTMLInputElement>, target: CropTarget) => {
		const file = e.target.files?.[0];
		if (!file) return;
		const reader = new FileReader();
		reader.onload = () => {
			setCropImageSrc(reader.result as string);
			setCropTarget(target);
		};
		reader.readAsDataURL(file);
		e.target.value = '';
	};

	const handleSaveAvatar = async (blob: Blob) => {
		const res = await authApi.uploadAvatar(blob) as any;
		setAvatarUrl(res.avatar_url || null);
	};

	const handleSaveCover = async (blob: Blob) => {
		const res = await authApi.uploadCover(blob) as any;
		setCoverUrl(res.cover_image_url || null);
	};

	if (loading) {
		return (
			<div className="min-h-screen bg-gray-950 flex items-center justify-center">
				<div className="text-gray-400 text-lg animate-pulse">Loading profile...</div>
			</div>
		);
	}

	if (error || !user) {
		return (
			<div className="min-h-screen bg-gray-950 flex items-center justify-center">
				<div className="text-red-400">{error || 'Profile not found'}</div>
			</div>
		);
	}

	return (
		<div className="min-h-screen bg-gray-950">
			{/* Hidden file inputs */}
			<input ref={avatarInputRef} type="file" accept="image/*" className="hidden"
				onChange={(e) => handleFileSelected(e, 'avatar')} />
			<input ref={coverInputRef} type="file" accept="image/*" className="hidden"
				onChange={(e) => handleFileSelected(e, 'cover')} />

			{/* Crop Modal */}
			{cropTarget && cropImageSrc && (
				<ImageCropModal
					imageSrc={cropImageSrc}
					aspect={cropTarget === 'avatar' ? 1 : 16 / 5}
					title={cropTarget === 'avatar' ? 'Crop Profile Picture' : 'Crop Cover Photo'}
					onSave={cropTarget === 'avatar' ? handleSaveAvatar : handleSaveCover}
					onClose={() => { setCropTarget(null); setCropImageSrc(''); }}
				/>
			)}

			{/* Cover Photo */}
			<div
				className="relative h-64 sm:h-80 bg-gradient-to-r from-blue-900 to-blue-700 cursor-pointer group overflow-hidden"
				onClick={() => openFilePicker('cover')}
			>
				{coverUrl && <Image src={coverUrl} alt="Cover" fill className="object-cover" />}
				<div className="absolute inset-0 bg-black/0 group-hover:bg-black/50 transition flex items-center justify-center">
					<div className="opacity-0 group-hover:opacity-100 transition text-white text-center">
						<div className="text-4xl mb-1">📷</div>
						<p className="text-sm font-semibold bg-black/50 px-4 py-2 rounded-lg">Change Cover Photo</p>
					</div>
				</div>
			</div>

			{/* Profile Header */}
			<div className="bg-gray-900 border-b border-gray-800">
				<div className="max-w-6xl mx-auto px-4 pb-6">
					<div className="flex flex-col sm:flex-row sm:items-end gap-4 -mt-16 relative z-10">
						{/* Avatar */}
						<div
							className="w-32 h-32 sm:w-40 sm:h-40 rounded-full border-4 border-gray-900 bg-gray-700 flex items-center justify-center overflow-hidden flex-shrink-0 cursor-pointer group relative"
							onClick={() => openFilePicker('avatar')}
						>
							{avatarUrl
								? <Image src={avatarUrl} alt={user.username} fill className="object-cover" />
								: <span className="text-5xl font-bold text-gray-400">{user.username.charAt(0).toUpperCase()}</span>
							}
							<div className="absolute inset-0 bg-black/0 group-hover:bg-black/60 transition rounded-full flex items-center justify-center">
								<span className="opacity-0 group-hover:opacity-100 transition text-white text-2xl">📷</span>
							</div>
						</div>

						{/* User Info */}
						<div className="flex-1 pt-4 sm:pt-0">
							<h1 className="text-3xl font-bold text-white">{user.username}</h1>
							{user.bio && <p className="text-gray-400 mt-1 max-w-xl">{user.bio}</p>}
							{user.primary_genre && (
								<span className="inline-block mt-2 px-3 py-1 bg-blue-900/50 text-blue-300 text-xs rounded-full border border-blue-700">
									{user.primary_genre}
								</span>
							)}
						</div>

						<div className="sm:self-end pb-1">
							<Link href="/settings/profile"
								className="px-5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition text-sm">
								Edit Profile
							</Link>
						</div>
					</div>

					{/* Stats */}
					<div className="grid grid-cols-3 gap-4 mt-8 pt-6 border-t border-gray-800">
						{[
							{ label: 'Beats', value: user.beats_count },
							{ label: 'Followers', value: user.followers_count },
							{ label: 'Following', value: user.following_count },
						].map(({ label, value }) => (
							<div key={label} className="text-center">
								<div className="text-3xl font-bold text-white">{value}</div>
								<div className="text-gray-500 text-sm mt-1">{label}</div>
							</div>
						))}
					</div>
				</div>
			</div>

			{/* Tabs */}
			<div className="bg-gray-900 border-b border-gray-800 sticky top-16 z-20">
				<div className="max-w-6xl mx-auto px-4 flex">
					{['beats', 'about', 'followers', 'following'].map((tab) => (
						<button key={tab} onClick={() => setActiveTab(tab)}
							className={`py-4 px-6 font-semibold text-sm transition border-b-2 ${
								activeTab === tab
									? 'border-blue-500 text-blue-400'
									: 'border-transparent text-gray-500 hover:text-gray-300'
							}`}>
							{tab.charAt(0).toUpperCase() + tab.slice(1)}
						</button>
					))}
				</div>
			</div>

			{/* Tab Content */}
			<div className="max-w-6xl mx-auto px-4 py-8">
				{activeTab === 'beats' && (
					<div>
						<div className="flex items-center justify-between mb-6">
							<h2 className="text-2xl font-bold text-white">My Beats</h2>
							<Link href="/beats/upload"
								className="px-4 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-lg text-sm font-semibold transition">
								+ Upload Beat
							</Link>
						</div>
						{beats.length > 0 ? (
							<div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4">
								{beats.map((beat) => (
									<Link key={beat.id} href={`/beats/${beat.id}`}
										className="bg-gray-800 rounded-xl overflow-hidden hover:bg-gray-700 transition group border border-gray-700 hover:border-blue-600/50">
										<div className="relative w-full aspect-square bg-gradient-to-br from-blue-800 to-blue-950 overflow-hidden">
											{beat.cover_art_url
												? <Image src={beat.cover_art_url} alt={beat.title} fill className="object-cover group-hover:scale-105 transition duration-300" />
												: <div className="w-full h-full flex items-center justify-center text-5xl text-blue-400/30">♪</div>
											}
											<div className="absolute inset-0 bg-black/0 group-hover:bg-black/40 transition flex items-center justify-center">
												<span className="opacity-0 group-hover:opacity-100 text-white text-4xl transition">▶</span>
											</div>
										</div>
										<div className="p-3">
											<p className="font-bold text-white text-sm truncate">{beat.title}</p>
											<p className="text-gray-400 text-xs mt-0.5">{beat.genre}</p>
											<div className="flex items-center justify-between mt-2">
												<span className="text-gray-500 text-xs">❤️ {beat.likes_count}</span>
												<span className="text-blue-400 text-xs font-semibold">${parseFloat(beat.price).toFixed(2)}</span>
											</div>
										</div>
									</Link>
								))}
							</div>
						) : (
							<div className="bg-gray-800 rounded-xl p-12 text-center border border-gray-700">
								<div className="text-6xl mb-4">🎵</div>
								<p className="text-gray-400 text-lg mb-4">No beats uploaded yet</p>
								<Link href="/beats/upload"
									className="inline-block px-6 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-lg font-semibold transition">
									Upload Your First Beat
								</Link>
							</div>
						)}
					</div>
				)}

				{activeTab === 'about' && (
					<div className="bg-gray-800 rounded-xl p-8 max-w-2xl border border-gray-700">
						<h3 className="text-xl font-bold text-white mb-6">About</h3>
						<div className="space-y-5">
							{[
								{ label: 'Username', value: user.username },
								{ label: 'Email', value: user.email },
								{ label: 'Bio', value: user.bio || 'No bio added yet' },
								...(user.primary_genre ? [{ label: 'Primary Genre', value: user.primary_genre }] : []),
							].map(({ label, value }) => (
								<div key={label}>
									<label className="text-xs font-semibold text-gray-500 uppercase tracking-wider">{label}</label>
									<p className="text-gray-300 mt-1">{value}</p>
								</div>
							))}
							<div className="pt-4 border-t border-gray-700">
								<Link href="/settings/profile" className="text-blue-400 hover:text-blue-300 font-semibold text-sm">
									Edit Profile Information →
								</Link>
							</div>
						</div>
					</div>
				)}

				{activeTab === 'followers' && (
					<div className="bg-gray-800 rounded-xl p-12 border border-gray-700 text-center">
						<div className="text-5xl mb-4">👥</div>
						<p className="text-gray-400">Followers list coming soon</p>
					</div>
				)}

				{activeTab === 'following' && (
					<div className="bg-gray-800 rounded-xl p-12 border border-gray-700 text-center">
						<div className="text-5xl mb-4">➕</div>
						<p className="text-gray-400">Following list coming soon</p>
					</div>
				)}
			</div>
		</div>
	);
}
