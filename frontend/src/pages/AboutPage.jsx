import { useRef, useState } from 'react';
import { Download, ExternalLink, Eye, FileText } from 'lucide-react';

const ABOUT_PDF_URL = '/FindMyPart_About.pdf';

export function AboutPage() {
  const viewerRef = useRef(null);
  const [viewerOpen, setViewerOpen] = useState(true);

  const handleViewAboutUs = () => {
    setViewerOpen(true);
    setTimeout(() => {
      viewerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  return (
    <div className="space-y-6">
      {/* Hero Banner */}
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-br from-[#101C54] via-[#2450D8] to-[#4169F5] p-6 sm:p-8 text-white shadow-lg">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -right-16 -top-16 h-60 w-60 rounded-full bg-[#F04487]/35 blur-3xl"
        />

        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#FFF3D6] px-3.5 py-1 text-[11px] font-extrabold uppercase tracking-wider text-[#101C54]">
              <FileText className="h-3.5 w-3.5 text-[#F04487]" />
              Platform Overview Document
            </span>
            <h1 className="text-3xl sm:text-4xl font-black tracking-tight">About FindMyPart</h1>
            <p className="text-sm text-blue-100 leading-relaxed">
              Learn how FindMyPart connects factory maintenance teams, SMEs in MIDC &amp; MIHAN,
              dealers, and repair shops to reduce industrial production downtime.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={handleViewAboutUs}
              className="inline-flex items-center gap-2 rounded-full bg-[#F04487] px-6 py-3 text-xs sm:text-sm font-extrabold text-white shadow-lg hover:bg-[#d93676] transition-colors cursor-pointer"
            >
              <Eye className="h-4 w-4" />
              View About Us
            </button>

            <a
              href={ABOUT_PDF_URL}
              download="FindMyPart_About.pdf"
              className="inline-flex items-center gap-2 rounded-full bg-white px-5 py-3 text-xs sm:text-sm font-extrabold text-[#101C54] shadow-md hover:bg-[#FFF3D6] transition-colors"
            >
              <Download className="h-4 w-4 text-[#2450D8]" />
              Download PDF
            </a>

            <a
              href={ABOUT_PDF_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-white/40 bg-white/10 px-5 py-3 text-xs sm:text-sm font-bold text-white hover:bg-white/20 transition-colors"
            >
              <ExternalLink className="h-4 w-4" />
              Open PDF in New Tab
            </a>
          </div>
        </div>
      </section>

      {/* Responsive Embedded PDF Viewer */}
      {viewerOpen && (
        <section
          ref={viewerRef}
          className="rounded-2xl border border-slate-200 bg-white p-4 sm:p-6 shadow-xs space-y-4"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
            <div>
              <h2 className="text-base font-extrabold text-[#101C54]">
                FindMyPart About Us (PDF Viewer)
              </h2>
              <p className="text-xs text-slate-500">
                Embedded document preview — use Download PDF or Open PDF in New Tab if your mobile
                browser prompts to view externally.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <a
                href={ABOUT_PDF_URL}
                download="FindMyPart_About.pdf"
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-bold text-[#101C54] hover:bg-slate-100"
              >
                <Download className="h-3.5 w-3.5 text-[#2450D8]" />
                Download PDF
              </a>
              <a
                href={ABOUT_PDF_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#4169F5] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#2450D8]"
              >
                <ExternalLink className="h-3.5 w-3.5" />
                Open PDF in New Tab
              </a>
            </div>
          </div>

          <div className="overflow-hidden rounded-xl border border-slate-200 bg-slate-100">
            <iframe
              src={ABOUT_PDF_URL}
              title="FindMyPart About Us PDF"
              className="w-full h-[65vh] sm:h-[75vh] lg:h-[82vh] min-h-[460px] bg-white"
            />
          </div>
        </section>
      )}
    </div>
  );
}
