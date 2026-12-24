export default function PageSkeleton() {
  return (
    <div className="min-h-screen bg-[#F5F1E9] overflow-hidden animate-pulse">
      <div className="w-full h-20 bg-[#F5F1E9] border-b border-[#D9D3C8] flex items-center px-6 md:px-12 gap-8">
        <div className="w-32 h-5 rounded-lg bg-[#E9E3D9]" />
        <div className="hidden md:flex gap-6 flex-1">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="w-16 h-3 rounded bg-[#E9E3D9]" />
          ))}
        </div>
        <div className="w-28 h-8 rounded-full bg-[#7C3AED]/20 ml-auto" />
      </div>

      <div className="px-6 md:px-12 pt-24 pb-20 max-w-4xl mx-auto flex flex-col items-center gap-6">
        <div className="w-40 h-6 rounded-full bg-[#E9E3D9]" />
        <div className="w-full max-w-2xl h-12 rounded-xl bg-[#E9E3D9]" />
        <div className="w-4/5 h-8 rounded-xl bg-[#E9E3D9]" />
        <div className="w-3/4 h-4 rounded-lg bg-[#E9E3D9]" />
      </div>
    </div>
  );
}
