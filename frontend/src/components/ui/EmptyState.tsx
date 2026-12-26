import type { LucideIcon } from 'lucide-react';
import { Inbox } from 'lucide-react';

interface EmptyStateProps {
    icon?: LucideIcon;
    title: string;
    description: string;
    actionLabel?: string;
    onAction?: () => void;
}

export function EmptyState({
    icon: Icon = Inbox,
    title,
    description,
    actionLabel,
    onAction,
}: EmptyStateProps) {
    return (
        <div className="flex flex-col items-center justify-center rounded-2xl border border-dashed border-[#C69745]/40 bg-white/80 dark:bg-[#1A1715]/70 px-6 py-14 text-center">
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#FAF5EE] dark:bg-gray-800 text-[#C69745]">
                <Icon className="h-6 w-6" />
            </div>
            <h3 className="text-base font-semibold text-[#191614] dark:text-[#FAF5EE]">{title}</h3>
            <p className="mt-1.5 max-w-sm text-sm text-[#6B5B4E] dark:text-white/60">{description}</p>
            {actionLabel && onAction && (
                <button
                    type="button"
                    onClick={onAction}
                    className="mt-5 rounded-full bg-[#191614] px-5 py-2.5 text-xs font-semibold tracking-wide text-[#FAF5EE] transition-colors hover:bg-[#87322A]"
                >
                    {actionLabel}
                </button>
            )}
        </div>
    );
}
