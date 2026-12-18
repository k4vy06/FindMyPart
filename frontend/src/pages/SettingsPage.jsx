import { useState } from 'react';
import { CheckCircle2, Save, Settings } from 'lucide-react';

export function SettingsPage() {
  const [settings, setSettings] = useState({
    businessName: 'AutoLine Precision Industries Pvt. Ltd.',
    businessType: 'Small & Medium Manufacturer',
    gstNumber: '27AAACA1234A1Z5 (Demo)',
    fullName: 'Varun Deshmukh',
    roleTitle: 'Plant Maintenance Lead',
    addressLine: 'Plot C-42, Hingna MIDC Industrial Estate',
    city: 'Nagpur',
    state: 'Maharashtra',
    pincode: '440016',
    email: 'varun.maintenance@autoline.example',
    phone: '+91 98220 00112',
    emailAlerts: true,
    smsUrgentAlerts: true,
    surplusVisibility: true,
    searchRadiusKm: '10',
  });
  const [savedMessage, setSavedMessage] = useState('');
  const [formError, setFormError] = useState('');

  const handleChange = (field, value) => {
    setSettings((prev) => ({ ...prev, [field]: value }));
    setSavedMessage('');
  };

  const handleSave = (event) => {
    event.preventDefault();
    if (!settings.businessName.trim() || !settings.fullName.trim() || !settings.email.trim()) {
      setFormError('Business Name, Full Name, and Contact Email are required.');
      return;
    }
    setFormError('');
    setSavedMessage('Settings saved locally (Demonstration UI state).');
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-slate-200 text-[#101C54]">
            <Settings className="h-5 w-5" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-[#101C54]">Settings</h1>
            <p className="text-xs text-slate-500 font-medium">
              Manage your factory profile, address, notifications, and account preferences.
            </p>
          </div>
        </div>

        <button
          type="submit"
          className="inline-flex items-center gap-2 rounded-xl bg-[#4169F5] px-5 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#2450D8] transition-colors cursor-pointer"
        >
          <Save className="h-4 w-4" />
          Save Changes
        </button>
      </header>

      {formError && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-700">
          {formError}
        </div>
      )}

      {savedMessage && (
        <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-800">
          <CheckCircle2 className="h-4 w-4" />
          {savedMessage}
        </div>
      )}

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        {/* Business Profile */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-[#101C54]">Business Profile</h2>
          <label className="block text-xs font-bold text-slate-700 space-y-1">
            <span>Business Name *</span>
            <input
              type="text"
              value={settings.businessName}
              onChange={(e) => handleChange('businessName', e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
            />
          </label>
          <label className="block text-xs font-bold text-slate-700 space-y-1">
            <span>Organization Type</span>
            <select
              value={settings.businessType}
              onChange={(e) => handleChange('businessType', e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
            >
              <option value="Small & Medium Manufacturer">Small &amp; Medium Manufacturer</option>
              <option value="Factory Maintenance Team">Factory Maintenance Team</option>
              <option value="Dealer / Spare-Part Supplier">Dealer / Spare-Part Supplier</option>
              <option value="Industrial Repair Shop">Industrial Repair Shop</option>
            </select>
          </label>
          <label className="block text-xs font-bold text-slate-700 space-y-1">
            <span>GSTIN Reference (Demo)</span>
            <input
              type="text"
              value={settings.gstNumber}
              onChange={(e) => handleChange('gstNumber', e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
            />
          </label>
        </section>

        {/* Personal Information */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-[#101C54]">Personal Information</h2>
          <label className="block text-xs font-bold text-slate-700 space-y-1">
            <span>Full Name *</span>
            <input
              type="text"
              value={settings.fullName}
              onChange={(e) => handleChange('fullName', e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
            />
          </label>
          <label className="block text-xs font-bold text-slate-700 space-y-1">
            <span>Department / Role</span>
            <input
              type="text"
              value={settings.roleTitle}
              onChange={(e) => handleChange('roleTitle', e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
            />
          </label>
        </section>

        {/* Business Address */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-[#101C54]">Business Address</h2>
          <label className="block text-xs font-bold text-slate-700 space-y-1">
            <span>Industrial Plot / Street</span>
            <input
              type="text"
              value={settings.addressLine}
              onChange={(e) => handleChange('addressLine', e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
            />
          </label>
          <div className="grid grid-cols-3 gap-3">
            <label className="block text-xs font-bold text-slate-700 space-y-1">
              <span>City</span>
              <input
                type="text"
                value={settings.city}
                onChange={(e) => handleChange('city', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
              />
            </label>
            <label className="block text-xs font-bold text-slate-700 space-y-1">
              <span>State</span>
              <input
                type="text"
                value={settings.state}
                onChange={(e) => handleChange('state', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
              />
            </label>
            <label className="block text-xs font-bold text-slate-700 space-y-1">
              <span>PIN Code</span>
              <input
                type="text"
                value={settings.pincode}
                onChange={(e) => handleChange('pincode', e.target.value)}
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
              />
            </label>
          </div>
        </section>

        {/* Contact Information */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-[#101C54]">Contact Information</h2>
          <label className="block text-xs font-bold text-slate-700 space-y-1">
            <span>Procurement Email *</span>
            <input
              type="email"
              value={settings.email}
              onChange={(e) => handleChange('email', e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
            />
          </label>
          <label className="block text-xs font-bold text-slate-700 space-y-1">
            <span>Plant Phone Number</span>
            <input
              type="text"
              value={settings.phone}
              onChange={(e) => handleChange('phone', e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
            />
          </label>
        </section>

        {/* Notification Preferences */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-3">
          <h2 className="text-base font-extrabold text-[#101C54]">Notification Preferences</h2>
          <label className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs font-bold text-slate-800 cursor-pointer">
            <span>Email alerts for supplier responses</span>
            <input
              type="checkbox"
              checked={settings.emailAlerts}
              onChange={(e) => handleChange('emailAlerts', e.target.checked)}
              className="h-4 w-4 rounded text-[#4169F5]"
            />
          </label>
          <label className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs font-bold text-slate-800 cursor-pointer">
            <span>SMS alerts for urgent breakdown enquiries</span>
            <input
              type="checkbox"
              checked={settings.smsUrgentAlerts}
              onChange={(e) => handleChange('smsUrgentAlerts', e.target.checked)}
              className="h-4 w-4 rounded text-[#4169F5]"
            />
          </label>
        </section>

        {/* Account Settings */}
        <section className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs space-y-4">
          <h2 className="text-base font-extrabold text-[#101C54]">Account Settings</h2>
          <label className="flex items-center justify-between rounded-xl bg-slate-50 px-4 py-3 text-xs font-bold text-slate-800 cursor-pointer">
            <span>List surplus factory inventory to nearby buyers</span>
            <input
              type="checkbox"
              checked={settings.surplusVisibility}
              onChange={(e) => handleChange('surplusVisibility', e.target.checked)}
              className="h-4 w-4 rounded text-[#4169F5]"
            />
          </label>
          <label className="block text-xs font-bold text-slate-700 space-y-1">
            <span>Default Discovery Radius</span>
            <select
              value={settings.searchRadiusKm}
              onChange={(e) => handleChange('searchRadiusKm', e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
            >
              <option value="5">Within 5 km</option>
              <option value="10">Within 10 km</option>
              <option value="25">Within 25 km</option>
            </select>
          </label>
        </section>
      </div>
    </form>
  );
}
