import axios from "axios";

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? "http://localhost:8000",
});

// ─── Типы ─────────────────────────────────────────────────

export interface ROI {
  x: number;
  y: number;
  w: number;
  h: number;
}

export interface Camera {
  id: string;
  name: string;
  source: string;
  enabled: boolean;
  target_classes: string[];
  ignore_classes: string[];
  min_confidence: number;
  min_motion_area: number;
  record_seconds_after: number;
  prebuffer_seconds: number;
  rois: [number, number, number, number][];   // [x, y, w, h][]
  created_at: string;
  updated_at: string;
  is_running: boolean;
}

export interface CameraCreateData {
  id: string;
  name: string;
  source: string;
  enabled?: boolean;
  target_classes?: string[];
  ignore_classes?: string[];
  min_confidence?: number;
  min_motion_area?: number;
  record_seconds_after?: number;
  prebuffer_seconds?: number;
  rois?: [number, number, number, number][];
}

export interface CameraUpdateData {
  name?: string;
  source?: string;
  enabled?: boolean;
  target_classes?: string[];
  ignore_classes?: string[];
  min_confidence?: number;
  min_motion_area?: number;
  record_seconds_after?: number;
  prebuffer_seconds?: number;
  rois?: [number, number, number, number][];
}

export interface Event {
  id: number;
  camera_id: string;
  started_at: string;
  ended_at: string | null;
  duration_seconds: number | null;
  classes: string[];
  video_path: string | null;
  thumbnail_path: string | null;
  created_at: string;
}

export interface ConnectionTestResult {
  success: boolean;
  error?: string;
  snapshot_b64?: string;
}

export interface EventsFilter {
  camera_id?: string;
  from?: string;
  to?: string;
  class?: string;
  limit?: number;
  offset?: number;
}

// ─── Камеры ───────────────────────────────────────────────

export const listCameras = () =>
  api.get<Camera[]>("/api/cameras").then((r: { data: Camera[] }) => r.data);

export const getCamera = (id: string) =>
  api.get<Camera>(`/api/cameras/${id}`).then((r: { data: Camera }) => r.data);

export const createCamera = (data: CameraCreateData) =>
  api.post<Camera>("/api/cameras", data).then((r: { data: Camera }) => r.data);

export const updateCamera = (id: string, data: CameraUpdateData) =>
  api.put<Camera>(`/api/cameras/${id}`, data).then((r: { data: Camera }) => r.data);

export const deleteCamera = (id: string) =>
  api.delete(`/api/cameras/${id}`);

export const testCamera = (source: string) =>
  api
    .post<ConnectionTestResult>("/api/cameras/test", { source })
    .then((r: { data: ConnectionTestResult }) => r.data);

export const startCamera = (id: string) =>
  api.post<Camera>(`/api/cameras/${id}/start`).then((r: { data: Camera }) => r.data);

export const stopCamera = (id: string) =>
  api.post<Camera>(`/api/cameras/${id}/stop`).then((r: { data: Camera }) => r.data);

// ─── События ──────────────────────────────────────────────

export const listEvents = (filter: EventsFilter = {}) =>
  api.get<Event[]>("/api/events", { params: filter }).then((r: { data: Event[] }) => r.data);

export const getEvent = (id: number) =>
  api.get<Event>(`/api/events/${id}`).then((r: { data: Event }) => r.data);

export const deleteEvent = (id: number) =>
  api.delete(`/api/events/${id}`);

export const eventVideoUrl = (id: number) =>
  `/api/events/${id}/video`;

export const eventThumbnailUrl = (id: number) =>
  `/api/events/${id}/thumbnail`;

// ─── Стримы ───────────────────────────────────────────────

export const cameraStreamUrl = (id: string) =>
  `/api/cameras/${id}/stream.mjpg`;

export const cameraSnapshotUrl = (id: string) =>
  `/api/cameras/${id}/snapshot.jpg`;

export default api;
