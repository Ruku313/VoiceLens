import Link from "next/link";

export default function Footer() {
  return (
    <footer className="w-full bg-surface text-on-surface pt-20 pb-20 px-6 md:px-10 border-t border-outline-variant/20 z-10 relative">
      <div className="max-w-[1440px] mx-auto flex flex-col gap-16 md:gap-24">

        {/* Top Section */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-12 lg:gap-8">
          <div className="lg:col-span-2">
            <h2 className="font-sans text-[24px] md:text-[32px] font-medium tracking-tight">
              Experience VoiceLens
            </h2>
          </div>

        </div>

        {/* Huge Middle Text */}
        <div className="w-full flex justify-center items-center overflow-hidden py-8">
          <h1
            className="font-sans font-bold tracking-tighter leading-[0.8] text-primary"
            style={{ fontSize: "clamp(4rem, 18vw, 24rem)" }}
          >
            VoiceLens
          </h1>
        </div>

        {/* Bottom Section */}
        <div className="flex flex-col md:flex-row justify-between items-center gap-6 pt-8 border-t border-outline-variant/20">
          <div className="flex items-center">
            <span className="font-sans text-[20px] font-bold tracking-tighter text-on-surface">VoiceLens</span>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-6 md:gap-8">
            <Link href="#" className="font-sans text-[13px] font-medium hover:text-primary transition-colors text-on-surface-variant">About VoiceLens</Link>
            <Link href="#" className="font-sans text-[13px] font-medium hover:text-primary transition-colors text-on-surface-variant">Products</Link>
            <Link href="#" className="font-sans text-[13px] font-medium hover:text-primary transition-colors text-on-surface-variant">Use Cases</Link>
            <Link href="#" className="font-sans text-[13px] font-medium hover:text-primary transition-colors text-on-surface-variant">Privacy</Link>
            <Link href="#" className="font-sans text-[13px] font-medium hover:text-primary transition-colors text-on-surface-variant">Terms</Link>
          </div>
        </div>

      </div>
    </footer>
  );
}
