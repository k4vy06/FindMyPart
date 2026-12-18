import { useEffect, useState } from 'react';
import { Building2, MapPin, Send, X } from 'lucide-react';
import {
  createPurchaseRequest,
  fetchPartCategories,
  searchNearbyInventory,
} from '../services/api';

const STOCK_BADGE = {
  'In Stock': 'bg-emerald-100 text-emerald-800',
  'Low Stock': 'bg-amber-100 text-amber-800',
  'Out of Stock': 'bg-rose-100 text-rose-800',
  Unavailable: 'bg-slate-200 text-slate-700',
};

function formatDate(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso.slice(0, 10);
  return d.toLocaleString('en-IN', { dateStyle: 'medium', timeStyle: 'short' });
}

export function NearbySuppliersPage({ activePart, onClearPart, onRequestCreated }) {
  const [results, setResults] = useState([]);
  const [categories, setCategories] = useState([]);

  const [partCodeFilter, setPartCodeFilter] = useState(activePart?.part_code || '');
  const [cityFilter, setCityFilter] = useState('All');
  const [areaFilter, setAreaFilter] = useState('All');
  const [categoryFilter, setCategoryFilter] = useState('All');
  const [availabilityFilter, setAvailabilityFilter] = useState('available');
  const [sortBy, setSortBy] = useState('distance');
  // Default buyer coordinates: AutoLine Precision (MIDC Hingna, Nagpur)
  const [buyerLat, setBuyerLat] = useState('21.1165');
  const [buyerLng, setBuyerLng] = useState('78.9830');

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [enquiryItem, setEnquiryItem] = useState(null);
  const [enquiryQty, setEnquiryQty] = useState(1);
  const [enquiryNote, setEnquiryNote] = useState('');
  const [enquiryError, setEnquiryError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let cancelled = false;
    fetchPartCategories()
      .then((res) => {
        if (!cancelled) setCategories(res.categories || []);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    const timer = setTimeout(() => {
      searchNearbyInventory({
        partCode: partCodeFilter,
        city: cityFilter,
        industrialArea: areaFilter,
        category: categoryFilter,
        availability: availabilityFilter,
        sort: sortBy,
        lat: buyerLat,
        lng: buyerLng,
      })
        .then((res) => {
          if (cancelled) return;
          setResults(res.results || []);
          setError('');
        })
        .catch((err) => {
          if (!cancelled) setError(err.message || 'Unable to search nearby inventory.');
        })
        .finally(() => {
          if (!cancelled) setLoading(false);
        });
    }, 120);

    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [partCodeFilter, cityFilter, areaFilter, categoryFilter, availabilityFilter, sortBy, buyerLat, buyerLng]);

  const handleSubmitEnquiry = async (event) => {
    event.preventDefault();
    if (!enquiryItem) return;
    setEnquiryError('');

    const qty = Number(enquiryQty);
    if (!Number.isInteger(qty) || qty <= 0) {
      setEnquiryError('Requested quantity must be greater than zero.');
      return;
    }
    if (qty > enquiryItem.quantity) {
      setEnquiryError(
        `Requested quantity (${qty}) exceeds available stock (${enquiryItem.quantity}).`
      );
      return;
    }

    setSubmitting(true);
    try {
      const res = await createPurchaseRequest({
        inventory_code: enquiryItem.inventory_code,
        quantity: qty,
        note: enquiryNote.trim(),
      });
      setEnquiryItem(null);
      setEnquiryQty(1);
      setEnquiryNote('');
      if (onRequestCreated) onRequestCreated(res.request);
    } catch (err) {
      setEnquiryError(err.message || 'Failed to submit purchase enquiry.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-pink-100 text-[#F04487]">
            <MapPin className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#101C54]">
              Nearby Suppliers
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              SQLite inventory discovery matching confirmed Part IDs (Demo Mode — demonstration stock only).
            </p>
          </div>
        </div>

        <span className="rounded-full bg-[#FFF3D6] border border-amber-200 px-3.5 py-1 text-xs font-bold text-[#101C54]">
          Demo Mode &bull; Not Verified Live Stock
        </span>
      </header>

      {/* Active Part ID Pill */}
      {partCodeFilter && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-blue-200 bg-blue-50 px-4 py-3 text-xs">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-bold text-[#101C54]">Filtering strictly by confirmed Part ID:</span>
            <span className="rounded-lg bg-[#101C54] px-2.5 py-1 font-mono font-bold text-[#FFF3D6]">
              {partCodeFilter}
            </span>
          </div>
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setPartCodeFilter('');
              if (onClearPart) onClearPart();
            }}
            className="font-bold text-[#2450D8] hover:underline cursor-pointer"
          >
            Show All Parts
          </button>
        </div>
      )}

      {/* Search & Filters */}
      <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-2.5 text-xs font-semibold">
          <input
            type="text"
            value={partCodeFilter}
            onChange={(e) => {
              setLoading(true);
              setPartCodeFilter(e.target.value.toUpperCase());
            }}
            placeholder="Part ID (e.g. PL-BRG-00001)"
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 font-mono text-slate-800 outline-none focus:border-[#4169F5] focus:bg-white"
          />

          <select
            aria-label="City filter"
            value={cityFilter}
            onChange={(e) => {
              setLoading(true);
              setCityFilter(e.target.value);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none focus:border-[#4169F5]"
          >
            <option value="All">All Cities</option>
            <option value="Nagpur">Nagpur</option>
          </select>

          <select
            aria-label="Industrial area filter"
            value={areaFilter}
            onChange={(e) => {
              setLoading(true);
              setAreaFilter(e.target.value);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none focus:border-[#4169F5]"
          >
            <option value="All">All Industrial Areas</option>
            <option value="MIDC Hingna">MIDC Hingna</option>
            <option value="MIHAN">MIHAN</option>
            <option value="Butibori MIDC">Butibori MIDC</option>
          </select>

          <select
            aria-label="Category filter"
            value={categoryFilter}
            onChange={(e) => {
              setLoading(true);
              setCategoryFilter(e.target.value);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none focus:border-[#4169F5]"
          >
            <option value="All">All Categories</option>
            {categories.map((cat) => (
              <option key={cat.category_code} value={cat.category_code}>
                {cat.category_name}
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
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none focus:border-[#4169F5]"
          >
            <option value="available">Available Stock Only</option>
            <option value="all">All Statuses</option>
            <option value="In Stock">In Stock</option>
            <option value="Low Stock">Low Stock</option>
          </select>

          <select
            aria-label="Sort filter"
            value={sortBy}
            onChange={(e) => {
              setLoading(true);
              setSortBy(e.target.value);
            }}
            className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-slate-800 outline-none focus:border-[#4169F5]"
          >
            <option value="distance">Sort: Distance</option>
            <option value="price_asc">Sort: Price (Low → High)</option>
            <option value="price_desc">Sort: Price (High → Low)</option>
            <option value="updated">Sort: Recently Updated</option>
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500">
          <span className="font-bold">Buyer coordinates (for Haversine distance):</span>
          <input
            type="number"
            step="any"
            value={buyerLat}
            onChange={(e) => {
              setLoading(true);
              setBuyerLat(e.target.value);
            }}
            placeholder="Lat"
            className="w-24 rounded-lg border border-slate-200 px-2 py-1 text-slate-700"
          />
          <input
            type="number"
            step="any"
            value={buyerLng}
            onChange={(e) => {
              setLoading(true);
              setBuyerLng(e.target.value);
            }}
            placeholder="Lng"
            className="w-24 rounded-lg border border-slate-200 px-2 py-1 text-slate-700"
          />
          <button
            type="button"
            onClick={() => {
              setLoading(true);
              setBuyerLat('');
              setBuyerLng('');
            }}
            className="font-bold text-[#2450D8] hover:underline cursor-pointer"
          >
            Clear Coordinates
          </button>
        </div>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700"
        >
          {error}
        </div>
      )}

      {/* Results List */}
      <div className="space-y-3.5">
        {loading ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
            Searching SQLite inventory...
          </div>
        ) : results.length === 0 ? (
          <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center space-y-2">
            <p className="text-sm font-bold text-[#101C54]">
              No matching available inventory found
            </p>
            <p className="text-xs text-slate-500">
              Try clearing the Part ID filter or adjusting city/availability filters.
            </p>
          </div>
        ) : (
          results.map((item) => (
            <div
              key={item.inventory_code}
              className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs hover:border-[#4169F5]/50 transition-colors space-y-3"
            >
              <div className="flex flex-col md:flex-row md:items-start justify-between gap-4">
                <div className="flex items-start gap-3.5">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-[#2450D8]">
                    <Building2 className="h-6 w-6" />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <h2 className="text-base font-extrabold text-[#101C54]">
                        {item.business_name}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                          STOCK_BADGE[item.stock_status] ?? 'bg-slate-100 text-slate-700'
                        }`}
                      >
                        {item.stock_status}
                      </span>
                    </div>
                    <p className="text-xs font-semibold text-slate-600">
                      {item.part_name} &bull;{' '}
                      <span className="font-mono text-[#2450D8]">{item.part_code}</span> &bull;{' '}
                      <span className="font-mono text-slate-700">{item.inventory_code}</span>
                    </p>
                    <p className="text-xs text-slate-500">
                      {item.city}, {item.industrial_area} &bull;{' '}
                      <strong className="text-[#F04487]">{item.distance_display}</strong> &bull;
                      Updated: {formatDate(item.last_updated)}
                    </p>
                  </div>
                </div>

                <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                  <div className="text-right">
                    <p className="text-lg font-black text-[#101C54]">
                      ₹{Number(item.price).toLocaleString('en-IN')}
                      <span className="text-xs font-semibold text-slate-500"> / unit</span>
                    </p>
                    <p className="text-xs font-bold text-emerald-700">
                      Available Qty: {item.quantity}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={item.quantity <= 0 || item.stock_status === 'Unavailable'}
                    onClick={() => {
                      setEnquiryError('');
                      setEnquiryQty(1);
                      setEnquiryItem(item);
                    }}
                    className="rounded-full bg-[#4169F5] px-5 py-2 text-xs font-bold text-white hover:bg-[#2450D8] disabled:opacity-40 cursor-pointer"
                  >
                    Send Purchase Request
                  </button>
                </div>
              </div>
            </div>
          ))
        )}
      </div>

      {/* Purchase Request Modal */}
      {enquiryItem && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/55 p-4"
        >
          <form
            onSubmit={handleSubmitEnquiry}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h3 className="text-lg font-black text-[#101C54]">Send Purchase Request</h3>
                <p className="text-xs text-slate-500 font-medium">
                  {enquiryItem.business_name} &bull; {enquiryItem.inventory_code}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setEnquiryItem(null)}
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="rounded-xl bg-slate-50 p-3 text-xs space-y-1">
              <p className="font-bold text-[#101C54]">
                {enquiryItem.part_name} ({enquiryItem.part_code})
              </p>
              <p className="text-slate-600">
                Available: <strong>{enquiryItem.quantity}</strong> &bull; Price: ₹
                {Number(enquiryItem.price).toLocaleString('en-IN')}/unit
              </p>
              <p className="text-[11px] text-slate-500">
                Sending a request does not deduct stock until the seller accepts it.
              </p>
            </div>

            {enquiryError && (
              <p className="rounded-lg bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700">
                {enquiryError}
              </p>
            )}

            <label className="block text-xs font-bold text-slate-700 space-y-1">
              <span>Required Quantity *</span>
              <input
                type="number"
                min="1"
                max={enquiryItem.quantity}
                value={enquiryQty}
                onChange={(e) => setEnquiryQty(e.target.value)}
                required
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
              />
            </label>

            <label className="block text-xs font-bold text-slate-700 space-y-1">
              <span>Enquiry Note</span>
              <textarea
                rows={3}
                value={enquiryNote}
                onChange={(e) => setEnquiryNote(e.target.value)}
                placeholder="Urgent maintenance line requirement..."
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setEnquiryItem(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={submitting}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#F04487] px-4 py-2 text-xs font-bold text-white hover:bg-[#d93676] disabled:opacity-60 cursor-pointer"
              >
                <Send className="h-3.5 w-3.5" />
                {submitting ? 'Sending...' : 'Submit Request (Demo)'}
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
