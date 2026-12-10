import React, { useEffect, useState } from 'react';
import { format } from 'date-fns';
import { ShieldCheck, ShieldOff, Users as UsersIcon, Search } from 'lucide-react';
import { apiRequest } from '../../api/client';
import { useApp } from '../../context/AppContext';
import ConfirmDialog from '../../components/ConfirmDialog';
import AdminPageHeader from '../../components/admin/AdminPageHeader';

const FILTERS = [
  { key: 'all', label: 'All Accounts' },
  { key: 'users', label: 'Users' },
  { key: 'admins', label: 'Admins' },
  { key: 'verified', label: 'Verified' },
  { key: 'unverified', label: 'Unverified' },
];

export default function Users() {
  const { addToast, user: currentUser } = useApp();
  const [users, setUsers] = useState([]);
  const [filter, setFilter] = useState('all');
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [roleTarget, setRoleTarget] = useState(null);

  useEffect(() => {
    let active = true;
    async function load() {
      try {
        setLoading(true);
        const data = await apiRequest('/admin/users');
        if (!active) return;
        const raw = Array.isArray(data?.items) ? data.items : Array.isArray(data) ? data : [];
        setUsers(
          raw.map((u) => ({
            ...u,
            isVerified: Boolean(u.isVerified ?? u.verified),
            profileImage: u.profileImage || u.picture || '',
            joinedDate: u.joinedDate || u.createdAt || null,
          }))
        );
      } catch (err) {
        if (active) {
          setUsers([]);
          addToast(err.message || 'Failed to load user directory', 'error');
        }
      } finally {
        if (active) setLoading(false);
      }
    }
    load();
    return () => {
      active = false;
    };
  }, [addToast]);

  const handleToggleVerified = async (account) => {
    try {
      const nextVerified = !account.isVerified;
      const res = await apiRequest(`/admin/users/${encodeURIComponent(account.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ verified: nextVerified }),
      });
      setUsers((prev) =>
        prev.map((u) =>
          u.id === account.id ? { ...u, isVerified: Boolean(res?.user?.verified ?? nextVerified) } : u
        )
      );
      addToast(`${account.name || account.email} marked ${nextVerified ? 'verified' : 'unverified'}.`);
    } catch (err) {
      addToast(err.message || 'Failed to update verification state', 'error');
    }
  };

  const confirmRoleChange = async () => {
    if (!roleTarget) return;
    const nextRole = roleTarget.role === 'admin' ? 'user' : 'admin';
    try {
      const res = await apiRequest(`/admin/users/${encodeURIComponent(roleTarget.id)}`, {
        method: 'PATCH',
        body: JSON.stringify({ role: nextRole }),
      });
      setUsers((prev) =>
        prev.map((u) =>
          u.id === roleTarget.id ? { ...u, role: res?.user?.role || nextRole } : u
        )
      );
      addToast(`${roleTarget.name || roleTarget.email} role changed to ${nextRole}.`);
    } catch (err) {
      addToast(err.message || 'Failed to change user role', 'error');
    } finally {
      setRoleTarget(null);
    }
  };

  const query = searchTerm.trim().toLowerCase();
  const filteredUsers = users.filter((u) => {
    if (filter === 'users' && u.role === 'admin') return false;
    if (filter === 'admins' && u.role !== 'admin') return false;
    if (filter === 'verified' && !u.isVerified) return false;
    if (filter === 'unverified' && u.isVerified) return false;
    if (!query) return true;
    return (
      (u.name || '').toLowerCase().includes(query) ||
      (u.email || '').toLowerCase().includes(query) ||
      (u.phone || '').toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-6">
      <AdminPageHeader
        indexCode="/06"
        eyebrow="Identity & Permissions"
        title="Registered"
        accent="Accounts"
      >
        {FILTERS.map((f) => (
          <button
            key={f.key}
            type="button"
            onClick={() => setFilter(f.key)}
            className={`px-4 py-2 rounded-full text-xs font-medium transition-colors cursor-pointer ${
              filter === f.key
                ? 'bg-[#F4F5F3] text-[#0B0E0D] font-semibold shadow-sm'
                : 'glass-panel text-[#A1ABA5] hover:text-[#F4F5F3]'
            }`}
          >
            {f.label}
          </button>
        ))}
      </AdminPageHeader>

      <div className="glass-panel rounded-2xl p-4">
        <div className="relative">
          <Search className="w-4 h-4 text-[#7A857F] absolute left-3.5 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            placeholder="Search accounts by name, email, or phone..."
            className="w-full pl-10 pr-4 py-2.5 bg-[#0B0E0D]/80 border border-white/12 rounded-xl text-sm text-[#F4F5F3] placeholder-[#7A857F] focus:border-white/30 focus:outline-none"
          />
        </div>
      </div>

      <div className="glass-panel rounded-2xl overflow-hidden">
        {loading ? (
          <div className="p-8 space-y-3">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-14 bg-white/5 rounded-xl animate-pulse" />
            ))}
          </div>
        ) : filteredUsers.length === 0 ? (
          <div className="p-12 text-center">
            <UsersIcon className="w-8 h-8 text-[#7A857F] mx-auto mb-3" />
            <p className="text-sm font-medium text-[#F4F5F3]">No accounts match this filter</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead className="bg-[#0F1412] border-b border-white/10">
                <tr>
                  <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] font-medium text-[#A1ABA5]">
                    Account
                  </th>
                  <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] font-medium text-[#A1ABA5]">
                    Role
                  </th>
                  <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] font-medium text-[#A1ABA5]">
                    Identity
                  </th>
                  <th className="py-3.5 px-4 text-[11px] uppercase tracking-[0.16em] font-medium text-[#A1ABA5]">
                    Listings &amp; Trust
                  </th>
                  <th className="py-3.5 px-4 text-right text-[11px] uppercase tracking-[0.16em] font-medium text-[#A1ABA5]">
                    Controls
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/10">
                {filteredUsers.map((account) => {
                  const initials = (account.name || account.email || 'U')
                    .slice(0, 2)
                    .toUpperCase();
                  const isSelf = currentUser?.email === account.email;
                  return (
                    <tr key={account.id || account.email} className="hover:bg-white/[0.02]">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          {account.profileImage ? (
                            <img
                              src={account.profileImage}
                              alt={account.name}
                              className="w-9 h-9 rounded-full object-cover border border-white/15"
                            />
                          ) : (
                            <div className="w-9 h-9 rounded-full bg-white/10 border border-white/15 flex items-center justify-center text-xs font-medium text-[#F4F5F3]">
                              {initials}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="text-sm font-medium text-[#F4F5F3] truncate">
                              {account.name || 'Unnamed User'}
                            </p>
                            <p className="text-xs text-[#7A857F] truncate">
                              {account.email}
                              {account.joinedDate ? ` · ${format(new Date(account.joinedDate), 'MMM yyyy')}` : ''}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium border capitalize ${
                            account.role === 'admin'
                              ? 'bg-[#F4F5F3]/15 text-[#F4F5F3] border-white/25'
                              : 'bg-white/5 text-[#A1ABA5] border-white/10'
                          }`}
                        >
                          {account.role || 'user'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        {account.isVerified ? (
                          <span className="inline-flex items-center gap-1.5 text-xs text-emerald-300">
                            <ShieldCheck className="w-4 h-4" />
                            Verified
                          </span>
                        ) : (
                          <span className="text-xs text-[#7A857F]">Unverified</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <p className="text-sm text-[#F4F5F3] tabular-nums">
                          {account.listingCount ?? 0} {account.listingCount === 1 ? 'listing' : 'listings'}
                        </p>
                        <p className="text-xs text-[#7A857F] tabular-nums">
                          Score {account.trustScore ?? 50}/100
                        </p>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => handleToggleVerified(account)}
                            className={`px-3 py-1.5 rounded-full border text-xs font-medium inline-flex items-center gap-1 cursor-pointer transition-colors ${
                              account.isVerified
                                ? 'border-white/12 bg-white/5 text-[#A1ABA5] hover:text-white'
                                : 'border-emerald-400/30 bg-emerald-500/15 text-emerald-300 hover:bg-emerald-500/25'
                            }`}
                          >
                            {account.isVerified ? <ShieldOff className="w-3 h-3" /> : <ShieldCheck className="w-3 h-3" />}
                            <span>{account.isVerified ? 'Unverify' : 'Verify'}</span>
                          </button>
                          <button
                            type="button"
                            disabled={isSelf}
                            onClick={() => setRoleTarget(account)}
                            className="px-3 py-1.5 rounded-full border border-white/15 bg-white/5 text-xs font-medium text-[#F4F5F3] hover:bg-white/10 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer"
                          >
                            {account.role === 'admin' ? 'Make User' : 'Make Admin'}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      <ConfirmDialog
        isOpen={roleTarget !== null}
        onCancel={() => setRoleTarget(null)}
        onConfirm={confirmRoleChange}
        title="Change Account Role"
        message={`Change ${roleTarget?.name || roleTarget?.email || 'this account'} from ${roleTarget?.role || 'user'} to ${roleTarget?.role === 'admin' ? 'user' : 'admin'}?`}
        confirmText={roleTarget?.role === 'admin' ? 'Demote to User' : 'Promote to Admin'}
        variant={roleTarget?.role === 'admin' ? 'destructive' : 'default'}
      />
    </div>
  );
}
