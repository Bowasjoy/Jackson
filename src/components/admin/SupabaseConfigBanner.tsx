import { AlertTriangle, ExternalLink } from 'lucide-react';
import { Link } from 'react-router-dom';

export function SupabaseConfigBanner() {
  return (
    <div className="rounded-xl border border-[#C5A45D]/55 bg-[#FFFDF8] p-6 shadow-sm">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-full bg-[#F5E3AD]/35 border border-[#C5A45D]/50 flex items-center justify-center shrink-0">
          <AlertTriangle className="w-5 h-5 text-[#98752F]" aria-hidden="true" />
        </div>
        <div className="space-y-3 text-sm text-[#40382F]">
          <div>
            <h2 className="font-serif text-xl font-semibold text-[#123D2B]">
              Supabase Configuration Required
            </h2>
            <p className="mt-1 text-[#705C43] leading-relaxed">
              The wedding invitation at the main site continues to work normally. To enable the Admin
              Guest Management Portal, configure these two public Supabase environment variables:
            </p>
          </div>

          <div className="rounded-lg bg-[#F9F6ED] border border-[#DFD2B8] p-4 font-mono text-xs text-[#123D2B] space-y-1.5 overflow-x-auto">
            <div>VITE_SUPABASE_URL=https://your-project-ref.supabase.co</div>
            <div>VITE_SUPABASE_ANON_KEY=your-supabase-anon-key</div>
          </div>

          <ol className="list-decimal list-inside space-y-1 text-xs sm:text-sm text-[#5A4B38]">
            <li>Open your Supabase project → <strong>Project Settings → API</strong>.</li>
            <li>Copy the <strong>Project URL</strong> into <code className="font-mono text-[#123D2B]">VITE_SUPABASE_URL</code>.</li>
            <li>Copy the <strong>anon / public</strong> key into <code className="font-mono text-[#123D2B]">VITE_SUPABASE_ANON_KEY</code> (never use the <code className="font-mono">service_role</code> key).</li>
            <li>Set them in your environment variables / Secrets panel and reload the app.</li>
          </ol>

          <div className="pt-1">
            <Link
              to="/"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-[#123D2B] hover:text-[#98752F] underline underline-offset-4"
            >
              <span>Return to Wedding Invitation</span>
              <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
