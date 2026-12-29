import { useMemo, useState } from 'react';
import {
  Edit3,
  GraduationCap,
  KeyRound,
  Loader2,
  Plus,
  Search,
  ShieldCheck,
  UserCheck,
  UserPlus,
  UserX,
  X,
} from 'lucide-react';
import { supabase, TABLES } from '../lib/supabase';

const DIVISION_SUGGESTIONS = [
  'Redaksi / Konten',
  'PPLG / IT & Digital',
  'Sosial Media & Video',
  'Desain Grafis',
  'Marketing & Bisnis',
  'Pembimbing PKL',
];

const EMPTY_FORM = {
  nama: '',
  instansi: 'SMKN 1 Purwokerto',
  divisi: '',
  role: 'siswa',
  pin: '',
};

export default function MentorUsersTab({
  currentUser,
  users,
  onUsersChanged,
}) {
  const [roleFilter, setRoleFilter] = useState('ALL');
  const [statusFilter, setStatusFilter] = useState('ACTIVE');
  const [searchQuery, setSearchQuery] = useState('');

  const [formData, setFormData] = useState(EMPTY_FORM);
  const [editingUser, setEditingUser] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const [resetPinUser, setResetPinUser] = useState(null);
  const [newPin, setNewPin] = useState('');
  const [resettingPin, setResettingPin] = useState(false);
  const [togglingId, setTogglingId] = useState(null);

  const filteredUsers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return users
      .filter((u) => {
        if (roleFilter !== 'ALL' && u.role !== roleFilter) return false;
        if (statusFilter === 'ACTIVE' && !u.aktif) return false;
        if (statusFilter === 'INACTIVE' && u.aktif) return false;
        if (!q) return true;
        const haystack = [u.nama, u.instansi, u.divisi, u.role]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        return haystack.includes(q);
      })
      .slice()
      .sort((a, b) => {
        if (a.aktif !== b.aktif) return a.aktif ? -1 : 1;
        return String(a.nama || '').localeCompare(String(b.nama || ''), 'id');
      });
  }, [users, roleFilter, statusFilter, searchQuery]);

  const counts = useMemo(() => {
    return users.reduce(
      (acc, u) => {
        if (u.aktif && u.role === 'siswa') acc.siswaAktif += 1;
        if (u.aktif && u.role === 'pembina') acc.pembinaAktif += 1;
        if (!u.aktif) acc.nonaktif += 1;
        return acc;
      },
      { siswaAktif: 0, pembinaAktif: 0, nonaktif: 0 }
    );
  }, [users]);

  const startEditUser = (user) => {
    setEditingUser(user);
    setFormData({
      nama: user.nama || '',
      instansi: user.instansi || user.asal_sekolah || '',
      divisi: user.divisi || '',
      role: user.role || 'siswa',
      pin: '',
    });
    setFeedback(null);
  };

  const cancelEdit = () => {
    setEditingUser(null);
    setFormData(EMPTY_FORM);
  };

  const handleSubmitForm = async (e) => {
    e.preventDefault();
    setFeedback(null);

    const nama = formData.nama.trim();
    const instansi = formData.instansi.trim();
    const divisi = formData.divisi.trim();
    const role = formData.role;
    const pin = formData.pin.trim();

    if (!nama || !instansi) {
      setFeedback({
        type: 'error',
        text: 'Nama lengkap dan asal sekolah/kampus wajib diisi.',
      });
      return;
    }

    if (!editingUser && !/^\d{4}$/.test(pin)) {
      setFeedback({
        type: 'error',
        text: 'PIN harus terdiri dari tepat 4 digit angka.',
      });
      return;
    }

    setSubmitting(true);
    try {
      if (editingUser) {
        const { error } = await supabase
          .from(TABLES.USERS)
          .update({
            nama,
            instansi,
            divisi: divisi || null,
            role,
          })
          .eq('id', editingUser.id);

        if (error) throw error;
        setFeedback({
          type: 'success',
          text: `Data ${nama} diperbarui.`,
        });
        cancelEdit();
      } else {
        const { error } = await supabase.from(TABLES.USERS).insert({
          nama,
          instansi,
          divisi: divisi || null,
          role,
          pin,
          aktif: true,
        });

        if (error) throw error;
        setFeedback({
          type: 'success',
          text: `Akun "${nama}" ditambahkan.`,
        });
        setFormData(EMPTY_FORM);
      }

      await onUsersChanged();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Gagal menyimpan data pengguna.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleToggleActive = async (user) => {
    if (String(user.id) === String(currentUser?.id)) {
      setFeedback({
        type: 'error',
        text: 'Tidak dapat menonaktifkan akun yang sedang login.',
      });
      return;
    }

    setTogglingId(user.id);
    setFeedback(null);
    try {
      const nextActive = !user.aktif;
      const { error } = await supabase
        .from(TABLES.USERS)
        .update({ aktif: nextActive })
        .eq('id', user.id);

      if (error) throw error;

      setFeedback({
        type: 'success',
        text: `${user.nama} ${
          nextActive ? 'diaktifkan kembali' : 'dinonaktifkan'
        }.`,
      });
      await onUsersChanged();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Gagal mengubah status aktif.',
      });
    } finally {
      setTogglingId(null);
    }
  };

  const handleResetPinSubmit = async (e) => {
    e.preventDefault();
    if (!resetPinUser) return;
    if (!/^\d{4}$/.test(newPin)) {
      setFeedback({
        type: 'error',
        text: 'PIN baru harus 4 digit angka.',
      });
      return;
    }

    setResettingPin(true);
    setFeedback(null);
    try {
      const { error } = await supabase
        .from(TABLES.USERS)
        .update({ pin: newPin })
        .eq('id', resetPinUser.id);

      if (error) throw error;

      setFeedback({
        type: 'success',
        text: `PIN ${resetPinUser.nama} berhasil direset.`,
      });
      setResetPinUser(null);
      setNewPin('');
      await onUsersChanged();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.message || 'Gagal mereset PIN.',
      });
    } finally {
      setResettingPin(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Kolom Kiri: Form Tambah / Edit Akun */}
      <section className="lg:col-span-4 rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-2">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
              Manajemen Akun
            </p>
            <h2 className="text-base sm:text-lg font-bold text-[#0B1F3A] mt-0.5 flex items-center gap-2">
              <UserPlus className="h-4 w-4 text-[#0B1F3A]" />
              <span>{editingUser ? 'Edit Pengguna' : 'Tambah Akun Baru'}</span>
            </h2>
          </div>
          {editingUser && (
            <button
              type="button"
              onClick={cancelEdit}
              className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              title="Batal edit"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <form onSubmit={handleSubmitForm} className="space-y-3.5">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Nama Lengkap
            </label>
            <input
              type="text"
              required
              value={formData.nama}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, nama: e.target.value }))
              }
              placeholder="Contoh: Ahmad Fauzi"
              className="w-full h-10 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Asal Sekolah / Kampus
            </label>
            <input
              type="text"
              required
              value={formData.instansi}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, instansi: e.target.value }))
              }
              placeholder="SMKN 1 Purwokerto / Universitas..."
              className="w-full h-10 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
              Divisi
            </label>
            <input
              type="text"
              list="divisi-suggestions"
              value={formData.divisi}
              onChange={(e) =>
                setFormData((prev) => ({ ...prev, divisi: e.target.value }))
              }
              placeholder="Redaksi / Konten, PPLG / IT..."
              className="w-full h-10 rounded-xl border border-slate-200 px-3.5 text-sm text-slate-900 focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
            />
            <datalist id="divisi-suggestions">
              {DIVISION_SUGGESTIONS.map((item) => (
                <option key={item} value={item} />
              ))}
            </datalist>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                Peran
              </label>
              <select
                value={formData.role}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, role: e.target.value }))
                }
                className="w-full h-10 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm font-medium text-slate-900 focus:border-[#0B1F3A] focus:outline-none"
              >
                <option value="siswa">Anak PKL (siswa)</option>
                <option value="pembina">Pembimbing (pembina)</option>
              </select>
            </div>

            {!editingUser && (
              <div>
                <label className="block text-xs font-semibold uppercase tracking-wider text-slate-500 mb-1">
                  PIN 4 Digit
                </label>
                <input
                  type="text"
                  inputMode="numeric"
                  pattern="[0-9]*"
                  maxLength={4}
                  required
                  value={formData.pin}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      pin: e.target.value.replace(/\D/g, '').slice(0, 4),
                    }))
                  }
                  placeholder="1234"
                  className="w-full h-10 rounded-xl border border-slate-200 px-3 text-center text-sm font-bold tracking-[0.4em] tabular-nums text-[#0B1F3A] focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
                />
              </div>
            )}
          </div>

          {feedback && (
            <div
              className={`inline-flex w-full items-center gap-2 rounded-full border px-3 py-1.5 text-xs font-medium ${
                feedback.type === 'success'
                  ? 'border-emerald-200/80 bg-emerald-50 text-emerald-700'
                  : 'border-rose-200/80 bg-rose-50 text-[#E11D48]'
              }`}
            >
              <span
                className={`h-1.5 w-1.5 rounded-full shrink-0 ${
                  feedback.type === 'success' ? 'bg-emerald-500' : 'bg-[#E11D48]'
                }`}
              />
              <span className="truncate">{feedback.text}</span>
            </div>
          )}

          <div className="flex gap-2 pt-1">
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 h-10 inline-flex items-center justify-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 text-xs sm:text-sm font-bold text-white transition hover:bg-[#15345E] disabled:opacity-60 cursor-pointer"
            >
              {submitting ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin" />
                  <span>Menyimpan...</span>
                </>
              ) : editingUser ? (
                <span>Simpan Perubahan</span>
              ) : (
                <>
                  <Plus className="h-4 w-4" />
                  <span>Tambah Akun</span>
                </>
              )}
            </button>
            {editingUser && (
              <button
                type="button"
                onClick={cancelEdit}
                className="h-10 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
              >
                Batal
              </button>
            )}
          </div>
        </form>
      </section>

      {/* Kolom Kanan: Daftar Seluruh Akun */}
      <section className="lg:col-span-8 rounded-2xl bg-white border border-slate-200/80 shadow-[0_1px_2px_rgba(15,23,42,0.04)] overflow-hidden">
        <div className="border-b border-slate-200/80 px-4 sm:px-5 py-4 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
          <div>
            <h2 className="text-base font-bold text-[#0B1F3A]">
              Daftar Peserta &amp; Pembimbing
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              {counts.siswaAktif} anak PKL aktif &bull; {counts.pembinaAktif}{' '}
              pembimbing aktif &bull; {counts.nonaktif} nonaktif
            </p>
          </div>
        </div>

        {/* Filter Bar */}
        <div className="bg-[#F8FAFC]/70 border-b border-slate-200/80 px-4 sm:px-5 py-3 flex flex-col sm:flex-row gap-2.5 sm:items-center sm:justify-between">
          <div className="relative flex-1 max-w-xs">
            <Search className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari nama, sekolah, divisi..."
              className="w-full h-9 rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs sm:text-sm focus:border-[#0B1F3A] focus:outline-none"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm text-slate-700 focus:border-[#0B1F3A] focus:outline-none"
            >
              <option value="ALL">Semua Peran</option>
              <option value="siswa">Anak PKL</option>
              <option value="pembina">Pembimbing</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs sm:text-sm text-slate-700 focus:border-[#0B1F3A] focus:outline-none"
            >
              <option value="ACTIVE">Hanya Aktif</option>
              <option value="INACTIVE">Nonaktif</option>
              <option value="ALL">Semua Status</option>
            </select>
          </div>
        </div>

        {/* Empty State */}
        {filteredUsers.length === 0 ? (
          <div className="p-10 text-center text-xs sm:text-sm text-slate-500">
            Tidak ada akun yang cocok dengan filter.
          </div>
        ) : (
          <>
            {/* Mobile View: Clean Stacked Cards */}
            <div className="md:hidden divide-y divide-slate-100">
              {filteredUsers.map((u) => (
                <article
                  key={u.id}
                  className={`p-4 space-y-2.5 ${!u.aktif ? 'opacity-65' : ''}`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-[#0B1F3A] truncate">
                        {u.nama}
                      </p>
                      <p className="text-xs text-slate-500 truncate">
                        {u.instansi || u.asal_sekolah || '-'}
                        {u.divisi ? ` • ${u.divisi}` : ''}
                      </p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full border px-2 py-0.5 text-[11px] font-semibold ${
                        u.aktif
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                          : 'bg-slate-100 text-slate-500 border-slate-200'
                      }`}
                    >
                      {u.aktif ? 'Aktif' : 'Nonaktif'}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                    {u.role === 'siswa' ? (
                      <span className="inline-flex items-center gap-1 rounded-full bg-[#0B1F3A]/8 border border-[#0B1F3A]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B1F3A]">
                        <GraduationCap className="h-3 w-3" />
                        Anak PKL
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#E11D48]">
                        <ShieldCheck className="h-3 w-3" />
                        Pembimbing
                      </span>
                    )}

                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => startEditUser(u)}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-slate-700 cursor-pointer"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setResetPinUser(u);
                          setNewPin('');
                        }}
                        className="rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-[#0B1F3A] cursor-pointer"
                      >
                        PIN
                      </button>
                      <button
                        type="button"
                        onClick={() => handleToggleActive(u)}
                        disabled={togglingId === u.id}
                        className={`rounded-lg border px-2.5 py-1 text-[11px] font-semibold cursor-pointer ${
                          u.aktif
                            ? 'border-rose-200/80 bg-rose-50 text-[#E11D48]'
                            : 'border-emerald-200/80 bg-emerald-50 text-emerald-700'
                        }`}
                      >
                        {u.aktif ? 'Nonaktifkan' : 'Aktifkan'}
                      </button>
                    </div>
                  </div>
                </article>
              ))}
            </div>

            {/* Desktop View: Tabel Bersih */}
            <div className="hidden md:block overflow-x-auto">
              <table className="hidden md:table min-w-full divide-y divide-slate-200/80 text-left text-xs">
                <thead className="bg-[#F8FAFC] text-[11px] font-bold uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3">Nama &amp; Sekolah/Kampus</th>
                    <th className="px-4 py-3">Divisi</th>
                    <th className="px-4 py-3">Peran &amp; Status</th>
                    <th className="px-5 py-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 bg-white">
                  {filteredUsers.map((u) => (
                    <tr
                      key={u.id}
                      className={`hover:bg-slate-50/70 ${!u.aktif ? 'opacity-65' : ''}`}
                    >
                      <td className="px-5 py-3.5">
                        <p className="font-bold text-[#0B1F3A] text-sm">{u.nama}</p>
                        <p className="text-[11px] text-slate-500">
                          {u.instansi || u.asal_sekolah || '-'}
                        </p>
                      </td>

                      <td className="px-4 py-3.5 text-slate-700">
                        {u.divisi || '-'}
                      </td>

                      <td className="px-4 py-3.5 whitespace-nowrap">
                        <div className="flex flex-col items-start gap-1">
                          {u.role === 'siswa' ? (
                            <span className="inline-flex items-center gap-1 rounded-full bg-[#0B1F3A]/8 border border-[#0B1F3A]/15 px-2.5 py-0.5 text-[11px] font-semibold text-[#0B1F3A]">
                              <GraduationCap className="h-3 w-3" />
                              Anak PKL
                            </span>
                          ) : (
                            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 border border-rose-200/80 px-2.5 py-0.5 text-[11px] font-semibold text-[#E11D48]">
                              <ShieldCheck className="h-3 w-3" />
                              Pembimbing
                            </span>
                          )}
                          <span
                            className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-semibold ${
                              u.aktif
                                ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                                : 'bg-slate-100 text-slate-500 border-slate-200'
                            }`}
                          >
                            {u.aktif ? 'Aktif' : 'Nonaktif'}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-3.5 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => startEditUser(u)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                          >
                            <Edit3 className="h-3 w-3" />
                            <span>Edit</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              setResetPinUser(u);
                              setNewPin('');
                            }}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-[11px] font-semibold text-[#0B1F3A] hover:bg-slate-50 cursor-pointer"
                          >
                            <KeyRound className="h-3 w-3" />
                            <span>Reset PIN</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleToggleActive(u)}
                            disabled={togglingId === u.id}
                            className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1.5 text-[11px] font-semibold cursor-pointer disabled:opacity-50 ${
                              u.aktif
                                ? 'border-rose-200/80 bg-rose-50 text-[#E11D48] hover:bg-rose-100'
                                : 'border-emerald-200/80 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
                            }`}
                          >
                            {togglingId === u.id ? (
                              <Loader2 className="h-3 w-3 animate-spin" />
                            ) : u.aktif ? (
                              <UserX className="h-3 w-3" />
                            ) : (
                              <UserCheck className="h-3 w-3" />
                            )}
                            <span>{u.aktif ? 'Nonaktifkan' : 'Aktifkan'}</span>
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </>
        )}
      </section>

      {/* Modal Reset PIN */}
      {resetPinUser && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 backdrop-blur-[2px] p-4"
          onClick={() => setResetPinUser(null)}
        >
          <div
            className="w-full max-w-sm rounded-2xl bg-white shadow-xl border border-slate-200/80 overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="border-b border-slate-200/80 px-5 py-4 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#0B1F3A] text-white">
                  <KeyRound className="h-4 w-4" />
                </div>
                <h3 className="text-sm font-bold text-[#0B1F3A]">
                  Reset PIN 4 Digit
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setResetPinUser(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleResetPinSubmit} className="p-5 space-y-4">
              <p className="text-xs text-slate-600">
                Masukkan PIN baru 4 digit untuk{' '}
                <strong className="text-[#0B1F3A]">{resetPinUser.nama}</strong>.
              </p>

              <input
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={4}
                required
                autoFocus
                value={newPin}
                onChange={(e) =>
                  setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4))
                }
                placeholder="••••"
                className="w-full h-12 rounded-xl border border-slate-200 px-4 text-center text-xl font-bold tracking-[0.6em] tabular-nums text-[#0B1F3A] focus:border-[#0B1F3A] focus:outline-none focus:ring-3 focus:ring-[#0B1F3A]/10"
              />

              <div className="flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setResetPinUser(null)}
                  className="h-9 rounded-xl border border-slate-200 px-4 text-xs font-semibold text-slate-600 hover:bg-slate-50 cursor-pointer"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={resettingPin || newPin.length !== 4}
                  className="h-9 inline-flex items-center gap-1.5 rounded-xl bg-[#0B1F3A] px-4 text-xs font-bold text-white hover:bg-[#15345E] disabled:opacity-60 cursor-pointer"
                >
                  {resettingPin ? (
                    <>
                      <Loader2 className="h-3.5 w-3.5 animate-spin" />
                      <span>Menyimpan...</span>
                    </>
                  ) : (
                    <span>Simpan PIN Baru</span>
                  )}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
