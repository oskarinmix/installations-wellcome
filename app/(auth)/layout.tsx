import { FiberMark } from "@/components/strand";
import { strandVar } from "@/lib/fiber";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-dvh flex-col bg-background">
      {/* Twelve-strand ribbon along the top edge. */}
      <div aria-hidden className="flex h-[3px] w-full">
        {Array.from({ length: 12 }, (_, i) => (
          <span key={i} className="h-full flex-1" style={{ background: strandVar(i + 1) }} />
        ))}
      </div>
      <div className="flex items-center gap-2.5 px-6 py-5">
        <FiberMark />
        <span className="text-[13px] font-semibold tracking-[-0.01em]">Wellcomm</span>
      </div>
      <div className="flex flex-1 items-center justify-center px-4 pb-16">{children}</div>
    </div>
  );
}
