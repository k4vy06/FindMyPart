import { useEffect, useState } from 'react';
import { Ban, Boxes, Edit3, Plus, Search, Trash2, X } from 'lucide-react';
import {
  createInventoryItem,
  deleteInventoryItem,
  fetchInventory,
  fetchPartCategories,
  fetchParts,
  updateInventoryItem,
} from '../services/api';

const STOCK_BADGE = {
  'In Stock': 'bg-emerald-100 text-emerald-800',
  'Low Stock': 'bg-amber-100 text-amber-800',
  'Out of Stock': 'bg-rose-100 text-rose-800',
  Unavailable: 'bg-slate-200 text-slate-700',
};

const EMPTY_FORM = {
  part_code: '',
  quantity: '10',
  price: '500',
  city: 'Nagpur',
  industrial_area: 'MIDC Hingna',
  latitude: '',
  longitude: '',
  stock_status: 'In Stock',
};

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function InventoryPage({ onInventoryChanged }) {
  const [inventory, setInventory] = useState([]);
  const [parts, setParts] = useState([]);
  const [categories, setCategories] = useState([]);

  const [searchQuery, setSearchQuery] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [availabilityFilter, setAvailabilityFilter] = useState('All');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [reloadTick, setReloadTick] = useState(0);

  const [showAddModal, setShowAddModal] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [deletingItem, setDeletingItem] = useState(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    Promise.all([fetchPartCategories(), fetchParts()])
      .then(([catRes, partRes]) => {
        if (cancelled) return;
        setCategories(catRes.categories || []);
        setParts(partRes.parts || []);
      })
      .catch(() => {
        // Leave empty if backend temporarily unavailable
      });
    return () => {
      cancelled = true;
    };
  }, [reloadTick]);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      fetchInventory({
        q: searchQuery,
        category: categoryFilter,
        availability: availabilityFilter,
      })
        .then((res) => {
          if (cancelled) return;
          setInventory(res.inventory || []);
          setError('');
        })
        .catch((err) => {
          if (!cancelled) setError(err.message || 'Unable to load inventory from SQLite.');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [searchQuery, categoryFilter, availabilityFilter, reloadTick]);

  const reload = () => {
    setLoading(true);
    setReloadTick((t) => t + 1);
    if (onInventoryChanged) onInventoryChanged();
  };

  const openAddModal = () => {
    setFormError('');
    setForm({
      ...EMPTY_FORM,
      part_code: parts[0]?.part_code || '',
    });
    setShowAddModal(true);
  };

  const openEditModal = (item) => {
    setFormError('');
    setEditingItem(item);
    setForm({
      part_code: item.part_code || '',
      quantity: String(item.quantity),
      price: String(item.price),
      city: item.city || '',
      industrial_area: item.industrial_area || '',
      latitude: item.latitude ?? '',
      longitude: item.longitude ?? '',
      stock_status: item.stock_status || 'In Stock',
    });
  };

  const handleAddSubmit = async (event) => {
    event.preventDefault();
    setFormError('');
    const qty = Number(form.quantity);
    const price = Number(form.price);
    if (!form.part_code) {
      setFormError('Please select a canonical Part ID.');
      return;
    }
    if (!Number.isInteger(qty) || qty < 0) {
      setFormError('Quantity must be a non-negative integer.');
      return;
    }
    if (!Number.isFinite(price) || price < 0) {
      setFormError('Price cannot be negative.');
      return;
    }
    if (!form.city.trim() || !form.industrial_area.trim()) {
      setFormError('City and Industrial Area are required.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await createInventoryItem({
        part_code: form.part_code,
        quantity: qty,
        price,
        city: form.city.trim(),
        industrial_area: form.industrial_area.trim(),
        latitude: form.latitude === '' ? null : Number(form.latitude),
        longitude: form.longitude === '' ? null : Number(form.longitude),
      });
      setShowAddModal(false);
      setNotice(`Created inventory listing ${res.inventory.inventory_code}.`);
      reload();
    } catch (err) {
      setFormError(err.message || 'Failed to add inventory listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditSubmit = async (event) => {
    event.preventDefault();
    if (!editingItem) return;
    setFormError('');
    const qty = Number(form.quantity);
    const price = Number(form.price);
    if (!Number.isInteger(qty) || qty < 0 || !Number.isFinite(price) || price < 0) {
      setFormError('Quantity and price must be non-negative.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await updateInventoryItem(editingItem.inventory_code, {
        quantity: qty,
        price,
        city: form.city.trim(),
        industrial_area: form.industrial_area.trim(),
        latitude: form.latitude === '' ? null : Number(form.latitude),
        longitude: form.longitude === '' ? null : Number(form.longitude),
        stock_status: form.stock_status,
      });
      setEditingItem(null);
      setNotice(`Updated ${res.inventory.inventory_code}.`);
      reload();
    } catch (err) {
      setFormError(err.message || 'Failed to update inventory listing.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkUnavailable = async (item) => {
    try {
      await updateInventoryItem(item.inventory_code, { stock_status: 'Unavailable' });
      setNotice(`Marked ${item.inventory_code} as Unavailable.`);
      reload();
    } catch (err) {
      setError(err.message || 'Failed to update stock status.');
    }
  };

  const handleConfirmDelete = async () => {
    if (!deletingItem) return;
    setSubmitting(true);
    try {
      const res = await deleteInventoryItem(deletingItem.inventory_code);
      setDeletingItem(null);
      setNotice(res.message || 'Inventory listing removed.');
      reload();
    } catch (err) {
      setError(err.message || 'Could not remove inventory listing.');
      setDeletingItem(null);
    } finally {
      setSubmitting(false);
    }
  };

  const totalUnits = inventory.reduce((sum, item) => sum + item.quantity, 0);
  const lowStockCount = inventory.filter(
    (item) => item.stock_status === 'Low Stock' || item.stock_status === 'Out of Stock' || item.stock_status === 'Unavailable'
  ).length;
  const totalValue = inventory.reduce((sum, item) => sum + item.quantity * item.price, 0);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-[#2450D8]">
            <Boxes className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#101C54]">My Inventory</h1>
            <p className="text-xs text-slate-500 font-medium">
              SQLite-persisted seller listings (Demo Mode — demonstration stock, not verified live inventory).
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={openAddModal}
          className="inline-flex items-center gap-1.5 rounded-xl bg-[#4169F5] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#2450D8] transition-colors cursor-pointer"
        >
          <Plus className="h-4 w-4" />
          Add Inventory
        </button>
      </header>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs font-bold text-emerald-800"
        >
          <span>{notice}</span>
          <button
            type="button"
            onClick={() => setNotice('')}
            className="text-emerald-700 cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-bold text-slate-500">Inventory Listings (Demo)</p>
          <p className="mt-2 text-2xl font-black text-[#101C54]">{inventory.length}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-bold text-slate-500">Total Stock Units</p>
          <p className="mt-2 text-2xl font-black text-[#2450D8]">{totalUnits}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-bold text-slate-500">Low / Unavailable Alerts</p>
          <p className="mt-2 text-2xl font-black text-[#F04487]">{lowStockCount}</p>
        </div>
        <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
          <p className="text-xs font-bold text-slate-500">Estimated Stock Value</p>
          <p className="mt-2 text-2xl font-black text-emerald-700">
            ₹{totalValue.toLocaleString('en-IN')}
          </p>
        </div>
      </div>

      {/* Search & Filters */}
      <div className="flex flex-col sm:flex-row gap-3 rounded-2xl border border-slate-200 bg-white p-4 shadow-xs">
        <div className="relative flex-1">
          <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => {
              setLoading(true);
              setSearchQuery(e.target.value);
            }}
            placeholder="Search by Inventory ID, Part ID, part name, manufacturer, or model..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 pl-10 pr-4 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5] focus:bg-white"
          />
        </div>

        <select
          aria-label="Category filter"
          value={categoryFilter}
          onChange={(e) => {
            setLoading(true);
            setCategoryFilter(e.target.value);
          }}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#4169F5]"
        >
          <option value="All">All Categories</option>
          {categories.map((cat) => (
            <option key={cat.category_code} value={cat.category_code}>
              {cat.category_name} ({cat.category_code})
            </option>
          ))}
        </select>

        <select
          aria-label="Availability filter"
          value={availabilityFilter}
          onChange={(e) => {
            setLoading(true);
            setAvailabilityFilter(e.target.value);
          }}
          className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 outline-none focus:border-[#4169F5]"
        >
          <option value="All">All Stock Statuses</option>
          <option value="In Stock">In Stock</option>
          <option value="Low Stock">Low Stock</option>
          <option value="Out of Stock">Out of Stock</option>
          <option value="Unavailable">Unavailable</option>
        </select>
      </div>

      {/* Table */}
      <div className="overflow-x-auto rounded-2xl border border-slate-200 bg-white shadow-xs">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-slate-200 bg-slate-50 text-[10px] font-extrabold uppercase tracking-wider text-slate-600">
            <tr>
              <th className="px-3 py-3">Inventory ID</th>
              <th className="px-3 py-3">Part ID</th>
              <th className="px-3 py-3">Part Name</th>
              <th className="px-3 py-3">Manufacturer</th>
              <th className="px-3 py-3">Model Number</th>
              <th className="px-3 py-3">Quantity</th>
              <th className="px-3 py-3">Price</th>
              <th className="px-3 py-3">City</th>
              <th className="px-3 py-3">Industrial Area</th>
              <th className="px-3 py-3">Stock Status</th>
              <th className="px-3 py-3">Last Updated</th>
              <th className="px-3 py-3">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={12} className="px-4 py-10 text-center text-sm text-slate-500">
                  Loading inventory from SQLite...
                </td>
              </tr>
            ) : inventory.length === 0 ? (
              <tr>
                <td colSpan={12} className="px-4 py-10 text-center text-sm text-slate-500">
                  No inventory listings match your filters.
                </td>
              </tr>
            ) : (
              inventory.map((row) => (
                <tr key={row.inventory_code} className="hover:bg-slate-50/70 transition-colors">
                  <td className="px-3 py-3 font-mono font-extrabold text-[#101C54] whitespace-nowrap">
                    {row.inventory_code}
                  </td>
                  <td className="px-3 py-3 font-mono font-bold text-[#2450D8] whitespace-nowrap">
                    {row.part_code}
                  </td>
                  <td className="px-3 py-3 font-bold text-[#101C54]">{row.part_name}</td>
                  <td className="px-3 py-3 text-slate-600">{row.manufacturer || '—'}</td>
                  <td className="px-3 py-3 font-mono text-slate-600">{row.model_number || '—'}</td>
                  <td className="px-3 py-3 font-bold text-[#101C54]">{row.quantity}</td>
                  <td className="px-3 py-3 font-bold text-[#101C54] whitespace-nowrap">
                    ₹{Number(row.price).toLocaleString('en-IN')}
                  </td>
                  <td className="px-3 py-3 text-slate-700">{row.city}</td>
                  <td className="px-3 py-3 text-slate-700">{row.industrial_area}</td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <span
                      className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-bold ${
                        STOCK_BADGE[row.stock_status] ?? 'bg-slate-100 text-slate-700'
                      }`}
                    >
                      {row.stock_status}
                    </span>
                  </td>
                  <td className="px-3 py-3 text-slate-500 whitespace-nowrap">
                    {formatDate(row.last_updated)}
                  </td>
                  <td className="px-3 py-3 whitespace-nowrap">
                    <div className="flex items-center gap-1">
                      <button
                        type="button"
                        onClick={() => openEditModal(row)}
                        title="Edit listing"
                        className="rounded-lg p-1.5 text-[#2450D8] hover:bg-blue-50 cursor-pointer"
                      >
                        <Edit3 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleMarkUnavailable(row)}
                        title="Mark unavailable"
                        className="rounded-lg p-1.5 text-amber-600 hover:bg-amber-50 cursor-pointer"
                      >
                        <Ban className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => setDeletingItem(row)}
                        title="Delete listing"
                        className="rounded-lg p-1.5 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>

      {/* Add / Edit Modal */}
      {(showAddModal || editingItem) && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4 overflow-y-auto"
        >
          <form
            onSubmit={editingItem ? handleEditSubmit : handleAddSubmit}
            className="w-full max-w-lg rounded-2xl bg-white p-6 shadow-2xl space-y-4 my-8"
          >
            <div className="flex items-center justify-between">
              <div>
                <h2 className="text-lg font-black text-[#101C54]">
                  {editingItem
                    ? `Edit ${editingItem.inventory_code}`
                    : 'Add Inventory Listing (Demo Mode)'}
                </h2>
                <p className="text-xs text-slate-500">
                  Changes persist directly in SQLite.
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setEditingItem(null);
                }}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {formError && (
              <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                {formError}
              </p>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {!editingItem && (
                <label className="block text-xs font-bold text-slate-700 space-y-1 sm:col-span-2">
                  <span>Canonical Part ID *</span>
                  <select
                    value={form.part_code}
                    onChange={(e) => setForm({ ...form, part_code: e.target.value })}
                    required
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
                  >
                    {parts.map((p) => (
                      <option key={p.part_code} value={p.part_code}>
                        {p.part_code} — {p.part_name}
                      </option>
                    ))}
                  </select>
                </label>
              )}

              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>Available Quantity *</span>
                <input
                  type="number"
                  min="0"
                  step="1"
                  value={form.quantity}
                  onChange={(e) => setForm({ ...form, quantity: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>Selling Price (₹) *</span>
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm({ ...form, price: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>City *</span>
                <input
                  type="text"
                  value={form.city}
                  onChange={(e) => setForm({ ...form, city: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>Industrial Area *</span>
                <input
                  type="text"
                  value={form.industrial_area}
                  onChange={(e) => setForm({ ...form, industrial_area: e.target.value })}
                  required
                  placeholder="MIDC Hingna / MIHAN"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>Latitude (Optional)</span>
                <input
                  type="number"
                  step="any"
                  value={form.latitude}
                  onChange={(e) => setForm({ ...form, latitude: e.target.value })}
                  placeholder="e.g., 21.1165"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>Longitude (Optional)</span>
                <input
                  type="number"
                  step="any"
                  value={form.longitude}
                  onChange={(e) => setForm({ ...form, longitude: e.target.value })}
                  placeholder="e.g., 78.9830"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
                />
              </label>

              {editingItem && (
                <label className="block text-xs font-bold text-slate-700 space-y-1 sm:col-span-2">
                  <span>Stock Status</span>
                  <select
                    value={form.stock_status}
                    onChange={(e) => setForm({ ...form, stock_status: e.target.value })}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
                  >
                    <option value="In Stock">Auto (based on quantity)</option>
                    <option value="Unavailable">Unavailable</option>
                  </select>
                </label>
              )}
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setShowAddModal(false);
                  setEditingItem(null);
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="rounded-xl bg-[#4169F5] px-5 py-2 text-xs font-bold text-white hover:bg-[#2450D8] disabled:opacity-60 cursor-pointer"
              >
                {submitting ? 'Saving...' : editingItem ? 'Save Changes' : 'Save Inventory'}
              </button>
            </div>
          </form>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deletingItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
        >
          <div className="w-full max-w-sm rounded-2xl bg-white p-6 shadow-2xl space-y-4">
            <h2 className="text-lg font-black text-[#101C54]">Delete Inventory Listing?</h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              Remove <strong>{deletingItem.inventory_code}</strong> ({deletingItem.part_name}) from
              the SQLite database? Listings with active requests cannot be deleted.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setDeletingItem(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmDelete}
                className="rounded-xl bg-rose-600 px-4 py-2 text-xs font-bold text-white hover:bg-rose-700 disabled:opacity-60 cursor-pointer"
              >
                Confirm Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
