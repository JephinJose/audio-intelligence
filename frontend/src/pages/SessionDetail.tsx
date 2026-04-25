import { formatDistanceToNow } from "date-fns";
import { ArrowLeft, Copy, Loader2 } from "lucide-react";
import { useState } from "react";
import { Link, useParams } from "react-router-dom";
import { StatusBadge } from "../components/StatusBadge";
import { SpeakerTranscript } from "../components/SpeakerTranscript";
import { useSession } from "../hooks/useSessions";

type Tab = "transcript" | "analysis" | "email";

const SENTIMENT_STYLES: Record<string, string> = {
  positive: "bg-green-500/20 text-green-400 border-green-500/30",
  neutral:  "bg-gray-500/20 text-gray-400 border-gray-500/30",
  negative: "bg-red-500/20 text-red-400 border-red-500/30",
  mixed:    "bg-amber-500/20 text-amber-400 border-amber-500/30",
};

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      onClick={() => { navigator.clipboard.writeText(text); setCopied(true); setTimeout(() => setCopied(false), 2000); }}
      className="flex items-center gap-1.5 text-xs text-gray-400 hover:text-gray-200 px-2.5 py-1 rounded border border-gray-700 hover:border-gray-500 transition-colors"
    >
      <Copy size={12} /> {copied ? "Copied!" : "Copy"}
    </button>
  );
}

function formatDuration(secs: number | null) {
  if (!secs) return "—";
  const m = Math.floor(secs / 60), s = Math.floor(secs % 60);
  return m > 0 ? `${m}m ${s}s` : `${s}s`;
}

export function SessionDetail() {
  const { id } = useParams<{ id: string }>();
  const { data: session, isLoading } = useSession(Number(id));
  const [tab, setTab] = useState<Tab>("transcript");

  if (isLoading) return (
    <div className="flex items-center justify-center h-full text-gray-500">
      <Loader2 size={24} className="animate-spin mr-2" /> Loading…
    </div>
  );
  if (!session) return <div className="p-8 text-gray-400">Session not found.</div>;

  const isActive = ["uploaded", "transcribing", "analyzing"].includes(session.status);
  const tabs: Array<{ id: Tab; label: string }> = [
    { id: "transcript", label: "Transcript" },
    { id: "analysis", label: "Summary & Analysis" },
    { id: "email", label: "Email Draft" },
  ];

  return (
    <div className="p-8 space-y-6 max-w-5xl">
      <Link to="/" className="flex items-center gap-2 text-sm text-gray-400 hover:text-gray-200 w-fit">
        <ArrowLeft size={14} /> Back
      </Link>

      {/* Header */}
      <div className="rounded-xl border border-gray-800 bg-gray-900 p-6">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h1 className="text-xl font-bold text-gray-100 mb-2">{session.original_filename}</h1>
            <div className="flex flex-wrap items-center gap-3">
              <StatusBadge status={session.status} />
              {session.overall_sentiment && (
                <span className={`px-2.5 py-0.5 rounded-full text-xs font-medium border ${SENTIMENT_STYLES[session.overall_sentiment]}`}>
                  {session.overall_sentiment}
                </span>
              )}
              {session.language && (
                <span className="text-xs text-gray-500 uppercase font-mono bg-gray-800 px-2 py-0.5 rounded">
                  {session.language}
                </span>
              )}
            </div>
          </div>
        </div>
        <div className="mt-4 flex flex-wrap gap-6 text-xs text-gray-500">
          <span>Duration: <span className="text-gray-300">{formatDuration(session.duration_seconds)}</span></span>
          <span>Speakers: <span className="text-gray-300">{session.num_speakers}</span></span>
          <span>Diarization: <span className="text-gray-300">{session.diarization_method}</span></span>
          <span>Segments: <span className="text-gray-300">{session.segments.length}</span></span>
          <span>Uploaded {formatDistanceToNow(new Date(session.created_at), { addSuffix: true })}</span>
        </div>
        {session.error_message && (
          <div className="mt-4 rounded-lg bg-red-500/10 border border-red-500/30 p-3 text-sm text-red-400">
            {session.error_message}
          </div>
        )}
      </div>

      {/* Tabs */}
      <div className="border-b border-gray-800">
        <div className="flex">
          {tabs.map(({ id: tid, label }) => (
            <button
              key={tid}
              onClick={() => setTab(tid)}
              className={`px-4 py-2.5 text-sm font-medium border-b-2 transition-colors ${
                tab === tid ? "border-violet-500 text-violet-400" : "border-transparent text-gray-400 hover:text-gray-200"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Content */}
      {isActive ? (
        <div className="flex flex-col items-center justify-center py-16 text-gray-500 gap-3">
          <Loader2 size={28} className="animate-spin text-violet-400" />
          <p>Processing audio — <span className="font-medium text-gray-300">{session.status}</span>…</p>
          <p className="text-xs text-gray-600">This may take a few minutes depending on audio length</p>
        </div>
      ) : (
        <>
          {tab === "transcript" && (
            <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
              {session.segments.length > 0 ? (
                <SpeakerTranscript segments={session.segments} />
              ) : (
                <p className="text-gray-500 text-center py-8">No transcript available.</p>
              )}
            </div>
          )}

          {tab === "analysis" && (
            <div className="space-y-4">
              {session.summary && (
                <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-2">Summary</h3>
                  <p className="text-gray-200 leading-relaxed">{session.summary}</p>
                </div>
              )}
              <div className="grid grid-cols-2 gap-4">
                {session.action_items.length > 0 && (
                  <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
                    <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">Action Items</h3>
                    <ul className="space-y-2">
                      {session.action_items.map((item, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                          <span className="mt-0.5 flex-shrink-0 h-4 w-4 rounded border border-gray-600" />
                          {item}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
                {session.decisions.length > 0 && (
                  <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
                    <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">Decisions</h3>
                    <ul className="space-y-2">
                      {session.decisions.map((d, i) => (
                        <li key={i} className="flex items-start gap-2 text-sm text-gray-300">
                          <span className="text-violet-400 font-bold mt-0.5">✓</span>
                          {d}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
              {session.topics.length > 0 && (
                <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
                  <h3 className="text-sm font-semibold text-gray-400 uppercase tracking-wide mb-3">Topics</h3>
                  <div className="flex flex-wrap gap-2">
                    {session.topics.map((t, i) => (
                      <span key={i} className="px-3 py-1 rounded-full text-xs font-medium bg-violet-500/10 text-violet-300 border border-violet-500/20">
                        {t}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {tab === "email" && (
            <div className="rounded-xl border border-gray-800 bg-gray-900 p-5">
              {session.follow_up_email ? (
                <>
                  <div className="flex justify-end mb-4">
                    <CopyButton text={session.follow_up_email} />
                  </div>
                  <pre className="text-sm text-gray-200 whitespace-pre-wrap leading-relaxed font-sans">
                    {session.follow_up_email}
                  </pre>
                </>
              ) : (
                <p className="text-gray-500 text-center py-8">Email draft not available.</p>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
