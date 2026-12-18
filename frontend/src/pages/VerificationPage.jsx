import { useState } from 'react';
import { FileText, ShieldCheck, Upload, X } from 'lucide-react';
import { INITIAL_VERIFICATIONS } from '../data/mockData';

const STATUS_BADGE = {
  'Not Submitted': 'bg-slate-100 text-slate-700',
  Pending: 'bg-amber-100 text-amber-800',
  Verified: 'bg-emerald-100 text-emerald-800',
  Rejected: 'bg-rose-100 text-rose-800',
};

export function VerificationPage() {
  const [items, setItems] = useState(INITIAL_VERIFICATIONS);
  const [activeCategory, setActiveCategory] = useState(null);
  const [docNameInput, setDocNameInput] = useState('');
  const [formError, setFormError] = useState('');

  const verifiedCount = items.filter((item) => item.status === 'Verified').length;
  const progressPct = Math.round((verifiedCount / items.length) * 100);

  const handleSubmitDoc = (event) => {
    event.preventDefault();
    if (!docNameInput.trim()) {
      setFormError('Please enter or select a document filename.');
      return;
    }

    setItems((prev) =>
      prev.map((item) =>
        item.id === activeCategory.id
          ? {
              ...item,
              documentName: docNameInput.trim(),
              status: 'Pending',
              updatedAt: new Date().toISOString().slice(0, 10),
            }
          : item
      )
    );
    setActiveCategory(null);
    setDocNameInput('');
    setFormError('');
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
            <ShieldCheck className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#101C54]">
              Business Verification
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Document submission status preview (Demonstration Data — no government API verification).
            </p>
          </div>
        </div>
      </header>

      {/* Verification Progress Card */}
      <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-base font-extrabold text-[#101C54]">Verification Progress</h2>
            <p className="text-xs text-slate-500">
              {verifiedCount} of {items.length} categories marked Verified in demonstration data.
            </p>
          </div>
          <span className="text-lg font-black text-[#2450D8]">{progressPct}%</span>
        </div>

        <div className="h-3 w-full overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#4169F5] to-[#F04487] transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
      </section>

      {/* Document Submission Cards */}
      <section className="grid grid-cols-1 gap-4 md:grid-cols-2">
        {items.map((item) => (
          <div
            key={item.id}
            className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs flex flex-col justify-between gap-4"
          >
            <div className="space-y-3">
              <div className="flex items-start justify-between gap-2">
                <h3 className="text-base font-extrabold text-[#101C54]">{item.category}</h3>
                <span
                  className={`shrink-0 rounded-full px-3 py-1 text-[11px] font-extrabold ${
                    STATUS_BADGE[item.status] ?? 'bg-slate-100 text-slate-700'
                  }`}
                >
                  {item.status}
                </span>
              </div>

              <p className="text-xs text-slate-600 leading-relaxed">{item.description}</p>

              <div className="flex items-center gap-2 rounded-xl bg-slate-50 px-3 py-2 text-xs text-slate-700">
                <FileText className="h-4 w-4 shrink-0 text-[#4169F5]" />
                <span className="truncate font-medium">{item.documentName}</span>
              </div>
            </div>

            <div className="flex items-center justify-between border-t border-slate-100 pt-3 text-xs">
              <span className="text-slate-400 font-medium">Updated: {item.updatedAt}</span>
              <button
                type="button"
                onClick={() => {
                  setActiveCategory(item);
                  setDocNameInput('');
                  setFormError('');
                }}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#101C54] px-3.5 py-2 font-bold text-white hover:bg-[#2450D8] transition-colors cursor-pointer"
              >
                <Upload className="h-3.5 w-3.5" />
                {item.status === 'Not Submitted' ? 'Submit Document' : 'Update Document'}
              </button>
            </div>
          </div>
        ))}
      </section>

      {activeCategory && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/50 p-4"
        >
          <form
            onSubmit={handleSubmitDoc}
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl space-y-4"
          >
            <div className="flex items-start justify-between">
              <div>
                <h2 className="text-lg font-black text-[#101C54]">{activeCategory.category}</h2>
                <p className="text-xs text-slate-500">
                  Submit a sample document reference (Demonstration mode only).
                </p>
              </div>
              <button
                type="button"
                onClick={() => setActiveCategory(null)}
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

            <label className="block text-xs font-bold text-slate-700 space-y-1">
              <span>Choose File or Enter Document Name</span>
              <input
                type="file"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) setDocNameInput(file.name);
                }}
                className="block w-full text-xs text-slate-600 file:mr-3 file:rounded-lg file:border-0 file:bg-blue-50 file:px-3 file:py-2 file:font-bold file:text-[#2450D8]"
              />
              <input
                type="text"
                value={docNameInput}
                onChange={(e) => setDocNameInput(e.target.value)}
                placeholder="e.g., Udyam_Registration_2026.pdf"
                className="mt-2 w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
              />
            </label>

            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setActiveCategory(null)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="rounded-xl bg-[#4169F5] px-4 py-2 text-xs font-bold text-white hover:bg-[#2450D8] cursor-pointer"
              >
                Mark as Pending
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
