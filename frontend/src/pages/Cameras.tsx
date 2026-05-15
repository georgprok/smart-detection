import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Camera, Plus, Trash2, Settings2, Power, PowerOff, CheckCircle, XCircle, Loader2 } from "lucide-react";
import {
  listCameras, createCamera, deleteCamera, startCamera, stopCamera, testCamera,
  type Camera as CameraType, type CameraCreateData, type ConnectionTestResult,
} from "@/api/client";
import LiveBadge from "@/components/LiveBadge";

const POPULAR_CLASSES = ["person", "cat", "dog", "car", "truck", "bus", "bicycle", "motorcycle", "bird"];

const EMPTY_FORM: CameraCreateData = {
  id: "", name: "", source: "", enabled: true,
  target_classes: ["person"], ignore_classes: [],
  min_confidence: 0.35, min_motion_area: 900,
  record_seconds_after: 10, prebuffer_seconds: 3,
  rois: [],
};

export default function Cameras() {
  const navigate = useNavigate();
  const [cameras, setCameras] = useState<CameraType[]>([]);
  const [loading, setLoading] = useState(true);
  const [showDialog, setShowDialog] = useState(false);
  const [form, setForm] = useState<CameraCreateData>(EMPTY_FORM);
  const [testResult, setTestResult] = useState<ConnectionTestResult | null>(null);
  const [testing, setTesting] = useState(false);
  const [saving, setSaving] = useState(false);
  const [actionId, setActionId] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    try { setCameras(await listCameras()); } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, []);

  const handleTest = async () => {
    if (!form.source) return;
    setTesting(true);
    setTestResult(null);
    try { setTestResult(await testCamera(form.source)); } finally { setTesting(false); }
  };

  const handleCreate = async () => {
    setSaving(true);
    try {
      await createCamera(form);
      setShowDialog(false);
      setForm(EMPTY_FORM);
      setTestResult(null);
      await load();
    } finally { setSaving(false); }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("Удалить камеру? Записи событий не удаляются.")) return;
    setActionId(id);
    try { await deleteCamera(id); await load(); } finally { setActionId(null); }
  };

  const handleToggle = async (cam: CameraType) => {
    setActionId(cam.id);
    try {
      cam.is_running ? await stopCamera(cam.id) : await startCamera(cam.id);
      await load();
    } finally { setActionId(null); }
  };

  const toggleClass = (cls: string) => {
    const has = form.target_classes?.includes(cls);
    setForm((f) => ({
      ...f,
      target_classes: has
        ? (f.target_classes ?? []).filter((c) => c !== cls)
        : [...(f.target_classes ?? []), cls],
    }));
  };

  return (
    <div className="flex flex-col gap-6">
      {/* Заголовок */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <Camera className="h-5 w-5 text-primary" />
          <h1 className="text-xl font-semibold">Камеры</h1>
        </div>
        <button
          onClick={() => setShowDialog(true)}
          className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors"
        >
          <Plus className="h-4 w-4" />
          Добавить камеру
        </button>
      </div>

      {/* Список */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2].map((i) => (
            <div key={i} className="h-16 animate-pulse rounded-xl bg-card border border-border" />
          ))}
        </div>
      ) : cameras.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-16 text-center">
          <Camera className="mb-3 h-10 w-10 text-muted-foreground/30" />
          <p className="text-sm font-medium text-muted-foreground">Камер пока нет</p>
          <p className="mt-1 text-xs text-muted-foreground/60">Нажмите «Добавить камеру» чтобы начать</p>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          {cameras.map((cam) => (
            <div
              key={cam.id}
              className="flex items-center gap-4 rounded-xl border border-border bg-card px-4 py-3 transition-colors hover:border-border/80"
            >
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-sm truncate">{cam.name}</span>
                  <LiveBadge isLive={cam.is_running} />
                </div>
                <p className="text-xs text-muted-foreground truncate mt-0.5">{cam.source}</p>
              </div>

              <div className="flex flex-wrap gap-1">
                {cam.target_classes.slice(0, 3).map((cls) => (
                  <span key={cls} className="rounded-full bg-primary/10 px-2 py-0.5 text-xs text-primary">
                    {cls}
                  </span>
                ))}
              </div>

              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleToggle(cam)}
                  disabled={actionId === cam.id}
                  className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors disabled:opacity-50"
                  title={cam.is_running ? "Остановить" : "Запустить"}
                >
                  {actionId === cam.id ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : cam.is_running ? (
                    <PowerOff className="h-4 w-4" />
                  ) : (
                    <Power className="h-4 w-4" />
                  )}
                </button>
                <button
                  onClick={() => navigate(`/cameras/${cam.id}`)}
                  className="rounded-md p-2 text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
                  title="Настройки"
                >
                  <Settings2 className="h-4 w-4" />
                </button>
                <button
                  onClick={() => handleDelete(cam.id)}
                  disabled={actionId === cam.id}
                  className="rounded-md p-2 text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors disabled:opacity-50"
                  title="Удалить"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Диалог добавления */}
      {showDialog && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 backdrop-blur-sm">
          <div className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-2xl mx-4 max-h-[90vh] overflow-y-auto">
            <h2 className="text-lg font-semibold mb-5">Добавить камеру</h2>

            <div className="flex flex-col gap-4">
              {/* Основные поля */}
              <div className="grid grid-cols-2 gap-3">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-muted-foreground">ID камеры</label>
                  <input
                    className="rounded-md border border-border bg-input px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary"
                    placeholder="cam1"
                    value={form.id}
                    onChange={(e) => setForm((f) => ({ ...f, id: e.target.value }))}
                  />
                </div>
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs text-muted-foreground">Название</label>
                  <input
                    className="rounded-md border border-border bg-input px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary"
                    placeholder="Вход в офис"
                    value={form.name}
                    onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                  />
                </div>
              </div>

              {/* Источник + тест */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-muted-foreground">Источник (RTSP URL или 0 для вебки)</label>
                <div className="flex gap-2">
                  <input
                    className="flex-1 rounded-md border border-border bg-input px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary"
                    placeholder="rtsp://admin:pass@192.168.1.100/stream"
                    value={form.source}
                    onChange={(e) => { setForm((f) => ({ ...f, source: e.target.value })); setTestResult(null); }}
                  />
                  <button
                    onClick={handleTest}
                    disabled={!form.source || testing}
                    className="flex items-center gap-1.5 rounded-md border border-border px-3 py-2 text-sm hover:bg-accent transition-colors disabled:opacity-50"
                  >
                    {testing ? <Loader2 className="h-4 w-4 animate-spin" /> : "Проверить"}
                  </button>
                </div>

                {/* Результат теста */}
                {testResult && (
                  <div className={`rounded-lg p-3 text-sm flex gap-2 ${
                    testResult.success ? "bg-green-500/10 text-green-400" : "bg-destructive/10 text-destructive"
                  }`}>
                    {testResult.success ? <CheckCircle className="h-4 w-4 mt-0.5 shrink-0" /> : <XCircle className="h-4 w-4 mt-0.5 shrink-0" />}
                    <div>
                      {testResult.success ? "Подключение успешно" : testResult.error}
                      {testResult.snapshot_b64 && (
                        <img
                          src={`data:image/jpeg;base64,${testResult.snapshot_b64}`}
                          className="mt-2 rounded-md w-full object-cover max-h-40"
                          alt="snapshot"
                        />
                      )}
                    </div>
                  </div>
                )}
              </div>

              {/* Классы */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs text-muted-foreground">Отслеживаемые объекты</label>
                <div className="flex flex-wrap gap-2">
                  {POPULAR_CLASSES.map((cls) => (
                    <button
                      key={cls}
                      onClick={() => toggleClass(cls)}
                      className={`rounded-full px-3 py-1 text-xs transition-colors ${
                        form.target_classes?.includes(cls)
                          ? "bg-primary text-primary-foreground"
                          : "border border-border text-muted-foreground hover:border-primary/50"
                      }`}
                    >
                      {cls}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Кнопки */}
            <div className="flex justify-end gap-2 mt-6">
              <button
                onClick={() => { setShowDialog(false); setForm(EMPTY_FORM); setTestResult(null); }}
                className="rounded-lg px-4 py-2 text-sm text-muted-foreground hover:bg-accent transition-colors"
              >
                Отмена
              </button>
              <button
                onClick={handleCreate}
                disabled={!form.id || !form.name || !form.source || saving}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
              >
                {saving && <Loader2 className="h-4 w-4 animate-spin" />}
                Добавить
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
