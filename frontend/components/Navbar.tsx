import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/router';
import { isLoggedIn, clearTokens } from '../lib/auth';

export default function Navbar() {
  const router = useRouter();
  const [loggedIn, setLoggedIn] = useState(false);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    setLoggedIn(isLoggedIn());
  }, []);

  const handleLogout = () => {
    clearTokens();
    setLoggedIn(false);
    router.push('/login');
  };

  if (!mounted) return null;

  return (
    <nav className="bg-gradient-to-r from-slate-900 to-slate-800 border-b border-blue-600/30 sticky top-0 z-50 backdrop-blur-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between items-center h-16">
          {/* Logo */}
          <div className="flex-shrink-0">
            <Link href="/" className="text-2xl font-bold bg-gradient-to-r from-blue-400 to-blue-600 bg-clip-text text-transparent hover:from-blue-300 hover:to-blue-500 transition">
              Mitchell Beats
            </Link>
          </div>

          {/* Center Navigation */}
          <div className="hidden md:flex space-x-8">
            <Link href="/beats" className="text-gray-300 hover:text-blue-400 font-medium transition duration-200 relative group">
              Beats
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-blue-400 to-blue-600 group-hover:w-full transition-all duration-300"></span>
            </Link>
            <Link href="/charts" className="text-gray-300 hover:text-blue-400 font-medium transition duration-200 relative group">
              Charts
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-blue-400 to-blue-600 group-hover:w-full transition-all duration-300"></span>
            </Link>
            <Link href="/users" className="text-gray-300 hover:text-blue-400 font-medium transition duration-200 relative group">
              Producers
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-blue-400 to-blue-600 group-hover:w-full transition-all duration-300"></span>
            </Link>
            <Link href="/daw" className="text-gray-300 hover:text-blue-400 font-medium transition duration-200 relative group">
              DAW Projects
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-blue-400 to-blue-600 group-hover:w-full transition-all duration-300"></span>
            </Link>
            <Link href="/orders" className="text-gray-300 hover:text-blue-400 font-medium transition duration-200 relative group">
              Orders
              <span className="absolute bottom-0 left-0 w-0 h-0.5 bg-gradient-to-r from-blue-400 to-blue-600 group-hover:w-full transition-all duration-300"></span>
            </Link>
          </div>

          {/* Right Navigation */}
          <div className="flex items-center space-x-4">
            {loggedIn ? (
              <>
                <Link href="/admin" className="text-gray-300 hover:text-blue-400 font-medium transition duration-200 hidden sm:inline-block">
                  Admin
                </Link>
                <Link
                  href="/profile"
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-800 text-white rounded-lg hover:from-blue-700 hover:to-blue-900 transition font-medium shadow-lg hover:shadow-blue-600/50"
                >
                  Profile
                </Link>
                <button
                  onClick={handleLogout}
                  className="px-4 py-2 text-gray-300 hover:text-red-400 font-medium transition duration-200 border border-gray-700 rounded-lg hover:border-red-500/50"
                >
                  Logout
                </button>
              </>
            ) : (
              <>
                <Link
                  href="/login"
                  className="text-gray-300 hover:text-blue-400 font-medium transition duration-200 px-4 py-2"
                >
                  Login
                </Link>
                <Link
                  href="/register"
                  className="px-4 py-2 bg-gradient-to-r from-blue-600 to-blue-800 text-white rounded-lg hover:from-blue-700 hover:to-blue-900 transition font-medium shadow-lg hover:shadow-blue-600/50"
                >
                  Sign Up
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
}
