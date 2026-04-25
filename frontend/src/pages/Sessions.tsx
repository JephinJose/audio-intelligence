import { formatDistanceToNow } from "date-fns";
import { Loader2, Trash2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { AudioUpload } from "../components/AudioUpload";
import { StatusBadge } from "../components/StatusBadge";
import { useDeleteSession, useSessions } from "../hooks/useSessions";

const SENTIMENT_ICON: Record<string, string> = { positive: "😊", neutral: "😐", negative: "😟", mixed: "🤔" };

function formatSize(bytes: number) {
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(0)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatDuration(secs: number | null) {
  if (!secs) return "—";
  const m = Math.floor(secs / 60);
  const s = Math.floor(secs % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function Sessions() {
  const { data: sessions, isLoading } = useSessions();
  const { mutate: deleteSession } = useDeleteSession();
  const navigate = useNavigate();

  return (
    <div className="p-8 space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-gray-100">Audio Sessions</h1>
        <p className="text-gray-400 text-sm mt-1">Upload audio to transcribe, diarize, and analyze meetings</p>
      </div>

      <AudioUpload />

      <div className="rounded-xl border border-gray-800 bg-gray-900 overflow-hidden">
        {isLoading ? (
          <div className="flex items-center justify-center py-16 text-gray-500">
            <Loader2 size={20} className="animate-spin mr-2" /> Loading…
          </div>
        ) : !sessions?.length ? (
          <div className="text-center py-16 text-gray-500">No sessions yet — upload an audio file above</div>
        ) : (
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-gray-800 text-gray-500 text-xs uppercase tracking-wide">
                <th className="text-left px-5 py-3">File</th>
                <th className="text-left px-4 py-3">Status</th>
                <th className="text-left px-4 py-3">Duration</th>
                <th className="text-left px-4 py-3">Speakers</th>
                <th className="text-left px-4 py-3">Sentiment</th>
                <th className="text-left px-4 py-3">Uploaded</th>
                <th className="px-4 py-3" />
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {sessions.map((s) => (
                <tr
                  key={s.id}
                  onClick={() => navigate(`/sessions/${s.id}`)}
                  className="hover:bg-gray-800/50 transition-colors cursor-pointer"
                >
                  <td className="px-5 py-3.5">
                    <p className="text-gray-200 font-medium truncate max-w-xs">{s.original_filename}</p>
                    <p className="text-gray-500 text-xs mt-0.5">{formatSize(s.file_size_bytes)}</p>
                  </td>
                  <td className="px-4 py-3.5"><StatusBadge status={s.status} /></td>
                  <td className="px-4 py-3.5 text-gray-400">{formatDuration(s.duration_seconds)}</td>
                  <td className="px-4 py-3.5 text-gray-400">{s.num_speakers}</td>
                  <td className="px-4 py-3.5 text-xl">
                    {s.overall_sentiment ? SENTIMENT_ICON[s.overall_sentiment] ?? "—" : "—"}
                  </td>
                  <td className="px-4 py-3.5 text-gray-500 text-xs whitespace-nowrap">
                    {formatDistanceToNow(new Date(s.created_at), { addSuffix: true })}
                  </td>
                  <td className="px-4 py-3.5">
                    <button
                      onClick={(e) => { e.stopPropagation(); deleteSession(s.id); }}
                      className="text-gray-600 hover:text-red-400 transition-colors"
                    >
                      <Trash2 size={15} />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
