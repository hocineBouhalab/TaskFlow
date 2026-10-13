export default function WorkspaceSkeleton() {
  return (
    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
      {[1, 2, 3].map((i) => (
        <div
          key={i}
          className="rounded-2xl bg-[#0e111a]/60 border border-white/[0.06] p-6 space-y-4 animate-pulse"
        >
          <div className="flex items-center justify-between">
            <div className="h-5 w-32 bg-white/10 rounded-md" />
            <div className="h-5 w-16 bg-white/10 rounded-full" />
          </div>
          <div className="space-y-2">
            <div className="h-3.5 w-full bg-white/5 rounded" />
            <div className="h-3.5 w-2/3 bg-white/5 rounded" />
          </div>
          <div className="pt-4 border-t border-white/[0.06] flex items-center justify-between">
            <div className="flex gap-4">
              <div className="h-4 w-14 bg-white/10 rounded" />
              <div className="h-4 w-14 bg-white/10 rounded" />
            </div>
            <div className="h-8 w-20 bg-white/10 rounded-lg" />
          </div>
        </div>
      ))}
    </div>
  );
}
