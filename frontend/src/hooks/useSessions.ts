import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { sessionsApi } from "../api/client";
import type { SessionDetail, SessionSummary } from "../types";

const ACTIVE_STATUSES = new Set(["uploaded", "transcribing", "analyzing"]);

export function useSessions() {
  return useQuery<SessionSummary[]>({
    queryKey: ["sessions"],
    queryFn: sessionsApi.list,
    refetchInterval: (query) =>
      query.state.data?.some((s: SessionSummary) => ACTIVE_STATUSES.has(s.status))
        ? 3000
        : false,
  });
}

export function useSession(id: number) {
  return useQuery<SessionDetail>({
    queryKey: ["session", id],
    queryFn: () => sessionsApi.get(id),
    refetchInterval: (query) =>
      ACTIVE_STATUSES.has(query.state.data?.status ?? "") ? 3000 : false,
  });
}

export function useUpload() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (file: File) => sessionsApi.upload(file),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sessions"] }),
  });
}

export function useDeleteSession() {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: (id: number) => sessionsApi.delete(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ["sessions"] }),
  });
}
