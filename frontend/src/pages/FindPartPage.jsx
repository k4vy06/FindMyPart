import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Camera,
  CheckCircle2,
  CloudUpload,
  FolderOpen,
  Info,
  Loader2,
  MapPin,
  PlusCircle,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  createCataloguePart,
  fetchPartCategories,
  identifyPartImage,
} from '../services/api';

const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
const MAX_FILE_SIZE_MB = 10;

const CONFIDENCE_BADGE = {
  high: 'bg-emerald-100 text-emerald-800',
  medium: 'bg-amber-100 text-amber-800',
  low: 'bg-rose-100 text-rose-800',
};

const EMPTY_MANUAL_FORM = {
  part_name: '',
  category_code: 'OTH',
  manufacturer: '',
  model_number: '',
  manufacturer_part_number: '',
  technical_specifications: '',
  description: '',
};

export function FindPartPage({ onFindSuppliers, onPartCreated }) {
  const fileInputRef = useRef(null);
  const cameraInputRef = useRef(null);

  const [categories, setCategories] = useState([]);
  const [isDragging, setIsDragging] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);
  const [uploadedPreview, setUploadedPreview] = useState(null);
  const [uploadError, setUploadError] = useState('');

  const [identifying, setIdentifying] = useState(false);
  const [identifyError, setIdentifyError] = useState('');
  const [aiModel, setAiModel] = useState('');
  const [identification, setIdentification] = useState(null);
  const [matchResult, setMatchResult] = useState(null);

  // Manual correction / new part proposal state
  const [manualForm, setManualForm] = useState(EMPTY_MANUAL_FORM);
  const [confirmedMatch, setConfirmedMatch] = useState(null);
  const [submittingProposal, setSubmittingProposal] = useState(false);
  const [proposalError, setProposalError] = useState('');
  const [proposalSuccess, setProposalSuccess] = useState(null);

  useEffect(() => {
    let cancelled = false;
    fetchPartCategories()
      .then((res) => {
        if (!cancelled) setCategories(res.categories || []);
      })
      .catch(() => {
        if (!cancelled) setCategories([]);
      });
    return () => {
      cancelled = true;
    };
  }, []);

  const resetResults = () => {
    setIdentifyError('');
    setIdentification(null);
    setMatchResult(null);
    setAiModel('');
    setConfirmedMatch(null);
    setProposalError('');
    setProposalSuccess(null);
    setManualForm(EMPTY_MANUAL_FORM);
  };

  const processFile = (file) => {
    if (!file) return;
    if (!ALLOWED_IMAGE_TYPES.includes(file.type.toLowerCase())) {
      setUploadError('Unsupported image format. Please select a JPG, PNG, or WEBP photograph.');
      return;
    }
    if (file.size > MAX_FILE_SIZE_MB * 1024 * 1024) {
      setUploadError(`Image file is too large. Maximum allowed size is ${MAX_FILE_SIZE_MB} MB.`);
      return;
    }

    setUploadError('');
    resetResults();
    setSelectedFile(file);

    const reader = new FileReader();
    reader.onload = () => {
      setUploadedPreview(reader.result);
    };
    reader.readAsDataURL(file);
  };

  const handleDrop = (event) => {
    event.preventDefault();
    setIsDragging(false);
    const file = event.dataTransfer.files?.[0];
    processFile(file);
  };

  const handleRemoveImage = () => {
    setSelectedFile(null);
    setUploadedPreview(null);
    setUploadError('');
    resetResults();
    if (fileInputRef.current) fileInputRef.current.value = '';
    if (cameraInputRef.current) cameraInputRef.current.value = '';
  };

  const handleIdentify = async () => {
    if (!selectedFile) {
      setUploadError('Please upload or capture a spare-part photograph first.');
      return;
    }

    setIdentifying(true);
    resetResults();

    try {
      const res = await identifyPartImage(selectedFile);
      const idData = res.identification;
      const mData = res.match;

      setAiModel(res.model || 'gemini-3.8-flash');
      setIdentification(idData);
      setMatchResult(mData);

      setManualForm({
        part_name: idData?.part_name || '',
        category_code: idData?.category_code || 'OTH',
        manufacturer: idData?.manufacturer || '',
        model_number: idData?.model_number || '',
        manufacturer_part_number: idData?.model_number || '',
        technical_specifications: idData?.technical_specifications || '',
        description: idData?.visible_markings?.length
          ? `Visible markings: ${idData.visible_markings.join(', ')}`
          : '',
      });

      // Only auto-select a confirmed match when the backend confirms a reliable exact match
      if (mData?.match_status === 'exact_match' && mData?.matched_part) {
        setConfirmedMatch(mData.matched_part);
      }
    } catch (err) {
      setIdentifyError(err.message || 'AI identification failed. Please try again.');
    } finally {
      setIdentifying(false);
    }
  };

  const handleConfirmCandidate = (candidate) => {
    setConfirmedMatch(candidate);
    setProposalSuccess(null);
    setProposalError('');
  };

  const handleSubmitProposal = async (event) => {
    event.preventDefault();
    setProposalError('');
    setProposalSuccess(null);

    if (!manualForm.part_name.trim() || !manualForm.category_code) {
      setProposalError('Part name and category are required to submit a new part proposal.');
      return;
    }

    setSubmittingProposal(true);
    try {
      const res = await createCataloguePart({
        part_name: manualForm.part_name.trim(),
        category_code: manualForm.category_code,
        manufacturer: manualForm.manufacturer.trim(),
        model_number: manualForm.model_number.trim(),
        manufacturer_part_number: manualForm.manufacturer_part_number.trim(),
        technical_specifications: manualForm.technical_specifications.trim(),
        description: manualForm.description.trim(),
      });

      setProposalSuccess({
        message: res.reused
          ? 'Existing Verified Part Matched'
          : 'Spare Part Registered Successfully',
        partCode: res.part_code,
        part: res.part,
      });
      setConfirmedMatch(res.part);
      if (onPartCreated) onPartCreated(res.part_code);
    } catch (err) {
      if (err.status === 409 && err.payload?.existing_part_code) {
        setProposalError(
          `Already registered as ${err.payload.existing_part_code} (pending review). Review that entry in Part Catalogue.`
        );
      } else {
        setProposalError(err.message || 'Failed to submit spare-part proposal.');
      }
    } finally {
      setSubmittingProposal(false);
    }
  };

  const handleGoSuppliers = () => {
    if (!confirmedMatch?.part_code) {
      return;
    }
    onFindSuppliers({
      part_code: confirmedMatch.part_code,
      part_name: confirmedMatch.part_name,
      model_number: confirmedMatch.model_number || '',
    });
  };

  return (
    <div className="space-y-6">
      {/* Header & Upload Panel */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#101C54] via-[#2450D8] to-[#4169F5] p-6 sm:p-8 text-white shadow-lg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-16 h-64 w-64 rounded-full bg-[#F04487]/35 blur-3xl"
        />

        <div className="relative mx-auto max-w-3xl space-y-6">
          <div className="text-center space-y-2">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3D6] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#101C54]">
              <Sparkles className="h-3.5 w-3.5 text-[#F04487]" />
              Powered by Google Gemini ({aiModel || 'gemini-3.8-flash'})
            </span>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">Find My Part</h1>
            <p className="text-sm text-blue-100">
              Upload or photograph a spare part to identify it and match it against the SQLite catalogue.
            </p>
          </div>

          <div className="rounded-2xl bg-white p-6 text-[#101C54] shadow-2xl space-y-5">
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={(e) => processFile(e.target.files?.[0])}
              className="hidden"
            />
            <input
              ref={cameraInputRef}
              type="file"
              accept="image/jpeg,image/png,image/webp"
              capture="environment"
              onChange={(e) => processFile(e.target.files?.[0])}
              className="hidden"
            />

            {!uploadedPreview ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`rounded-2xl border-2 border-dashed p-8 text-center transition-colors ${
                  isDragging
                    ? 'border-[#F04487] bg-pink-50/70'
                    : 'border-blue-200 bg-blue-50/40 hover:border-[#4169F5]'
                }`}
              >
                <CloudUpload className="mx-auto h-12 w-12 text-[#4169F5]" />
                <p className="mt-3 text-sm font-bold text-[#101C54]">
                  Drag and drop your spare-part photograph here
                </p>
                <p className="mt-1 text-xs text-slate-500">
                  Supports JPG, PNG, or WEBP up to {MAX_FILE_SIZE_MB} MB
                </p>

                <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#4169F5] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#2450D8] transition-colors cursor-pointer"
                  >
                    <FolderOpen className="h-4 w-4" />
                    Browse Image
                  </button>
                  <button
                    type="button"
                    onClick={() => cameraInputRef.current?.click()}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#F04487] px-4 py-2.5 text-xs font-bold text-white shadow-sm hover:bg-[#d93676] transition-colors cursor-pointer"
                  >
                    <Camera className="h-4 w-4" />
                    Use Camera
                  </button>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-slate-200 bg-slate-50 p-5 flex flex-col sm:flex-row items-center gap-5">
                <div className="h-36 w-36 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white flex items-center justify-center p-2">
                  <img
                    src={uploadedPreview}
                    alt={selectedFile?.name || 'Uploaded spare part preview'}
                    className="max-h-full max-w-full object-contain"
                  />
                </div>

                <div className="flex-1 space-y-2 text-center sm:text-left">
                  <p className="text-xs font-extrabold uppercase tracking-wider text-[#2450D8]">
                    Image Ready for Identification
                  </p>
                  <p className="text-sm font-bold text-[#101C54] break-all">
                    {selectedFile?.name}
                  </p>
                  <p className="text-xs text-slate-500">
                    {selectedFile ? `${(selectedFile.size / 1024).toFixed(1)} KB` : ''} &bull;{' '}
                    {selectedFile?.type}
                  </p>

                  <div className="pt-2 flex flex-wrap justify-center sm:justify-start gap-2.5">
                    <button
                      type="button"
                      onClick={handleIdentify}
                      disabled={identifying}
                      className="inline-flex items-center gap-2 rounded-xl bg-[#F04487] px-5 py-2 text-xs font-extrabold text-white shadow-sm hover:bg-[#d93676] disabled:opacity-60 transition-colors cursor-pointer"
                    >
                      {identifying ? (
                        <>
                          <Loader2 className="h-4 w-4 animate-spin" />
                          Identifying with Gemini...
                        </>
                      ) : (
                        <>
                          <Sparkles className="h-4 w-4" />
                          Identify Spare Part
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      disabled={identifying}
                      className="rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-50 cursor-pointer"
                    >
                      Change Image
                    </button>
                    <button
                      type="button"
                      onClick={handleRemoveImage}
                      disabled={identifying}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-rose-50 border border-rose-200 px-3 py-1.5 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      Remove
                    </button>
                  </div>
                </div>
              </div>
            )}

            {uploadError && (
              <div
                role="alert"
                className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-semibold text-rose-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0" />
                <span>{uploadError}</span>
              </div>
            )}

            {identifyError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700"
              >
                <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
                <span>{identifyError}</span>
              </div>
            )}

            <div className="rounded-xl bg-[#FFF3D6]/70 border border-amber-200/70 p-4 text-xs text-[#101C54] space-y-1.5">
              <p className="font-extrabold flex items-center gap-1.5">
                <Info className="h-4 w-4 text-[#2450D8]" />
                Photography Tips for Accurate AI Identification
              </p>
              <ul className="list-disc pl-5 space-y-0.5 text-slate-700">
                <li>Ensure stamped model numbers, bearing seals, or nameplates are sharply lit.</li>
                <li>Gemini only reports clearly visible markings and will not invent missing brand or model numbers.</li>
                <li>Uncertain visual matches are never auto-assigned an existing Part ID.</li>
              </ul>
            </div>
          </div>
        </div>
      </section>

      {/* Structured AI Result & SQLite Match Panel */}
      {identification && (
        <section className="space-y-5">
          {/* AI Extraction Summary */}
          <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-4">
              <div>
                <h2 className="text-xl font-black text-[#101C54]">
                  AI Identification Result
                </h2>
                <p className="text-xs text-slate-500">
                  Model: <span className="font-mono font-bold">{aiModel}</span>
                </p>
              </div>
              <span
                className={`rounded-full px-3.5 py-1 text-xs font-extrabold uppercase tracking-wider ${
                  CONFIDENCE_BADGE[identification.confidence] ?? 'bg-slate-100 text-slate-700'
                }`}
              >
                Confidence: {identification.confidence}
              </span>
            </div>

            <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs sm:text-sm">
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                <dt className="text-[11px] font-bold uppercase text-slate-500">Part Name</dt>
                <dd className="mt-1 font-extrabold text-[#101C54]">
                  {identification.part_name || 'Unidentified'}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                <dt className="text-[11px] font-bold uppercase text-slate-500">Category</dt>
                <dd className="mt-1 font-extrabold text-[#101C54]">
                  {identification.category} ({identification.category_code})
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                <dt className="text-[11px] font-bold uppercase text-slate-500">Manufacturer</dt>
                <dd className="mt-1 font-bold text-[#101C54]">
                  {identification.manufacturer || (
                    <span className="text-slate-400 font-medium">Not clearly visible</span>
                  )}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                <dt className="text-[11px] font-bold uppercase text-slate-500">Model Number</dt>
                <dd className="mt-1 font-mono font-bold text-[#2450D8]">
                  {identification.model_number || (
                    <span className="font-sans text-slate-400 font-medium">Not clearly legible</span>
                  )}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 sm:col-span-2">
                <dt className="text-[11px] font-bold uppercase text-slate-500">Visible Markings</dt>
                <dd className="mt-1.5 flex flex-wrap gap-2">
                  {identification.visible_markings?.length > 0 ? (
                    identification.visible_markings.map((mark, idx) => (
                      <span
                        key={`${mark}-${idx}`}
                        className="rounded-lg bg-[#FFF3D6] border border-amber-200 px-2.5 py-1 font-mono text-xs font-bold text-[#101C54]"
                      >
                        {mark}
                      </span>
                    ))
                  ) : (
                    <span className="text-xs text-slate-400">No legible markings detected</span>
                  )}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-3.5 border border-slate-100 sm:col-span-2">
                <dt className="text-[11px] font-bold uppercase text-slate-500">
                  Technical Specifications (Observed)
                </dt>
                <dd className="mt-1 text-slate-700">
                  {identification.technical_specifications || 'No printed specifications visible.'}
                </dd>
              </div>
            </dl>

            {identification.uncertainty_notes && (
              <div className="flex items-start gap-2 rounded-xl bg-amber-50 border border-amber-200 p-3.5 text-xs text-amber-900">
                <AlertTriangle className="h-4 w-4 shrink-0 mt-0.5 text-amber-600" />
                <span>{identification.uncertainty_notes}</span>
              </div>
            )}
          </div>

          {/* SQLite Catalogue Match Status */}
          {matchResult?.match_status === 'exact_match' && matchResult.matched_part && (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-6 shadow-xs flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-start gap-3">
                <CheckCircle2 className="h-6 w-6 text-emerald-600 shrink-0 mt-0.5" />
                <div>
                  <p className="text-sm font-black text-emerald-900">
                    Existing Part ID Matched in SQLite Catalogue
                  </p>
                  <p className="text-xs text-emerald-800 mt-0.5">
                    {matchResult.matched_part.part_name} &bull;{' '}
                    {matchResult.matched_part.manufacturer || 'Unspecified manufacturer'} &bull;{' '}
                    {matchResult.matched_part.model_number}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-3">
                <span className="rounded-xl bg-[#101C54] px-4 py-2 font-mono text-base font-black text-[#FFF3D6]">
                  {matchResult.matched_part_code}
                </span>
                <button
                  type="button"
                  onClick={handleGoSuppliers}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#F04487] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#d93676] cursor-pointer"
                >
                  <MapPin className="h-4 w-4" />
                  FIND AVAILABLE NEAR ME
                </button>
              </div>
            </div>
          )}

          {matchResult?.match_status === 'possible_match' && (
            <div className="rounded-2xl border border-amber-200 bg-amber-50/70 p-6 shadow-xs space-y-4">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="h-5 w-5 text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <h3 className="text-sm font-black text-[#101C54]">
                    Possible Catalogue Matches (Manual Confirmation Required)
                  </h3>
                  <p className="text-xs text-slate-700 mt-0.5">{matchResult.message}</p>
                </div>
              </div>

              <div className="space-y-2.5">
                {matchResult.candidates.map((cand) => {
                  const isSelected = confirmedMatch?.part_code === cand.part_code;
                  return (
                    <div
                      key={cand.part_code}
                      className={`flex flex-wrap items-center justify-between gap-3 rounded-xl border bg-white p-3.5 ${
                        isSelected ? 'border-emerald-500 ring-1 ring-emerald-400' : 'border-slate-200'
                      }`}
                    >
                      <div className="space-y-0.5">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-mono text-xs font-extrabold text-[#2450D8]">
                            {cand.part_code}
                          </span>
                          <span className="text-sm font-bold text-[#101C54]">
                            {cand.part_name}
                          </span>
                        </div>
                        <p className="text-xs text-slate-500">
                          {cand.match_reason} &bull; {cand.manufacturer || 'Manufacturer not listed'}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => handleConfirmCandidate(cand)}
                        className={`rounded-full px-4 py-1.5 text-xs font-bold cursor-pointer ${
                          isSelected
                            ? 'bg-emerald-600 text-white'
                            : 'bg-[#101C54] text-white hover:bg-[#2450D8]'
                        }`}
                      >
                        {isSelected ? 'Confirmed Match' : 'Select This Part ID'}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>
          )}

          {matchResult?.match_status === 'no_match' && (
            <div className="rounded-2xl border border-blue-200 bg-blue-50/70 p-5 text-xs text-[#101C54] flex items-start gap-2.5">
              <Info className="h-5 w-5 text-[#2450D8] shrink-0 mt-0.5" />
              <div>
                <p className="font-extrabold">No Reliable Match in SQLite Catalogue</p>
                <p className="mt-0.5 text-slate-700">{matchResult.message}</p>
              </div>
            </div>
          )}

          {/* Manual Correction & New Part Proposal Form */}
          <form
            onSubmit={handleSubmitProposal}
            className="rounded-2xl border border-slate-200 bg-white p-6 shadow-md space-y-4"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-base font-black text-[#101C54]">
                  Review, Correct &amp; Submit New Part Proposal
                </h3>
                <p className="text-xs text-slate-500">
                  Correct any fields before submitting a new spare-part record to SQLite.
                </p>
              </div>

              {confirmedMatch && (
                <button
                  type="button"
                  onClick={handleGoSuppliers}
                  className="inline-flex items-center gap-1.5 rounded-full bg-[#4169F5] px-4 py-2 text-xs font-bold text-white hover:bg-[#2450D8] cursor-pointer"
                >
                  <MapPin className="h-3.5 w-3.5" />
                  Suppliers for {confirmedMatch.part_code}
                </button>
              )}
            </div>

            {proposalError && (
              <div
                role="alert"
                className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-2.5 text-xs font-bold text-rose-700"
              >
                {proposalError}
              </div>
            )}

            {proposalSuccess && (
              <div
                role="status"
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-bold text-emerald-900"
              >
                <span>{proposalSuccess.message}</span>
                <span className="rounded-lg bg-[#101C54] px-3 py-1 font-mono text-sm font-black text-[#FFF3D6]">
                  {proposalSuccess.partCode}
                </span>
              </div>
            )}

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>Part Name *</span>
                <input
                  type="text"
                  value={manualForm.part_name}
                  onChange={(e) => setManualForm({ ...manualForm, part_name: e.target.value })}
                  required
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>Category *</span>
                <select
                  value={manualForm.category_code}
                  onChange={(e) =>
                    setManualForm({ ...manualForm, category_code: e.target.value })
                  }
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
                  value={manualForm.manufacturer}
                  onChange={(e) =>
                    setManualForm({ ...manualForm, manufacturer: e.target.value })
                  }
                  placeholder="Leave blank if unknown"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1">
                <span>Model Number</span>
                <input
                  type="text"
                  value={manualForm.model_number}
                  onChange={(e) =>
                    setManualForm({ ...manualForm, model_number: e.target.value })
                  }
                  placeholder="Leave blank if unknown"
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1 sm:col-span-2">
                <span>Manufacturer Part Number (Optional)</span>
                <input
                  type="text"
                  value={manualForm.manufacturer_part_number}
                  onChange={(e) =>
                    setManualForm({
                      ...manualForm,
                      manufacturer_part_number: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
                />
              </label>

              <label className="block text-xs font-bold text-slate-700 space-y-1 sm:col-span-2">
                <span>Technical Specifications</span>
                <textarea
                  rows={2}
                  value={manualForm.technical_specifications}
                  onChange={(e) =>
                    setManualForm({
                      ...manualForm,
                      technical_specifications: e.target.value,
                    })
                  }
                  className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-[#101C54] outline-none focus:border-[#4169F5]"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-end gap-3 pt-1">
              <button
                type="submit"
                disabled={submittingProposal}
                className="inline-flex items-center gap-2 rounded-xl bg-[#101C54] px-5 py-2.5 text-xs font-extrabold text-white hover:bg-[#2450D8] disabled:opacity-60 cursor-pointer"
              >
                <PlusCircle className="h-4 w-4" />
                {submittingProposal ? 'Submitting Proposal...' : 'Submit New Part Proposal'}
              </button>
            </div>
          </form>
        </section>
      )}
    </div>
  );
}
