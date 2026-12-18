import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Database,
  Eye,
  Plus,
  Search,
  X,
} from 'lucide-react';
import {
  createCataloguePart,
  fetchPartCategories,
  fetchPartDetails,
  fetchParts,
} from '../services/api';

const STATUS_BADGE = {
  verified: 'bg-emerald-100 text-emerald-800',
  pending_review: 'bg-amber-100 text-amber-800',
  rejected: 'bg-rose-100 text-rose-800',
};

const INITIAL_FORM = {
  part_name: '',
  category_code: 'BRG',
  manufacturer: '',
  model_number: '',
  manufacturer_part_number: '',
  description: '',
  technical_specifications: '',
  reference_image_url: '',
};

export function PartCataloguePage() {
  const [categories, setCategories] = useState([]);
  const [parts, setParts] = useState([]);
  const [totalParts, setTotalParts] = useState(0);
  const [totalCategories, setTotalCategories] = useState(0);

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedCategory, setSelectedCategory] = useState('All');
  const [loading, setLoading] = useState(true);
  const [listError, setListError] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [selectedPart, setSelectedPart] = useState(null);
  const [detailsLoading, setDetailsLoading] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState('');
  const [createdBanner, setCreatedBanner] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchPartCategories()
      .then((res) => {
        if (cancelled) return;
        setCategories(res.categories || []);
        setTotalCategories(res.total || (res.categories || []).length);
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      });
    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      fetchParts({ q: searchQuery, category: selectedCategory })
        .then((res) => {
          if (cancelled) return;
          setParts(res.parts || []);
          setTotalParts(res.total ?? (res.parts || []).length);
          if (typeof res.categories_count === 'number') {
            setTotalCategories(res.categories_count);
          }
          setListError('');
        })
        .catch((err) => {
          if (cancelled) return;
          setListError(err.message || 'Unable to load spare-part catalogue from backend.');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, selectedCategory, reloadTick]);

  const handleViewDetails = async (partCode) => {
    setDetailsLoading(true);
    try {
      const res = await fetchPartDetails(partCode);
      setSelectedPart(res.part);
    } catch (err) {
      setListError(err.message || 'Failed to load part details.');
    } finally {
      setDetailsLoading(false);
    }
  };

  const handleSubmitPart = async (event) => {
    event.preventDefault();
    setFormError('');

    if (!form.part_name.trim() || !form.category_code) {
      setFormError('Part name and category are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createCataloguePart(form);
      setCreatedBanner({
        message: res.reused
          ? 'Existing Verified Part Matched'
          : 'Spare Part Registered Successfully',
        partCode: res.part_code,
        partName: res.part?.part_name || form.part_name,
        reused: Boolean(res.reused),
      });
      setForm(INITIAL_FORM);
      setShowAddModal(false);
      setLoading(true);
      setReloadTick((t) => t + 1);
    } catch (err) {
      setFormError(err.message || 'Failed to register spare part.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-[#2450D8]">
            <Database className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#101C54]">
              Spare Part Catalogue &amp; Unique IDs
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Live SQLite catalogue powered by Flask APIs with sequential{' '}
              <span className="font-mono font-bold">PL-CODE-00001</span> identifiers.
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => {
            setFormError('');
            setShowAddModal(true);
          }}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#4169F5] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#2450D8] transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add New Part
        </button>
      </header>

      {/* Success Banner with Prominent Part ID */}
      {createdBanner && (
        <div
          role="status"
          className="rounded-2xl border border-emerald-200 bg-gradient-to-r from-emerald-50 to-blue-50 p-5 shadow-xs flex flex-wrap items-center justify-between gap-4"
        >
          <div className="flex items-center gap-3">
            <CheckCircle2 className="h-7 w-7 text-emerald-600 shrink-0" />
            <div>
              <p className="text-sm font-black text-[#101C54]">{createdBanner.message}</p>
              <p className="text-xs text-slate-600">
                Catalogue entry: <strong>{createdBanner.partName}</strong>
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <span className="rounded-xl bg-[#101C54] px-4 py-2 font-mono text-base font-black tracking-wider text-[#FFF3D6] shadow-sm">
              {createdBanner.partCode}
            </span>
            <button
              type="button"
              onClick={() => setCreatedBanner(null)}
              className="rounded-lg p-1 text-slate-400 hover:bg-white cursor-pointer"
              aria-label="Dismiss notification"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Summary Cards */}
      <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <div className="rounded-2xl border border-blue-100 bg-white p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Total Registered Parts
          </p>
          <p className="mt-2 text-3xl font-black text-[#101C54]">{totalParts}</p>
        </div>

        <div className="rounded-2xl border border-pink-100 bg-white p-5 shadow-xs">
          <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
            Total Categories
          </p>
          <p className="mt-2 text-3xl font-black text-[#F04487]">{totalCategories}</p>
        </div>

        <div className="rounded-2xl border border-amber-200 bg-[#FFF3D6]/70 p-5 shadow-xs sm:col-span-2 lg:col-span-1">
          <p className="text-xs font-bold uppercase tracking-wider text-[#101C54]">
            ID Format Standard
          </p>
          <p className="mt-2 font-mono text-lg font-black text-[#2450D8]">
            PL-&#123;CODE&#125;-00001
          </p>
        </div>
      </section>

      {/* Search & Category Filter */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => {
                setLoading(true);
                setSearchQuery(e.target.value);
              }}
              placeholder="Search by part name, Part ID (PL-BRG-00001), manufacturer, or model..."
              className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2.5 text-sm text-[#101C54] outline-none focus:border-[#4169F5] focus:bg-white"
            />
          </div>

          <select
            aria-label="Category filter"
            value={selectedCategory}
            onChange={(e) => {
              setLoading(true);
              setSelectedCategory(e.target.value);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-xs font-bold text-[#101C54] outline-none focus:border-[#4169F5]"
          >
            <option value="All">All Categories ({totalCategories})</option>
            {categories.map((cat) => (
              <option key={cat.category_code} value={cat.category_code}>
                {cat.category_name} ({cat.category_code})
              </option>
            ))}
          </select>
        </div>
      </div>

      {listError && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700"
        >
          {listError}
        </div>
      )}

      {/* Catalogue Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-xs sm:text-sm">
          <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-extrabold uppercase tracking-wider text-slate-600">
            <tr>
              <th className="px-4 py-3.5">Unique Part ID</th>
              <th className="px-4 py-3.5">Part Name</th>
              <th className="px-4 py-3.5">Category</th>
              <th className="px-4 py-3.5">Manufacturer</th>
              <th className="px-4 py-3.5">Model Number</th>
              <th className="px-4 py-3.5">Identification Status</th>
              <th className="px-4 py-3.5">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                  Loading spare-part catalogue from SQLite...
                </td>
              </tr>
            ) : parts.length === 0 ? (
              <tr>
                <td colSpan={7} className="px-4 py-10 text-center text-sm text-slate-500">
                  No spare parts match your search or category filter.
                </td>
              </tr>
            ) : (
              parts.map((part) => (
                <tr key={part.part_code} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-4 py-3.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs font-extrabold text-[#2450D8]">
                        {part.part_code}
                      </span>
                      {part.is_demo && (
                        <span className="rounded-full bg-[#FFF3D6] border border-amber-200 px-2 py-0.5 text-[10px] font-extrabold text-[#101C54]">
                          Demo
                        </span>
                      )}
                    </div>
                  </td>
                  <td className="px-4 py-3.5 font-bold text-[#101C54]">{part.part_name}</td>
                  <td className="px-4 py-3.5 text-slate-600">
                    {part.category_name} ({part.category_code})
                  </td>
                  <td className="px-4 py-3.5 text-slate-700">
                    {part.manufacturer || <span className="text-slate-400">Not specified</span>}
                  </td>
                  <td className="px-4 py-3.5 font-mono text-xs text-slate-700">
                    {part.model_number || <span className="text-slate-400">—</span>}
                  </td>
                  <td className="px-4 py-3.5">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        STATUS_BADGE[part.identification_status] ?? 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {part.identification_status}
                    </span>
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      type="button"
                      onClick={() => handleViewDetails(part.part_code)}
                      disabled={detailsLoading}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3 py-1.5 text-xs font-bold text-[#101C54] hover:bg-slate-100 cursor-pointer"
                    >
                      <Eye className="h-3.5 w-3.5" />
                      View Details
                    </button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Part Details Modal */}
      {selectedPart && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
        >
          <div className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-sm font-black text-[#2450D8]">
                    {selectedPart.part_code}
                  </span>
                  {selectedPart.is_demo && (
                    <span className="rounded-full bg-[#FFF3D6] px-2.5 py-0.5 text-[10px] font-extrabold text-[#101C54]">
                      Demonstration Entry
                    </span>
                  )}
                </div>
                <h2 className="mt-1 text-xl font-black text-[#101C54]">
                  {selectedPart.part_name}
                </h2>
              </div>
              <button
                type="button"
                onClick={() => setSelectedPart(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <dl className="divide-y divide-slate-100 text-xs sm:text-sm">
              <div className="flex justify-between py-2 gap-4">
                <dt className="text-slate-500 font-semibold">Category</dt>
                <dd className="font-bold text-right">
                  {selectedPart.category_name} ({selectedPart.category_code})
                </dd>
              </div>
              <div className="flex justify-between py-2 gap-4">
                <dt className="text-slate-500 font-semibold">Manufacturer</dt>
                <dd className="font-bold text-right">
                  {selectedPart.manufacturer || 'Not specified'}
                </dd>
              </div>
              <div className="flex justify-between py-2 gap-4">
                <dt className="text-slate-500 font-semibold">Model Number</dt>
                <dd className="font-mono font-bold text-right">
                  {selectedPart.model_number || '—'}
                </dd>
              </div>
              <div className="flex justify-between py-2 gap-4">
                <dt className="text-slate-500 font-semibold">Manufacturer Part No.</dt>
                <dd className="font-mono font-bold text-right">
                  {selectedPart.manufacturer_part_number || '—'}
                </dd>
              </div>
              <div className="flex justify-between py-2 gap-4">
                <dt className="text-slate-500 font-semibold">Identification Status</dt>
                <dd className="font-bold text-right">{selectedPart.identification_status}</dd>
              </div>
            </dl>

            <div className="rounded-xl bg-slate-50 p-3.5 text-xs space-y-2">
              <div>
                <p className="font-bold text-[#101C54]">Description</p>
                <p className="mt-0.5 text-slate-600">
                  {selectedPart.description || 'No description provided.'}
                </p>
              </div>
              <div>
                <p className="font-bold text-[#101C54]">Technical Specifications</p>
                <p className="mt-0.5 text-slate-600">
                  {selectedPart.technical_specifications || 'No specifications provided.'}
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setSelectedPart(null)}
                className="rounded-xl bg-[#101C54] px-5 py-2 text-xs font-bold text-white hover:bg-[#2450D8] cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Add New Part Modal */}
      {showAddModal && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 overflow-y-auto"
        >
          <form
            onSubmit={handleSubmitPart}
            className="w-full max-w-xl rounded-2xl bg-white p-6 shadow-2xl space-y-4 my-8"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-black text-[#101C54]">Register New Spare Part</h2>
                <p className="text-xs text-slate-500">
                  Generates a unique sequential FindMyPart ID in SQLite (Clerk authentication required).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-bold text-rose-700"
              >
                {formError}
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs font-bold text-slate-700 space-y-1 sm:col-span-2">
                <span>Part Name *</span>
                <input
                  type="text"
                  value={form.part_name}
                  onChange={(e) => setForm({ ...form, part_name: e.target.value })}
                  placeholder="e.g., Deep Groove Ball Bearing 6206-2RS"
                  required
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>Category *</span>
                <select
                  value={form.category_code}
                  onChange={(e) => setForm({ ...form, category_code: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
                >
                  {categories.map((cat) => (
                    <option key={cat.category_code} value={cat.category_code}>
                      {cat.category_name} ({cat.category_code})
                    </option>
                  ))}
                </select>
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>Manufacturer</span>
                <input
                  type="text"
                  value={form.manufacturer}
                  onChange={(e) => setForm({ ...form, manufacturer: e.target.value })}
                  placeholder="e.g., SKF"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>Model Number</span>
                <input
                  type="text"
                  value={form.model_number}
                  onChange={(e) => setForm({ ...form, model_number: e.target.value })}
                  placeholder="e.g., 6206-2RS1"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>Manufacturer Part Number (MPN)</span>
                <input
                  type="text"
                  value={form.manufacturer_part_number}
                  onChange={(e) =>
                    setForm({ ...form, manufacturer_part_number: e.target.value })
                  }
                  placeholder="e.g., SKF-6206-2RS1"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1 sm:col-span-2">
                <span>Description</span>
                <textarea
                  rows={2}
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  placeholder="Brief component overview..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1 sm:col-span-2">
                <span>Technical Specifications</span>
                <textarea
                  rows={2}
                  value={form.technical_specifications}
                  onChange={(e) =>
                    setForm({ ...form, technical_specifications: e.target.value })
                  }
                  placeholder="e.g., Bore ID, OD, width, voltage, pressure rating..."
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1 sm:col-span-2">
                <span>Reference Image URL</span>
                <input
                  type="url"
                  value={form.reference_image_url}
                  onChange={(e) =>
                    setForm({ ...form, reference_image_url: e.target.value })
                  }
                  placeholder="https://example.com/part-reference.jpg"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
                />
              </label>
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#F04487] px-5 py-2 text-xs font-extrabold text-white hover:bg-[#d93676] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Registering Part...' : 'Register Spare Part'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
