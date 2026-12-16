import React from 'react';
import { Heart } from 'lucide-react';

/**
 * Site footer with clinical disclaimer
 */
export function Footer() {
  return (
        <footer className="relative w-full z-10 border-t border-white/[0.08] py-6">
          <div className="max-w-5xl mx-auto px-4 flex items-center justify-center gap-2 text-sm text-[#7a8296]">
            <Heart className="w-3.5 h-3.5 text-rose-400/70" strokeWidth={1.5} />
            <span suppressHydrationWarning>© {new Date().getFullYear()} Virtual Health Assistant — Demo only, not for real medical use</span>
          </div>
        </footer>
        );
}

        export default Footer;
