import React, { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  ResponsiveContainer,
  CartesianGrid,
} from 'recharts';
import {
  Shield,
  Plus,
  Trash2,
  RefreshCw,
  Download,
  AlertTriangle,
  CheckCircle2,
  Ban,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { platformService, isUsingLiveFirebase } from '@/services/platformService';
import type {
  AuditLogRecord,
  CategoryDefinition,
  CleanupLogRecord,
  CouponRecord,
  InvitationRecord,
  PaymentRecord,
  PricingTier,
  SystemSettingsRecord,
  TemplateDefinition,
  UserProfile,
} from '@/types/domain';
import { formatCurrency, generateSecureSlug } from '@/utils/security';

export function AdminLoginPage() {
  const navigate = useNavigate();
  const { refreshUser } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const liveFirebase = isUsingLiveFirebase();

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const profile = await platformService.signIn(email, password);
      if (profile.role !== 'admin') {
        setError('Access denied: administrator role required.');
        return;
      }
      await refreshUser();
      navigate('/admin');
    } catch (err: any) {
      setError(err?.message || 'Login failed.');
    }
  };

  const handleSandboxAdmin = async () => {
    await platformService.signInSandboxAdmin();
    await refreshUser();
    navigate('/admin');
  };

  return (
    <div className="max-w-md mx-auto px-4 py-14">
      <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-xs space-y-5">
        <div className="flex items-center gap-2 text-rose-900">
          <Shield className="w-6 h-6" />
          <h1 className="font-display text-3xl font-bold text-stone-900">Admin Console</h1>
        </div>
        <p className="text-xs text-stone-600">
          Administrative actions require verified backend authorization claims and are permanently audit-logged.
        </p>
        {error && <p className="text-xs text-rose-700 font-semibold">{error}</p>}

        <form onSubmit={handleLogin} className="space-y-3 text-xs">
          <input
            type="email"
            required
            placeholder="Admin Email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-stone-300"
          />
          <input
            type="password"
            required
            placeholder="Password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full px-3 py-2.5 rounded-xl border border-stone-300"
          />
          <button type="submit" className="w-full py-3 rounded-xl bg-stone-900 text-white font-semibold cursor-pointer">
            Sign In to Admin
          </button>
        </form>

        {!liveFirebase && (
          <div className="pt-4 border-t border-stone-200 space-y-2">
            <p className="text-[11px] text-stone-500">
              Local Sandbox Preview Mode only (blocked automatically when Firebase is configured):
            </p>
            <button
              type="button"
              onClick={handleSandboxAdmin}
              className="w-full py-2.5 rounded-xl border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-950 text-xs font-semibold cursor-pointer"
            >
              Enter Sandbox Admin Session
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

type AdminTab =
  | 'overview'
  | 'templates'
  | 'categories'
  | 'pricing'
  | 'coupons'
  | 'users'
  | 'invitations'
  | 'payments'
  | 'expiration'
  | 'settings'
  | 'audit';

export function AdminDashboardPage() {
  const { user, loading: authLoading } = useAuth();
  const [tab, setTab] = useState<AdminTab>('overview');

  const [templates, setTemplates] = useState<TemplateDefinition[]>([]);
  const [categories, setCategories] = useState<CategoryDefinition[]>([]);
  const [coupons, setCoupons] = useState<CouponRecord[]>([]);
  const [users, setUsers] = useState<UserProfile[]>([]);
  const [invitations, setInvitations] = useState<InvitationRecord[]>([]);
  const [payments, setPayments] = useState<PaymentRecord[]>([]);
  const [auditLogs, setAuditLogs] = useState<AuditLogRecord[]>([]);
  const [cleanupLogs, setCleanupLogs] = useState<CleanupLogRecord[]>([]);
  const [settings, setSettings] = useState<SystemSettingsRecord | null>(null);
  const [statusMsg, setStatusMsg] = useState('');

  // Form states for Category & Coupon creation
  const [newCatName, setNewCatName] = useState('');
  const [newCouponCode, setNewCouponCode] = useState('');
  const [newCouponVal, setNewCouponVal] = useState(15);

  const loadAll = async () => {
    if (!user || user.role !== 'admin') return;
    const [tpls, cats, cpns, usrs, invs, pmts, auds, clns, stgs] = await Promise.all([
      platformService.listTemplates(true),
      platformService.listCategories(true),
      platformService.listCoupons(),
      platformService.adminListUsers(user.uid),
      platformService.adminListAllInvitations(user.uid),
      platformService.listPayments(),
      platformService.listAuditLogs(user.uid),
      platformService.listCleanupLogs(user.uid),
      platformService.getSystemSettings(),
    ]);
    setTemplates(tpls);
    setCategories(cats);
    setCoupons(cpns);
    setUsers(usrs);
    setInvitations(invs);
    setPayments(pmts);
    setAuditLogs(auds);
    setCleanupLogs(clns);
    setSettings(stgs);
  };

  useEffect(() => {
    if (user?.role === 'admin') loadAll();
  }, [user]);

  if (authLoading) {
    return <div className="p-12 text-center text-sm text-stone-500">Verifying admin session...</div>;
  }

  if (!user || user.role !== 'admin') {
    return (
      <div className="max-w-md mx-auto p-12 text-center space-y-4">
        <AlertTriangle className="w-10 h-10 text-rose-700 mx-auto" />
        <h1 className="font-display text-2xl font-bold">Administrator Access Required</h1>
        <Link to="/admin/login" className="inline-block px-5 py-2.5 rounded-full bg-rose-900 text-white text-xs font-semibold">
          Go to Admin Login
        </Link>
      </div>
    );
  }

  const totalRevenue = payments
    .filter((p) => p.status === 'captured')
    .reduce((sum, p) => sum + p.finalAmountInr, 0);
  const activeInvs = invitations.filter((i) => i.status === 'published').length;
  const expiredInvs = invitations.filter((i) => i.status === 'expired').length;
  const totalStorageKb = Math.round(
    invitations.reduce(
      (sum, inv) => sum + inv.photos.reduce((ps, p) => ps + p.sizeBytes, 0),
      0
    ) / 1024
  );

  const chartData = templates.slice(0, 6).map((t) => ({
    name: t.name.split(' ')[0],
    uses: t.purchaseCount,
  }));

  const handleToggleTemplateActive = async (tpl: TemplateDefinition) => {
    await platformService.saveTemplate({ ...tpl, active: !tpl.active }, user.uid);
    await loadAll();
  };

  const handleUpdateTemplatePrice = async (tpl: TemplateDefinition, priceInr: number) => {
    await platformService.saveTemplate({ ...tpl, priceInr, isFree: priceInr === 0 }, user.uid);
    setStatusMsg(`Updated ${tpl.name} price to ${formatCurrency(priceInr)}`);
    await loadAll();
  };

  const handleCreateCategory = async () => {
    if (!newCatName.trim()) return;
    const slug = newCatName.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    await platformService.saveCategory(
      {
        id: `cat_${generateSecureSlug(6)}`,
        slug,
        name: newCatName.trim(),
        occasionGroup: 'other',
        description: `Custom occasion category: ${newCatName.trim()}`,
        subcategories: [],
        sortOrder: categories.length + 1,
        active: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      user.uid
    );
    setNewCatName('');
    await loadAll();
  };

  const handleCreateCoupon = async () => {
    if (!newCouponCode.trim()) return;
    await platformService.saveCoupon(
      {
        id: `cpn_${generateSecureSlug(6)}`,
        code: newCouponCode.trim().toUpperCase(),
        discountType: 'percent',
        discountValue: newCouponVal,
        maxDiscountInr: 150,
        active: true,
        expiresAt: '2027-12-31',
        usageCount: 0,
        maxUsage: 1000,
        createdAt: new Date().toISOString(),
      },
      user.uid
    );
    setNewCouponCode('');
    await loadAll();
  };

  const handleManualCleanup = async () => {
    const res = await platformService.runExpirationCleanup(user.uid);
    setStatusMsg(`Expiration cleanup executed: ${res.cleanedCount} expired invitations purged.`);
    await loadAll();
  };

  const handleSaveSettings = async (patch: Partial<SystemSettingsRecord>) => {
    await platformService.updateSystemSettings(patch, user.uid);
    setStatusMsg('System settings updated.');
    await loadAll();
  };

  const handleExportPaymentsCsv = () => {
    const header = 'OrderID,Date,Template,FinalINR,Status\n';
    const rows = payments
      .map((p) => `${p.orderId},${p.createdAt},${p.templateName},${p.finalAmountInr},${p.status}`)
      .join('\n');
    const blob = new Blob([header + rows], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'invitestudio-payments.csv';
    a.click();
    URL.revokeObjectURL(url);
  };

  const tabs: Array<{ id: AdminTab; label: string }> = [
    { id: 'overview', label: 'Overview & Analytics' },
    { id: 'templates', label: 'Templates' },
    { id: 'categories', label: 'Categories' },
    { id: 'pricing', label: 'Pricing' },
    { id: 'coupons', label: 'Coupons' },
    { id: 'invitations', label: 'Invitations' },
    { id: 'users', label: 'Users' },
    { id: 'payments', label: 'Payments' },
    { id: 'expiration', label: 'Storage & Expiry' },
    { id: 'settings', label: 'Configuration' },
    { id: 'audit', label: 'Audit Logs' },
  ];

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-bold text-stone-900">InviteStudio Admin Console</h1>
          <p className="text-xs text-stone-500">Signed in as {user.email}</p>
        </div>
        {statusMsg && (
          <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-emerald-100 text-emerald-900 text-xs font-semibold">
            <CheckCircle2 className="w-3.5 h-3.5" />
            <span>{statusMsg}</span>
          </span>
        )}
      </div>

      {/* Tab Bar */}
      <div className="flex flex-wrap gap-1.5 bg-white p-2 rounded-2xl border border-stone-200">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer transition ${
              tab === t.id ? 'bg-stone-900 text-white' : 'text-stone-600 hover:bg-stone-100'
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {/* OVERVIEW & ANALYTICS */}
      {tab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {[
              { label: 'Registered Users', val: users.length },
              { label: 'Total Invitations', val: invitations.length },
              { label: 'Active Published', val: activeInvs },
              { label: 'Expired / Cleaned', val: expiredInvs },
              { label: 'Verified Revenue', val: formatCurrency(totalRevenue) },
              { label: 'Captured Payments', val: payments.filter((p) => p.status === 'captured').length },
              { label: 'Failed Payments', val: payments.filter((p) => p.status === 'failed').length },
              { label: 'Photo Storage (KB)', val: totalStorageKb },
            ].map((m) => (
              <div key={m.label} className="rounded-2xl border border-stone-200 bg-white p-4">
                <p className="text-[11px] text-stone-500 uppercase font-semibold">{m.label}</p>
                <p className="text-2xl font-bold text-stone-900 mt-1">{m.val}</p>
              </div>
            ))}
          </div>

          <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-3">
            <h2 className="font-display text-xl font-bold">Popular Templates Usage</h2>
            <div className="h-64 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartData}>
                  <CartesianGrid strokeDasharray="3 3" />
                  <XAxis dataKey="name" fontSize={12} />
                  <YAxis fontSize={12} />
                  <Tooltip />
                  <Bar dataKey="uses" fill="#881337" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      )}

      {/* TEMPLATES */}
      {tab === 'templates' && (
        <div className="rounded-2xl border border-stone-200 bg-white overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200">
                <th className="p-3">Template</th>
                <th className="p-3">Occasion</th>
                <th className="p-3">Tier</th>
                <th className="p-3">Price (INR)</th>
                <th className="p-3">Status</th>
                <th className="p-3">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {templates.map((tpl) => (
                <tr key={tpl.id}>
                  <td className="p-3 font-semibold">{tpl.name}</td>
                  <td className="p-3">{tpl.occasionGroup}</td>
                  <td className="p-3 uppercase font-mono">{tpl.tier}</td>
                  <td className="p-3 font-bold">{formatCurrency(tpl.priceInr)}</td>
                  <td className="p-3">{tpl.active ? 'Active' : 'Disabled'}</td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={() => handleToggleTemplateActive(tpl)}
                      className="px-3 py-1 rounded-lg border border-stone-300 hover:bg-stone-100 font-semibold cursor-pointer"
                    >
                      {tpl.active ? 'Disable' : 'Enable'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* CATEGORIES */}
      {tab === 'categories' && (
        <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4 text-xs">
          <div className="flex gap-2">
            <input
              type="text"
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="New dynamic category name (e.g. Mundan Ceremony)..."
              className="flex-1 px-3 py-2 rounded-xl border border-stone-300"
            />
            <button
              type="button"
              onClick={handleCreateCategory}
              className="inline-flex items-center gap-1 px-4 py-2 rounded-xl bg-rose-900 text-white font-semibold cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Add Category
            </button>
          </div>
          <div className="divide-y divide-stone-100">
            {categories.map((cat) => (
              <div key={cat.id} className="py-3 flex items-center justify-between">
                <div>
                  <p className="font-bold text-sm">{cat.name}</p>
                  <p className="text-stone-500">Slug: {cat.slug} • Subcategories: {cat.subcategories.length}</p>
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    if (window.confirm(`Delete category "${cat.name}"?`)) {
                      await platformService.deleteCategory(cat.id, user.uid);
                      await loadAll();
                    }
                  }}
                  className="p-2 text-rose-700 hover:bg-rose-50 rounded-lg cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* PRICING */}
      {tab === 'pricing' && (
        <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4 text-xs">
          <h2 className="font-display text-xl font-bold">Modify Template Prices Dynamically</h2>
          <div className="space-y-3">
            {templates.map((tpl) => (
              <div key={tpl.id} className="flex items-center justify-between gap-3 border-b border-stone-100 pb-2">
                <div>
                  <span className="font-bold">{tpl.name}</span>{' '}
                  <span className="text-stone-500">({tpl.tier})</span>
                </div>
                <div className="flex items-center gap-2">
                  {[0, 49, 99, 199, 299].map((price) => (
                    <button
                      key={price}
                      type="button"
                      onClick={() => handleUpdateTemplatePrice(tpl, price)}
                      className={`px-2.5 py-1 rounded-lg border cursor-pointer font-semibold ${
                        tpl.priceInr === price
                          ? 'bg-rose-900 text-white border-rose-900'
                          : 'border-stone-300 hover:bg-stone-100'
                      }`}
                    >
                      ₹{price}
                    </button>
                  ))}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* COUPONS */}
      {tab === 'coupons' && (
        <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4 text-xs">
          <div className="flex flex-wrap gap-2">
            <input
              type="text"
              value={newCouponCode}
              onChange={(e) => setNewCouponCode(e.target.value)}
              placeholder="COUPON CODE"
              className="px-3 py-2 rounded-xl border border-stone-300 font-mono uppercase"
            />
            <input
              type="number"
              value={newCouponVal}
              onChange={(e) => setNewCouponVal(Number(e.target.value))}
              className="w-24 px-3 py-2 rounded-xl border border-stone-300"
            />
            <button
              type="button"
              onClick={handleCreateCoupon}
              className="px-4 py-2 rounded-xl bg-rose-900 text-white font-semibold cursor-pointer"
            >
              Create % Coupon
            </button>
          </div>
          {coupons.map((c) => (
            <div key={c.id} className="flex items-center justify-between py-2 border-t border-stone-100">
              <span>
                <strong className="font-mono">{c.code}</strong> — {c.discountValue}% off (Used {c.usageCount}/{c.maxUsage})
              </span>
              <button
                type="button"
                onClick={async () => {
                  await platformService.deleteCoupon(c.id, user.uid);
                  await loadAll();
                }}
                className="text-rose-700 cursor-pointer"
              >
                Delete
              </button>
            </div>
          ))}
        </div>
      )}

      {/* INVITATIONS MANAGEMENT */}
      {tab === 'invitations' && (
        <div className="rounded-2xl border border-stone-200 bg-white overflow-x-auto text-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200">
                <th className="p-3">Title</th>
                <th className="p-3">Status</th>
                <th className="p-3">Slug</th>
                <th className="p-3">Expires</th>
                <th className="p-3">Photos</th>
                <th className="p-3">Moderation</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {invitations.map((inv) => (
                <tr key={inv.id}>
                  <td className="p-3 font-semibold">{inv.eventDetails.title}</td>
                  <td className="p-3 uppercase font-bold">{inv.status}</td>
                  <td className="p-3 font-mono">{inv.publicSlug || '-'}</td>
                  <td className="p-3 font-mono">{inv.expiresAt?.slice(0, 10) || '-'}</td>
                  <td className="p-3">{inv.photos.length}</td>
                  <td className="p-3">
                    <button
                      type="button"
                      onClick={async () => {
                        if (window.confirm('Disable this invitation & purge its photos?')) {
                          await platformService.adminDisableInvitation(inv.id, user.uid);
                          await loadAll();
                        }
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-rose-50 text-rose-800 border border-rose-200 cursor-pointer"
                    >
                      <Ban className="w-3 h-3" /> Disable
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* USERS MANAGEMENT */}
      {tab === 'users' && (
        <div className="rounded-2xl border border-stone-200 bg-white overflow-x-auto text-xs">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-stone-50 border-b border-stone-200">
                <th className="p-3">Email</th>
                <th className="p-3">Name</th>
                <th className="p-3">Role</th>
                <th className="p-3">Status</th>
                <th className="p-3">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-stone-100">
              {users.map((u) => (
                <tr key={u.uid}>
                  <td className="p-3 font-mono">{u.email}</td>
                  <td className="p-3">{u.fullName}</td>
                  <td className="p-3 uppercase font-bold">{u.role}</td>
                  <td className="p-3">{u.status}</td>
                  <td className="p-3">
                    {u.uid !== user.uid && (
                      <button
                        type="button"
                        onClick={async () => {
                          await platformService.adminToggleUserStatus(
                            u.uid,
                            u.status === 'active' ? 'suspended' : 'active',
                            user.uid
                          );
                          await loadAll();
                        }}
                        className="px-2.5 py-1 rounded-lg border border-stone-300 cursor-pointer"
                      >
                        {u.status === 'active' ? 'Suspend' : 'Reactivate'}
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* PAYMENTS */}
      {tab === 'payments' && (
        <div className="rounded-2xl border border-stone-200 bg-white p-5 space-y-4 text-xs">
          <div className="flex justify-between items-center">
            <h2 className="font-display text-xl font-bold">Payment Ledger</h2>
            <button
              type="button"
              onClick={handleExportPaymentsCsv}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-stone-900 text-white font-semibold cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" /> Export CSV
            </button>
          </div>
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-stone-50 border-b border-stone-200">
                  <th className="p-2.5">Order ID</th>
                  <th className="p-2.5">Template</th>
                  <th className="p-2.5">Final Amount</th>
                  <th className="p-2.5">Verified</th>
                  <th className="p-2.5">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td className="p-2.5 font-mono">{p.orderId}</td>
                    <td className="p-2.5">{p.templateName}</td>
                    <td className="p-2.5 font-bold">{formatCurrency(p.finalAmountInr)}</td>
                    <td className="p-2.5">{p.signatureVerified ? 'Yes' : 'No'}</td>
                    <td className="p-2.5 uppercase font-bold">{p.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* EXPIRATION & STORAGE CLEANUP */}
      {tab === 'expiration' && (
        <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4 text-xs">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="font-display text-xl font-bold">Expiration & Storage Cleanup Monitor</h2>
              <p className="text-stone-500">Active photo storage footprint: {totalStorageKb} KB across {invitations.length} invitations</p>
            </div>
            <button
              type="button"
              onClick={handleManualCleanup}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-900 text-white font-semibold cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Trigger Manual Cleanup
            </button>
          </div>
          {cleanupLogs.length === 0 ? (
            <p className="text-stone-500">No expiration cleanup batches logged yet.</p>
          ) : (
            <div className="divide-y divide-stone-100">
              {cleanupLogs.map((cl) => (
                <div key={cl.id} className="py-2.5 flex justify-between">
                  <span>Invitation {cl.invitationId} • Deleted {cl.deletedStoragePaths.length} files</span>
                  <span className="font-mono uppercase font-bold">{cl.status}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* SYSTEM CONFIGURATION */}
      {tab === 'settings' && settings && (
        <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-4 text-xs max-w-xl">
          <h2 className="font-display text-xl font-bold">Platform Configuration</h2>
          <div className="space-y-3">
            <label className="block space-y-1">
              <span className="font-semibold">Retention Days After Event End</span>
              <input
                type="number"
                value={settings.retentionDaysAfterEvent}
                onChange={(e) =>
                  handleSaveSettings({ retentionDaysAfterEvent: Number(e.target.value) })
                }
                className="w-full px-3 py-2 rounded-xl border border-stone-300"
              />
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.paidTemplateReusable}
                onChange={(e) => handleSaveSettings({ paidTemplateReusable: e.target.checked })}
              />
              <span className="font-semibold">Allow purchased templates to be reused across multiple invitations</span>
            </label>
            <label className="flex items-center gap-2 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.paymentSandboxMode}
                onChange={(e) => handleSaveSettings({ paymentSandboxMode: e.target.checked })}
              />
              <span className="font-semibold">Payment Sandbox Test Mode</span>
            </label>
          </div>
        </div>
      )}

      {/* AUDIT LOGS */}
      {tab === 'audit' && (
        <div className="rounded-2xl border border-stone-200 bg-white p-6 space-y-3 text-xs">
          <h2 className="font-display text-xl font-bold">Security & Admin Audit Trail</h2>
          {auditLogs.length === 0 ? (
            <p className="text-stone-500">No audit entries yet.</p>
          ) : (
            <div className="divide-y divide-stone-100">
              {auditLogs.map((log) => (
                <div key={log.id} className="py-2 flex flex-wrap justify-between gap-2">
                  <span>
                    <strong className="font-mono">{log.action}</strong> on {log.targetType}/{log.targetId} by {log.actorUid}
                  </span>
                  <span className="font-mono text-stone-400">{log.createdAt}</span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
