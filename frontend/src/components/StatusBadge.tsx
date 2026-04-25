import type { SessionStatus } from "../types";

const styles: Record<SessionStatus, string> = {
  uploaded:     "bg-gray-500/20 text-gray-400 border-gray-500/30",
  transcribing: "bg-blue-500/20 text-blue-400 border-blue-500/30",
  analyzing:    "bg-violet-500/20 text-violet-400 border-violet-500/30",
  completed:    "bg-green-500/20 text-green-400 border-green-500/30",
  failed:       "bg-red-500/20 text-red-400 border-red-500/30",
};

const ACTIVE = new Set(["uploaded", "transcribing", "analyzing"]);

export function StatusBadge({ status }: { status: SessionStatus }) {
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-xs font-medium border ${styles[status]}`}>
      {ACTIVE.has(status) && (
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-current opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-current" />
        </span>
      )}
      {status}
    </span>
  );
}
