import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Plus, Edit3, Trash2, ExternalLink, CreditCard, AlertTriangle, Clock } from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { platformService } from '@/services/platformService';
import type { InvitationRecord, PaymentRecord } from '@/types/domain';
import { formatCurrency } from '@/utils/security';

export function MyInvitationsPage() {
  const { user, loading: authLoading } = useAuth();
  const [invitations, setInvitations] = useState<InvitationRecord[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    if (!user) return;
    const list = await platformService.listMyInvitations(user.uid);
    setInvitations(list);
    setLoading(false);
  };

  useEffect(() => {
    if (user) {
      load();
    } else if (!authLoading) {
      setLoading(false);
    }
  }, [user, authLoading]);

  const handleDelete = async (id: string) => {
    if (!user) return;
    if (!window.confirm('Delete this invitation and permanently erase all uploaded photos?')) return;
    await platformService.deleteInvitation(id, user.uid);
    await load();
  };

  if (!user && !authLoading) {
    return (
      <div className="max-w-lg mx-auto p-12 text-center space-y-4">
        <h1 className="font-display text-3xl font-bold">Sign In Required</h1>
        <p className="text-xs text-stone-600">Sign in to access your invitations, drafts, and analytics.</p>
        <Link to="/login?redirect=/dashboard" className="inline-block px-6 py-3 rounded-full bg-rose-900 text-white text-xs font-semibold">
          Sign In
        </Link>
      </div>
    );
  }

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-10 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-stone-900">My Invitations</h1>
          <p className="text-xs text-stone-500">Manage drafts, published links, and expiration schedules</p>
        </div>
        <div className="flex items-center gap-2">
          <Link to="/dashboard/payments" className="px-4 py-2 rounded-full border border-stone-300 text-xs font-semibold hover:bg-stone-100">
            Payment History
          </Link>
          <Link to="/dashboard/settings" className="px-4 py-2 rounded-full border border-stone-300 text-xs font-semibold hover:bg-stone-100">
            Settings
          </Link>
          <Link
            to="/create"
            className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-full bg-rose-900 text-white text-xs font-semibold hover:bg-rose-800"
          >
            <Plus className="w-4 h-4" />
            <span>New Invitation</span>
          </Link>
        </div>
      </div>

      {loading ? (
        <div className="p-8 text-center text-sm text-stone-500">Loading your invitations...</div>
      ) : invitations.length === 0 ? (
        <div className="rounded-2xl border border-stone-200 bg-white p-12 text-center space-y-3">
          <p className="font-display text-2xl font-bold">No invitations created yet</p>
          <p className="text-xs text-stone-500">Choose from our 3 free templates or premium editions to get started.</p>
          <Link to="/create" className="inline-block px-6 py-2.5 rounded-full bg-rose-900 text-white text-xs font-semibold">
            Create Your First Invitation
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {invitations.map((inv) => (
            <div key={inv.id} className="rounded-2xl border border-stone-200 bg-white p-5 flex flex-col justify-between space-y-4 shadow-xs">
              <div className="space-y-2">
                <div className="flex items-center justify-between gap-2">
                  <span
                    className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                      inv.status === 'published'
                        ? 'bg-emerald-100 text-emerald-800'
                        : inv.status === 'expired' || inv.status === 'disabled'
                        ? 'bg-rose-100 text-rose-800'
                        : 'bg-stone-100 text-stone-700'
                    }`}
                  >
                    {inv.status}
                  </span>
                  <span className="text-[11px] font-mono text-stone-500">{inv.eventDetails.date}</span>
                </div>
                <h2 className="font-display text-xl font-bold text-stone-900 line-clamp-1">
                  {inv.eventDetails.title}
                </h2>
                <p className="text-xs text-stone-500 line-clamp-1">{inv.eventDetails.venueName}</p>
                {inv.expiresAt && (
                  <p className="text-[11px] text-stone-400 flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    <span>Expires {inv.expiresAt.slice(0, 10)} • Photos: {inv.photos.length}</span>
                  </p>
                )}
              </div>

              <div className="pt-3 border-t border-stone-100 flex items-center justify-between gap-2 text-xs">
                <Link
                  to={`/editor/${inv.id}`}
                  className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-stone-300 hover:bg-stone-100 font-semibold"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  <span>Edit</span>
                </Link>

                {inv.status === 'published' && inv.publicSlug && (
                  <Link
                    to={`/i/${inv.publicSlug}`}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-stone-900 text-white font-semibold"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                    <span>View Live</span>
                  </Link>
                )}

                <button
                  type="button"
                  onClick={() => handleDelete(inv.id)}
                  aria-label="Delete invitation"
                  className="p-1.5 rounded-lg border border-rose-200 text-rose-700 hover:bg-rose-50 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function PaymentHistoryPage() {
  const { user } = useAuth();
  const [payments, setPayments] = useState<PaymentRecord[]>([]);

  useEffect(() => {
    if (user) {
      platformService.listPayments(user.uid).then(setPayments);
    }
  }, [user]);

  return (
    <div className="max-w-5xl mx-auto px-4 py-10 space-y-6">
      <div className="flex items-center justify-between">
        <h1 className="font-display text-3xl font-bold">Payment History</h1>
        <Link to="/dashboard" className="text-xs font-semibold text-rose-900 underline">
          ← Back to My Invitations
        </Link>
      </div>

      <div className="rounded-2xl border border-stone-200 bg-white overflow-x-auto">
        {payments.length === 0 ? (
          <div className="p-10 text-center text-xs text-stone-500">
            <CreditCard className="w-8 h-8 mx-auto text-stone-300 mb-2" />
            No template purchases recorded yet.
          </div>
        ) : (
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200 text-stone-700">
                <th className="p-3">Date</th>
                <th className="p-3">Template</th>
                <th className="p-3">Order ID</th>
                <th className="p-3">Amount</th>
                <th className="p-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="p-3 font-mono">{p.createdAt.slice(0, 10)}</td>
                  <td className="p-3 font-semibold">{p.templateName}</td>
                  <td className="p-3 font-mono text-stone-500">{p.orderId}</td>
                  <td className="p-3 font-bold">{formatCurrency(p.finalAmountInr)}</td>
                  <td className="p-3 uppercase font-bold text-emerald-700">{p.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}

export function DeleteAccountPage() {
  const { user, refreshUser } = useAuth();
  const navigate = useNavigate();
  const [confirmText, setConfirmText] = useState('');
  const [busy, setBusy] = useState(false);

  if (!user) {
    return (
      <div className="max-w-md mx-auto p-12 text-center text-sm">
        <Link to="/login" className="text-rose-900 underline">Sign in required</Link>
      </div>
    );
  }

  const handleDeleteAccount = async () => {
    if (confirmText !== 'DELETE') return;
    setBusy(true);
    try {
      await platformService.deleteCurrentAccount(user.uid);
      await refreshUser();
      navigate('/');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      <div className="rounded-2xl border border-rose-200 bg-white p-6 sm:p-8 space-y-5">
        <AlertTriangle className="w-10 h-10 text-rose-700" />
        <h1 className="font-display text-3xl font-bold text-stone-900">Delete Account & All Data</h1>
        <p className="text-xs text-stone-600 leading-relaxed">
          This permanently deletes your profile, all draft and published invitations, public links, and every uploaded photograph stored in our system. This cannot be undone.
        </p>
        <div className="space-y-1.5 text-xs">
          <label className="font-semibold text-stone-700">Type DELETE to confirm</label>
          <input
            type="text"
            value={confirmText}
            onChange={(e) => setConfirmText(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-stone-300 font-mono"
          />
        </div>
        <button
          type="button"
          disabled={confirmText !== 'DELETE' || busy}
          onClick={handleDeleteAccount}
          className="w-full py-3 rounded-xl bg-rose-700 hover:bg-rose-800 text-white text-xs font-semibold cursor-pointer disabled:opacity-40"
        >
          {busy ? 'Deleting Account & Purging Photos...' : 'Permanently Delete Account'}
        </button>
      </div>
    </div>
  );
}
