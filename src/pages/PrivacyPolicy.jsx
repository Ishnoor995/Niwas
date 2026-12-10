import { Link } from 'react-router-dom';
import { ShieldCheck, Lock, EyeOff, ArrowLeft } from 'lucide-react';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';

export default function PrivacyPolicy() {
  return (
    <div className="flex min-h-screen flex-col bg-[#0B0E0D] text-[#F4F5F3]">
      <Navbar />
      <main className="mist-glow mx-auto w-full max-w-4xl flex-1 px-4 py-12 sm:px-6">
        <Link
          to="/post"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-medium text-[#A1ABA5] hover:text-white"
        >
          <ArrowLeft className="h-3.5 w-3.5" /> Back to Listing Flow
        </Link>

        <div className="glass-panel rounded-3xl p-7 sm:p-10 space-y-8">
          <div className="border-b border-white/10 pb-6">
            <p className="text-[11px] font-semibold uppercase tracking-[0.2em] text-emerald-300">
              DPDP Act 2023 Compliance Notice
            </p>
            <h1 className="font-display mt-2 text-3xl font-light text-white sm:text-4xl">
              Niwas Privacy &amp; Data Protection Policy
            </h1>
            <p className="mt-2 text-xs text-[#A1ABA5]">
              Policy Version 2026-DPDP-v1 · Effective for all Indian residential and commercial listings
            </p>
          </div>

          <section className="space-y-2.5">
            <h2 className="font-display flex items-center gap-2 text-lg font-medium text-white">
              <EyeOff className="h-4 w-4 text-emerald-400" /> 1. Zero Document Retention Policy
            </h2>
            <p className="text-sm leading-relaxed text-[#A1ABA5]">
              Niwas never requests, accepts, copies, or stores property ownership papers (such as Sale Deeds, Registry Extracts, Allotment Letters, or Tax Receipts) or Aadhaar/PAN document scans. Our field verifiers visually sight original documents in person during scheduled property visits and record only verification outcomes and dates.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-display flex items-center gap-2 text-lg font-medium text-white">
              <Lock className="h-4 w-4 text-emerald-400" /> 2. Encrypted Storage &amp; Access Control
            </h2>
            <p className="text-sm leading-relaxed text-[#A1ABA5]">
              Personal identity verification outcomes (`verified_name`, masked owner authorization contact metadata, provider reference tokens, and match scores) are encrypted at rest with AES-256-GCM and restricted strictly to authorized Niwas field verification personnel during audit workflows.
            </p>
          </section>

          <section className="space-y-2.5">
            <h2 className="font-display flex items-center gap-2 text-lg font-medium text-white">
              <ShieldCheck className="h-4 w-4 text-emerald-400" /> 3. Your Rights under DPDP Act
            </h2>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-[#A1ABA5]">
              <li>Right to explicit informed consent before OTP, DigiLocker/PAN eKYC, and live selfie verification.</li>
              <li>Right to inspect all verification outcomes and public badges attached to your listings.</li>
              <li>Right to withdraw consent and delete your listing or account data cleanly at any time.</li>
              <li>Immutable audit trail logging of verification and access actions for marketplace integrity.</li>
            </ul>
          </section>
        </div>
      </main>
      <Footer />
    </div>
  );
}
