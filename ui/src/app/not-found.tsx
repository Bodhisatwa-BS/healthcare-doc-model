import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex flex-col items-center py-24 text-center">
      <div className="text-[12px] font-semibold tracking-wide text-brand-500 uppercase">404</div>
      <h1 className="mt-2 text-2xl font-semibold text-ink">This screen doesn&apos;t exist</h1>
      <p className="mt-2 max-w-md text-[14px] text-ink-2">The dummy UI has 11 screens. Use the sidebar, or start from the overview.</p>
      <Link href="/" className="mt-6 inline-flex h-9 items-center rounded-lg bg-brand-500 px-4 text-sm font-medium text-white hover:bg-brand-600">
        Back to the overview
      </Link>
    </div>
  );
}
