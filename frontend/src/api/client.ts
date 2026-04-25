import axios from "axios";

export const api = axios.create({ baseURL: "/api/v1" });

export const sessionsApi = {
  list: () => api.get("/sessions").then((r) => r.data),
  get: (id: number) => api.get(`/sessions/${id}`).then((r) => r.data),
  upload: (file: File) => {
    const form = new FormData();
    form.append("file", file);
    return api.post("/sessions/upload", form, {
      headers: { "Content-Type": "multipart/form-data" },
    }).then((r) => r.data);
  },
  delete: (id: number) => api.delete(`/sessions/${id}`),
};
