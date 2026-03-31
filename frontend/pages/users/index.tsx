import React, { useState, useEffect, useCallback } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { mobileApi, MobileUserSummary } from '../../lib/api';

export default function UsersPage() {
  const [users, setUsers] = useState<MobileUserSummary[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [searching, setSearching] = useState(false);

  // Load all users on mount
  useEffect(() => {
    const fetchUsers = async () => {
      try {
        const res = await mobileApi.listUsers({ limit: 50 });
        setUsers(res.data || []);
      } catch (err) {
        console.error(err);
        setUsers([]);
      } finally {
        setLoading(false);
      }
    };
    fetchUsers();
  }, []);

  // Debounced search
  useEffect(() => {
    if (!search.trim()) {
      // Reset to all users when search is cleared
      const fetchAll = async () => {
        setSearching(true);
        try {
          const res = await mobileApi.listUsers({ limit: 50 });
          setUsers(res.data || []);
        } catch { setUsers([]); }
        finally { setSearching(false); }
      };
      fetchAll();
      return;
    }

    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await mobileApi.searchUsers(search.trim());
        setUsers(res.data || []);
      } catch { setUsers([]); }
      finally { setSearching(false); }
    }, 350);

    return () => clearTimeout(timer);
  }, [search]);

  return (
    <div className="min-h-screen bg-gray-950">
      {/* Header */}
      <div className="bg-gradient-to-r from-blue-900 to-blue-800 border-b border-blue-700/40">
        <div className="max-w-6xl mx-auto px-4 py-12">
          <h1 className="text-4xl font-bold text-white mb-2">Producers</h1>
          <p className="text-blue-300">Discover and connect with beat makers on the platform</p>

          {/* Search */}
          <div className="mt-6 relative max-w-xl">
            <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 text-lg">🔍</span>
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by username..."
              className="w-full pl-11 pr-4 py-3 bg-white/10 border border-white/20 rounded-xl text-white placeholder-gray-400 focus:outline-none focus:border-blue-400 focus:bg-white/15 transition text-base"
            />
            {searching && (
              <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 text-sm">...</span>
            )}
          </div>
        </div>
      </div>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-4 py-10">
        {loading ? (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
            {[...Array(10)].map((_, i) => (
              <div key={i} className="bg-gray-800 rounded-2xl p-6 animate-pulse">
                <div className="w-20 h-20 rounded-full bg-gray-700 mx-auto mb-4"></div>
                <div className="h-4 bg-gray-700 rounded mx-auto w-3/4"></div>
              </div>
            ))}
          </div>
        ) : users.length === 0 ? (
          <div className="text-center py-24">
            <div className="text-6xl mb-4">👥</div>
            <p className="text-gray-400 text-xl">No producers found</p>
            {search && <p className="text-gray-500 mt-2">Try a different search term</p>}
          </div>
        ) : (
          <>
            <p className="text-gray-400 mb-6 text-sm">{users.length} producer{users.length !== 1 ? 's' : ''} found</p>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-6">
              {users.map((user) => (
                <Link
                  key={user.id}
                  href={`/users/${user.id}`}
                  className="group bg-gray-800 hover:bg-gray-700 rounded-2xl p-6 text-center transition-all duration-200 hover:shadow-lg hover:shadow-blue-900/30 hover:-translate-y-1 border border-gray-700 hover:border-blue-600/50"
                >
                  {/* Avatar */}
                  <div className="w-20 h-20 rounded-full mx-auto mb-4 overflow-hidden bg-gradient-to-br from-blue-600 to-blue-900 flex items-center justify-center border-2 border-gray-700 group-hover:border-blue-500 transition">
                    {user.avatar_url ? (
                      <Image
                        src={user.avatar_url}
                        alt={user.username}
                        width={80}
                        height={80}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <span className="text-2xl font-bold text-white">
                        {user.username.charAt(0).toUpperCase()}
                      </span>
                    )}
                  </div>
                  <p className="font-semibold text-white truncate group-hover:text-blue-300 transition">
                    {user.username}
                  </p>
                  <p className="text-xs text-gray-500 mt-1 group-hover:text-gray-400 transition">View Profile →</p>
                </Link>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
