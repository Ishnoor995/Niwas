import { Link } from 'react-router-dom';
import { House, ShieldCheck } from 'lucide-react';

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-[#080A09] text-[#F4F5F3]">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-10">
        <div className="grid grid-cols-1 gap-10 md:grid-cols-12">
          <div className="space-y-4 md:col-span-5">
            <Link to="/" className="inline-flex items-center gap-2.5">
              <span className="flex h-9 w-9 items-center justify-center rounded-xl border border-white/15 bg-white/10 text-[#F4F5F3]">
                <House className="h-[17px] w-[17px]" strokeWidth={1.9} />
              </span>
              <span className="font-display text-xl font-medium tracking-[0.14em] uppercase text-[#F4F5F3]">
                niwas<span className="text-emerald-400">.</span>
              </span>
            </Link>
            <p className="max-w-sm text-sm leading-relaxed text-[#A1ABA5]">
              India’s transparency-first architectural marketplace. Every claim about property existence, availability, identity, and documentation carries dated evidence.
            </p>
            <div className="inline-flex items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-3.5 py-1.5 text-xs font-medium text-emerald-300">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Evidence over mystery badges</span>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-8 sm:grid-cols-3 md:col-span-7">
            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6E7872]">Marketplace</h3>
              <ul className="mt-4 space-y-3 text-sm">
                <li><Link to="/search?type=buy" className="text-[#A1ABA5] transition-colors hover:text-white">Buy homes</Link></li>
                <li><Link to="/search?type=rent" className="text-[#A1ABA5] transition-colors hover:text-white">Rental listings</Link></li>
                <li><Link to="/search?type=commercial" className="text-[#A1ABA5] transition-colors hover:text-white">Commercial spaces</Link></li>
                <li><Link to="/saved" className="text-[#A1ABA5] transition-colors hover:text-white">Saved &amp; compare</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6E7872]">Locations</h3>
              <ul className="mt-4 space-y-3 text-sm">
                <li><Link to="/search?city=Chandigarh" className="text-[#A1ABA5] transition-colors hover:text-white">Chandigarh</Link></li>
                <li><Link to="/search?city=Mohali" className="text-[#A1ABA5] transition-colors hover:text-white">Mohali</Link></li>
                <li><Link to="/search?city=Delhi%20NCR" className="text-[#A1ABA5] transition-colors hover:text-white">Delhi NCR</Link></li>
                <li><Link to="/search?city=Bangalore" className="text-[#A1ABA5] transition-colors hover:text-white">Bangalore</Link></li>
                <li><Link to="/search?city=Mumbai" className="text-[#A1ABA5] transition-colors hover:text-white">Mumbai</Link></li>
              </ul>
            </div>

            <div>
              <h3 className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#6E7872]">Platform</h3>
              <ul className="mt-4 space-y-3 text-sm">
                <li><Link to="/post" className="text-[#A1ABA5] transition-colors hover:text-white">List a property</Link></li>
                <li><Link to="/admin" className="text-[#A1ABA5] transition-colors hover:text-white">Verification console</Link></li>
                <li><Link to="/search" className="text-[#A1ABA5] transition-colors hover:text-white">Verified directory</Link></li>
                <li><Link to="/privacy" className="text-[#A1ABA5] transition-colors hover:text-white">Privacy Policy (DPDP Act)</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-12 flex flex-col items-start justify-between gap-4 border-t border-white/10 pt-8 text-xs text-[#6E7872] sm:flex-row sm:items-center">
          <p className="max-w-2xl leading-relaxed">
            Disclaimer: Niwas verification outcomes confirm only that owner identity was checked and original ownership papers were sighted in person as of the verification date. Niwas never copies, stores, or certifies title — always consult qualified legal counsel before closing any transaction.
          </p>
          <p className="shrink-0 text-[#A1ABA5]">
            &copy; {new Date().getFullYear()} Niwas.
          </p>
        </div>
      </div>
    </footer>
  );
}
