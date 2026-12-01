import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { Menu, X, Mail, Sparkles, Shield, LogOut, LayoutDashboard, User } from 'lucide-react';
import { BRAND_CONFIG } from '@/config/brand';
import { useAuth } from '@/context/AuthContext';
import { isUsingLiveFirebase } from '@/services/platformService';

export function MainLayout({ children }: { children: React.ReactNode }) {
  const { user, signOut } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);
  const location = useLocation();
  const navigate = useNavigate();

  const liveFirebase = isUsingLiveFirebase();

  const navLinks = [
    { to: '/explore', label: 'Explore' },
    { to: '/weddings', label: 'Weddings' },
    { to: '/birthdays', label: 'Birthdays' },
    { to: '/anniversaries', label: 'Anniversaries' },
    { to: '/pricing', label: 'Pricing' },
    { to: '/how-it-works', label: 'How It Works' },
  ];

  const handleSignOut = async () => {
    await signOut();
    navigate('/');
    setMobileOpen(false);
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#faf9f6] text-stone-900">
      {/* Transparent Environment Banner when running without Firebase credentials */}
      {!liveFirebase && (
        <div className="bg-stone-900 text-amber-200 text-[11px] px-4 py-1.5 text-center border-b border-stone-800">
          <span>
            Local Sandbox Preview Active (IndexedDB Persistence + Simulated Razorpay Test Flow). Configure{' '}
            <code className="font-mono text-white">.env</code> for Live Firebase Auth, Firestore, Storage & Functions.
          </span>
        </div>
      )}

      {/* Primary Navigation */}
      <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-md border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4">
          <Link to="/" className="flex items-center gap-2.5 shrink-0">
            <div className="w-9 h-9 rounded-xl bg-rose-900 text-amber-100 flex items-center justify-center shadow-xs">
              <Mail className="w-5 h-5" />
            </div>
            <div>
              <span className="font-display text-xl font-bold tracking-tight text-stone-900">
                {BRAND_CONFIG.productName}
              </span>
            </div>
          </Link>

          {/* Desktop Links */}
          <nav aria-label="Primary" className="hidden lg:flex items-center gap-6 text-sm font-medium text-stone-600">
            {navLinks.map((link) => {
              const active = location.pathname === link.to;
              return (
                <Link
                  key={link.to}
                  to={link.to}
                  className={`transition-colors hover:text-rose-900 ${
                    active ? 'text-rose-900 font-semibold' : ''
                  }`}
                >
                  {link.label}
                </Link>
              );
            })}
          </nav>

          {/* Actions */}
          <div className="hidden lg:flex items-center gap-3">
            {user ? (
              <>
                {user.role === 'admin' && (
                  <Link
                    to="/admin"
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border border-amber-300 bg-amber-50 text-amber-900 hover:bg-amber-100"
                  >
                    <Shield className="w-3.5 h-3.5" />
                    <span>Admin</span>
                  </Link>
                )}
                <Link
                  to="/dashboard"
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-full text-xs font-semibold border border-stone-300 hover:bg-stone-100 text-stone-800"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>My Invitations</span>
                </Link>
                <Link
                  to="/create"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-rose-900 text-white hover:bg-rose-800 shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Create Invitation</span>
                </Link>
                <Link
                  to="/account"
                  aria-label="Account Settings"
                  className="p-2 rounded-full border border-stone-200 hover:bg-stone-100 text-stone-700"
                >
                  <User className="w-4 h-4" />
                </Link>
                <button
                  type="button"
                  onClick={handleSignOut}
                  aria-label="Sign out"
                  className="p-2 rounded-full border border-stone-200 hover:bg-rose-50 text-stone-600 hover:text-rose-900 cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </>
            ) : (
              <>
                <Link
                  to="/login"
                  className="px-4 py-2 rounded-full text-xs font-semibold text-stone-700 hover:bg-stone-100"
                >
                  Sign In
                </Link>
                <Link
                  to="/admin/login"
                  className="px-3 py-2 rounded-full text-xs font-medium text-stone-500 hover:text-stone-900"
                >
                  Admin
                </Link>
                <Link
                  to="/create"
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-full text-xs font-semibold bg-rose-900 text-white hover:bg-rose-800 shadow-xs"
                >
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Create Your Invitation</span>
                </Link>
              </>
            )}
          </div>

          {/* Mobile Menu Toggle */}
          <button
            type="button"
            onClick={() => setMobileOpen((o) => !o)}
            aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="lg:hidden p-2 rounded-xl border border-stone-200 text-stone-700 cursor-pointer"
          >
            {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileOpen && (
          <div className="lg:hidden border-t border-stone-200 bg-white px-4 py-4 space-y-3">
            <div className="grid grid-cols-2 gap-2">
              {navLinks.map((link) => (
                <Link
                  key={link.to}
                  to={link.to}
                  onClick={() => setMobileOpen(false)}
                  className="px-3 py-2.5 rounded-xl bg-stone-50 text-sm font-medium text-stone-800 hover:bg-stone-100"
                >
                  {link.label}
                </Link>
              ))}
            </div>
            <div className="pt-3 border-t border-stone-100 flex flex-col gap-2">
              <Link
                to="/create"
                onClick={() => setMobileOpen(false)}
                className="w-full py-3 rounded-xl bg-rose-900 text-white text-center text-sm font-semibold"
              >
                Create Your Invitation
              </Link>
              {user ? (
                <>
                  <Link
                    to="/dashboard"
                    onClick={() => setMobileOpen(false)}
                    className="w-full py-2.5 rounded-xl border border-stone-300 text-center text-sm font-semibold"
                  >
                    My Invitations ({user.fullName})
                  </Link>
                  {user.role === 'admin' && (
                    <Link
                      to="/admin"
                      onClick={() => setMobileOpen(false)}
                      className="w-full py-2.5 rounded-xl bg-amber-100 text-amber-900 text-center text-sm font-semibold"
                    >
                      Admin Console
                    </Link>
                  )}
                  <button
                    type="button"
                    onClick={handleSignOut}
                    className="w-full py-2.5 rounded-xl border border-rose-200 text-rose-800 text-sm font-semibold cursor-pointer"
                  >
                    Sign Out
                  </button>
                </>
              ) : (
                <div className="grid grid-cols-2 gap-2">
                  <Link
                    to="/login"
                    onClick={() => setMobileOpen(false)}
                    className="py-2.5 rounded-xl border border-stone-300 text-center text-sm font-semibold"
                  >
                    Login
                  </Link>
                  <Link
                    to="/signup"
                    onClick={() => setMobileOpen(false)}
                    className="py-2.5 rounded-xl border border-stone-300 text-center text-sm font-semibold"
                  >
                    Sign Up
                  </Link>
                </div>
              )}
            </div>
          </div>
        )}
      </header>

      {/* Main Content */}
      <main className="flex-1">{children}</main>

      {/* Comprehensive SaaS Footer */}
      <footer className="bg-stone-950 text-stone-300 border-t border-stone-800 mt-16">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8 text-sm">
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-white">
              <Mail className="w-5 h-5 text-amber-400" />
              <span className="font-display text-xl font-bold">{BRAND_CONFIG.productName}</span>
            </div>
            <p className="text-xs text-stone-400 leading-relaxed">
              {BRAND_CONFIG.tagline}. Designed for global traditions with privacy-first automatic photo expiry.
            </p>
            <p className="text-xs text-stone-500">
              {BRAND_CONFIG.supportEmail} • {BRAND_CONFIG.contactPhone}
            </p>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Occasions</h3>
            <ul className="space-y-1.5 text-xs text-stone-400">
              <li><Link to="/weddings" className="hover:text-white">Wedding Invitations</Link></li>
              <li><Link to="/birthdays" className="hover:text-white">Birthday Invitations</Link></li>
              <li><Link to="/anniversaries" className="hover:text-white">Anniversary Invitations</Link></li>
              <li><Link to="/occasions" className="hover:text-white">Housewarming & Other Events</Link></li>
              <li><Link to="/explore" className="hover:text-white">All Templates</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Platform</h3>
            <ul className="space-y-1.5 text-xs text-stone-400">
              <li><Link to="/pricing" className="hover:text-white">Transparent Pricing</Link></li>
              <li><Link to="/how-it-works" className="hover:text-white">How It Works</Link></li>
              <li><Link to="/about" className="hover:text-white">About Us</Link></li>
              <li><Link to="/faq" className="hover:text-white">FAQ</Link></li>
              <li><Link to="/contact" className="hover:text-white">Contact Support</Link></li>
            </ul>
          </div>

          <div className="space-y-2">
            <h3 className="text-xs font-bold uppercase tracking-wider text-white">Privacy & Trust</h3>
            <ul className="space-y-1.5 text-xs text-stone-400">
              <li><Link to="/privacy-policy" className="hover:text-white">Privacy Policy</Link></li>
              <li><Link to="/terms" className="hover:text-white">Terms & Conditions</Link></li>
              <li><Link to="/refund-policy" className="hover:text-white">Refund Policy</Link></li>
              <li><Link to="/data-deletion" className="hover:text-white">Data & Photo Deletion Policy</Link></li>
              <li><Link to="/admin/login" className="hover:text-white">Admin Console</Link></li>
            </ul>
          </div>
        </div>
        <div className="border-t border-stone-900 py-5 px-4 text-center text-xs text-stone-500">
          © {new Date().getFullYear()} {BRAND_CONFIG.legalEntity}. All rights reserved.
        </div>
      </footer>
    </div>
  );
}
