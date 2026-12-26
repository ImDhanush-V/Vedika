import { AlertTriangle, RefreshCw } from 'lucide-react';

interface ErrorStateProps {
    title?: string;
    message: string;
    onRetry?: () => void;
    compact?: boolean;
}

export function ErrorState({
    title = 'Something went wrong',
    message,
    onRetry,
    compact = false,
}: ErrorStateProps) {
    if (compact) {
        return (
            <div
                role="alert"
                className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-3 rounded-xl border border-[#87322A]/25 bg-[#87322A]/5 dark:bg-[#87322A]/15 px-4 py-3 text-sm text-[#5A1E18] dark:text-[#F6D5D1]"
            >
                <div className="flex items-center gap-2.5">
                    <AlertTriangle className="h-4 w-4 shrink-0 text-[#87322A] dark:text-[#F2A69E]" />
                    <span>{message}</span>
                </div>
                {onRetry && (
                    <button
                        type="button"
                        onClick={onRetry}
                        className="inline-flex items-center justify-center gap-1.5 self-start sm:self-auto rounded-lg border border-[#87322A]/30 bg-white dark:bg-[#1E1A18] px-3 py-1.5 text-xs font-semibold text-[#87322A] dark:text-[#F6D5D1] transition-all duration-150 hover:bg-[#87322A] hover:text-white active:scale-[0.98]"
                    >
                        <RefreshCw className="h-3.5 w-3.5" />
                        Retry
                    </button>
                )}
            </div>
        );
    }

    return (
        <div
            role="alert"
            className="flex flex-col items-center justify-center rounded-2xl border border-[#87322A]/20 bg-white/90 dark:bg-[#1A1715]/80 px-6 py-12 text-center"
        >
            <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-[#87322A]/10 text-[#87322A] dark:text-[#F2A69E]">
                <AlertTriangle className="h-6 w-6" />
            </div>
            <h3 className="text-lg font-semibold text-[#191614] dark:text-[#FAF5EE]">{title}</h3>
            <p className="mt-1.5 max-w-md text-sm text-[#5C4E42] dark:text-white/70">{message}</p>
            {onRetry && (
                <button
                    type="button"
                    onClick={onRetry}
                    className="mt-5 inline-flex items-center gap-2 rounded-full bg-[#87322A] px-5 py-2.5 text-xs font-semibold tracking-wide text-white shadow-sm transition-all duration-150 hover:bg-[#72251F] active:scale-[0.98]"
                >
                    <RefreshCw className="h-3.5 w-3.5" />
                    Try Again
                </button>
            )}
        </div>
    );
}
