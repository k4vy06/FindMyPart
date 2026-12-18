import { useState } from 'react';
import { Building2, CheckCircle2, Save, User } from 'lucide-react';
import { useFindMyPartAuth } from '../context/authContextObject';

export function ProfilePage() {
  const { localUser, saveUserProfile, saveBusinessProfile } = useFindMyPartAuth();

  const [personalForm, setPersonalForm] = useState(() => ({
    full_name: localUser?.full_name || '',
    email: localUser?.email || '',
    phone_number: localUser?.phone_number || '',
    can_buy: Boolean(localUser?.can_buy),
    can_sell: Boolean(localUser?.can_sell),
  }));

  const [businessForm, setBusinessForm] = useState(() => ({
    business_name: localUser?.business_profile?.business_name || '',
    business_type: localUser?.business_profile?.business_type || '',
    address: localUser?.business_profile?.address || '',
    city: localUser?.business_profile?.city || '',
    state: localUser?.business_profile?.state || '',
    industrial_area: localUser?.business_profile?.industrial_area || '',
    pincode: localUser?.business_profile?.pincode || '',
    gstin: localUser?.business_profile?.gstin || '',
    udyam_number: localUser?.business_profile?.udyam_number || '',
  }));

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  const handleSaveAll = async (event) => {
    event.preventDefault();
    setErrorMsg('');
    setStatusMsg('');

    if (!personalForm.can_buy && !personalForm.can_sell) {
      setErrorMsg('At least one business capability (Buyer or Seller) must stay enabled.');
      return;
    }

    setSaving(true);
    try {
      await saveUserProfile(personalForm);
      await saveBusinessProfile(businessForm);
      setStatusMsg('Demo business profile updated in SQLite.');
    } catch (err) {
      setErrorMsg(err.message || 'Failed to update profile.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-blue-100 text-[#2450D8]">
            <User className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#101C54]">
              Demo Business Profile
            </h1>
            <p className="text-xs text-slate-500 font-medium">
              Account Type:{' '}
              <strong className="uppercase">{localUser?.account_type?.replace('_', ' ')}</strong>
            </p>
          </div>
        </div>

        <span className="inline-flex items-center rounded-full bg-[#FFF3D6] border border-amber-200 px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider text-[#101C54]">
          Demo Mode
        </span>
      </header>

      <form onSubmit={handleSaveAll} className="space-y-6">
        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
            {errorMsg}
          </div>
        )}
        {statusMsg && (
          <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
            <CheckCircle2 className="h-4 w-4" />
            {statusMsg}
          </div>
        )}

        <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <h2 className="text-base font-extrabold text-[#101C54]">
              Personal Details &amp; Capabilities
            </h2>
            <label className="block text-xs font-bold text-slate-700 space-y-1">
              <span>Full Name</span>
              <input
                type="text"
                value={personalForm.full_name}
                onChange={(e) =>
                  setPersonalForm({ ...personalForm, full_name: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
              />
            </label>
            <label className="block text-xs font-bold text-slate-700 space-y-1">
              <span>Email</span>
              <input
                type="email"
                value={personalForm.email}
                onChange={(e) => setPersonalForm({ ...personalForm, email: e.target.value })}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
              />
            </label>
            <label className="block text-xs font-bold text-slate-700 space-y-1">
              <span>Phone Number</span>
              <input
                type="text"
                value={personalForm.phone_number}
                onChange={(e) =>
                  setPersonalForm({ ...personalForm, phone_number: e.target.value })
                }
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
              />
            </label>

            <div className="space-y-2 pt-2">
              <p className="text-xs font-bold text-slate-700">Active B2B Capabilities</p>
              <label className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-xs font-bold cursor-pointer">
                <span>Buyer (can_buy)</span>
                <input
                  type="checkbox"
                  checked={personalForm.can_buy}
                  onChange={(e) =>
                    setPersonalForm({ ...personalForm, can_buy: e.target.checked })
                  }
                  className="h-4 w-4 rounded text-[#4169F5]"
                />
              </label>
              <label className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-2.5 text-xs font-bold cursor-pointer">
                <span>Seller / Supplier (can_sell)</span>
                <input
                  type="checkbox"
                  checked={personalForm.can_sell}
                  onChange={(e) =>
                    setPersonalForm({ ...personalForm, can_sell: e.target.checked })
                  }
                  className="h-4 w-4 rounded text-[#4169F5]"
                />
              </label>
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
            <div className="flex items-center gap-2">
              <Building2 className="h-4 w-4 text-[#F04487]" />
              <h2 className="text-base font-extrabold text-[#101C54]">Business Details</h2>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              <label className="block text-xs font-bold text-slate-700 space-y-1 sm:col-span-2">
                <span>Business Name</span>
                <input
                  type="text"
                  value={businessForm.business_name}
                  onChange={(e) =>
                    setBusinessForm({ ...businessForm, business_name: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
                />
              </label>
              <label className="block text-xs font-bold text-slate-700 space-y-1 sm:col-span-2">
                <span>Address</span>
                <input
                  type="text"
                  value={businessForm.address}
                  onChange={(e) =>
                    setBusinessForm({ ...businessForm, address: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
                />
              </label>
              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>Industrial Area</span>
                <input
                  type="text"
                  value={businessForm.industrial_area}
                  onChange={(e) =>
                    setBusinessForm({ ...businessForm, industrial_area: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
                />
              </label>
              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>City</span>
                <input
                  type="text"
                  value={businessForm.city}
                  onChange={(e) => setBusinessForm({ ...businessForm, city: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
                />
              </label>
              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>State</span>
                <input
                  type="text"
                  value={businessForm.state}
                  onChange={(e) => setBusinessForm({ ...businessForm, state: e.target.value })}
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
                />
              </label>
              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>PIN Code</span>
                <input
                  type="text"
                  value={businessForm.pincode}
                  onChange={(e) =>
                    setBusinessForm({ ...businessForm, pincode: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
                />
              </label>
              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>GSTIN (Unverified)</span>
                <input
                  type="text"
                  value={businessForm.gstin}
                  onChange={(e) =>
                    setBusinessForm({ ...businessForm, gstin: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
                />
              </label>
              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>Udyam Number (Unverified)</span>
                <input
                  type="text"
                  value={businessForm.udyam_number}
                  onChange={(e) =>
                    setBusinessForm({ ...businessForm, udyam_number: e.target.value })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-[#4169F5]"
                />
              </label>
            </div>
          </section>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-xl bg-[#4169F5] px-6 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#2450D8] disabled:opacity-60 cursor-pointer"
          >
            <Save className="h-4 w-4" />
            {saving ? 'Saving...' : 'Save Profile Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
