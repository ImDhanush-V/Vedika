export function ProductSkeletonGrid({ count = 6 }: { count?: number }) {
    return (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-4 sm:gap-6" aria-busy="true">
            {Array.from({ length: count }).map((_, idx) => (
                <div
                    key={idx}
                    className="overflow-hidden rounded-2xl border border-[#E8DCC8] dark:border-gray-800 bg-white dark:bg-[#1A1715] animate-pulse"
                >
                    <div className="aspect-square w-full bg-[#F5ECE0] dark:bg-gray-800" />
                    <div className="space-y-2.5 p-4">
                        <div className="h-3 w-1/3 rounded bg-[#E8DCC8] dark:bg-gray-700" />
                        <div className="h-4 w-3/4 rounded bg-[#E8DCC8] dark:bg-gray-700" />
                        <div className="flex items-center justify-between pt-2">
                            <div className="h-5 w-16 rounded bg-[#E8DCC8] dark:bg-gray-700" />
                            <div className="h-8 w-8 rounded-full bg-[#E8DCC8] dark:bg-gray-700" />
                        </div>
                    </div>
                </div>
            ))}
        </div>
    );
}
