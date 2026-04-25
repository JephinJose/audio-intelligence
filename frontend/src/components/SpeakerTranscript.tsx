import type { Segment } from "../types";

const SPEAKER_COLORS = [
  "bg-blue-600/20 border-blue-600/30 text-blue-100",
  "bg-violet-600/20 border-violet-600/30 text-violet-100",
  "bg-emerald-600/20 border-emerald-600/30 text-emerald-100",
  "bg-amber-600/20 border-amber-600/30 text-amber-100",
  "bg-rose-600/20 border-rose-600/30 text-rose-100",
  "bg-cyan-600/20 border-cyan-600/30 text-cyan-100",
];

const SENTIMENT_ICON: Record<string, string> = {
  positive: "😊",
  neutral: "😐",
  negative: "😟",
};

function formatTime(seconds: number) {
  const m = Math.floor(seconds / 60).toString().padStart(2, "0");
  const s = Math.floor(seconds % 60).toString().padStart(2, "0");
  return `${m}:${s}`;
}

function buildSpeakerIndex(segments: Segment[]): Map<string, number> {
  const map = new Map<string, number>();
  let idx = 0;
  for (const seg of segments) {
    if (!map.has(seg.speaker_label)) {
      map.set(seg.speaker_label, idx++);
    }
  }
  return map;
}

export function SpeakerTranscript({ segments }: { segments: Segment[] }) {
  const speakerIndex = buildSpeakerIndex(segments);

  return (
    <div className="space-y-3">
      {/* Speaker legend */}
      <div className="flex flex-wrap gap-2 pb-3 border-b border-gray-800">
        {Array.from(speakerIndex.entries()).map(([speaker, idx]) => (
          <span key={speaker} className={`px-3 py-1 rounded-full text-xs font-medium border ${SPEAKER_COLORS[idx % SPEAKER_COLORS.length]}`}>
            {speaker}
          </span>
        ))}
      </div>

      {/* Segments */}
      <div className="space-y-2">
        {segments.map((seg) => {
          const colorIdx = speakerIndex.get(seg.speaker_label) ?? 0;
          const colorClass = SPEAKER_COLORS[colorIdx % SPEAKER_COLORS.length];
          return (
            <div key={seg.id} className="flex gap-3 items-start group">
              <div className="flex-shrink-0 text-right w-14">
                <span className="text-xs text-gray-600 group-hover:text-gray-400 transition-colors font-mono">
                  {formatTime(seg.start_seconds)}
                </span>
              </div>
              <div className={`flex-1 rounded-lg border px-3 py-2 ${colorClass}`}>
                <div className="flex items-center justify-between mb-1">
                  <span className="text-xs font-semibold opacity-70">{seg.speaker_label}</span>
                  <span title={seg.sentiment} className="text-sm">
                    {SENTIMENT_ICON[seg.sentiment] ?? "😐"}
                  </span>
                </div>
                <p className="text-sm leading-relaxed">{seg.text}</p>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
