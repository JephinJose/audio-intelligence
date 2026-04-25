import { Upload } from "lucide-react";
import { useCallback, useRef, useState } from "react";
import { useUpload } from "../hooks/useSessions";

const ACCEPTED = ".mp3,.wav,.m4a,.ogg,.flac,.webm,.mp4";

export function AudioUpload() {
  const { mutate: upload, isPending } = useUpload();
  const [dragging, setDragging] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFile = useCallback(
    (file: File) => { upload(file); },
    [upload]
  );

  const onDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files[0];
    if (file) handleFile(file);
  };

  return (
    <div
      onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
      onDragLeave={() => setDragging(false)}
      onDrop={onDrop}
      onClick={() => inputRef.current?.click()}
      className={`border-2 border-dashed rounded-xl p-10 text-center cursor-pointer transition-colors ${
        dragging
          ? "border-violet-500 bg-violet-500/10"
          : "border-gray-700 hover:border-gray-500 hover:bg-gray-800/30"
      } ${isPending ? "opacity-60 pointer-events-none" : ""}`}
    >
      <input
        ref={inputRef}
        type="file"
        accept={ACCEPTED}
        className="hidden"
        onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFile(f); }}
      />
      <Upload size={32} className="mx-auto mb-3 text-gray-500" />
      {isPending ? (
        <p className="text-gray-300 font-medium">Uploading…</p>
      ) : (
        <>
          <p className="text-gray-300 font-medium">Drop audio file or click to browse</p>
          <p className="text-gray-500 text-sm mt-1">MP3 · WAV · M4A · OGG · FLAC · WebM · MP4</p>
        </>
      )}
    </div>
  );
}
