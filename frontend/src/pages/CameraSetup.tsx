import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import { ArrowLeft, Save, Loader2, Settings2 } from "lucide-react";
import { getCamera, updateCamera, cameraStreamUrl, type Camera, type CameraUpdateData } from "@/api/client";
import ROIEditor, { type ROITuple } from "@/components/ROIEditor";
import { toast } from "sonner";

const CLASSES = ["person", "cat", "dog", "car", "truck", "bus", "bicycle", "motorcycle", "bird"];

export default function CameraSetup() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  const [camera, setCamera] = useState<Camera | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // Локальное состояние формы
  const [rois, setRois] = useState<ROITuple[]>([]);
  const [targetClasses, setTargetClasses] = useState<string[]>([]);
  const [confidence, setConfidence] = useState(0.35);
  const [recordAfter, setRecordAfter] = useState(10);
  const [prebuffer, setPrebuffer] = useState(3);

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    getCamera(id)
      .then((cam) => {
        setCamera(cam);
        setRois((cam.rois ?? []) as ROITuple[]);
        setTargetClasses(cam.target_classes ?? []);
        setConfidence(cam.min_confidence ?? 0.35);
        setRecordAfter(cam.record_seconds_after ?? 10);
        setPrebuffer(cam.prebuffer_seconds ?? 3);
      })
      .catch(() => navigate("/cameras"))
      .finally(() => setLoading(false));
  }, [id, navigate]);

  const handleSave = async () => {
    if (!camera) return;
    setSaving(true);
    try {
      const data: CameraUpdateData = {
        rois,
        target_classes: targetClasses,
        min_confidence: confidence,
        record_seconds_after: recordAfter,
        prebuffer_seconds: prebuffer,
      };
      await updateCamera(camera.id, data);
      toast.success("Конфигурация сохранена");
    } catch {
      toast.error("Не удалось сохранить");
    } finally {
      setSaving(false);
    }
  };

  const toggleClass = (cls: string) => {
    setTargetClasses((prev) =>
      prev.includes(cls) ? prev.filter((c) => c !== cls) : [...prev, cls]
    );
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!camera) return null;

  return (
    <div className="flex flex-col gap-6">
      {/* Заголовок */}
      <div className="flex items-center gap-3">
        <button
          onClick={() => navigate("/cameras")}
          className="rounded-md p-1.5 text-muted-foreground hover:bg-accent transition-colors"
        >
          <ArrowLeft className="h-4 w-4" />
        </button>
        <Settings2 className="h-5 w-5 text-primary" />
        <div>
          <h1 className="text-xl font-semibold">{camera.name}</h1>
          <p className="text-xs text-muted-foreground">{camera.source}</p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* ── ROI редактор (центр, 2/3 ширины) ── */}
        <div className="lg:col-span-2 flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-foreground">Зоны отслеживания</h2>
            <div className="flex gap-2">
              <button
                onClick={() => setRois([])}
                disabled={rois.length === 0}
                className="text-xs text-muted-foreground hover:text-foreground disabled:opacity-40 transition-colors"
              >
                Очистить
              </button>
              <button
                onClick={() => setRois([[0, 0, 1, 1]])}
                className="text-xs text-muted-foreground hover:text-foreground transition-colors"
              >
                Весь кадр
              </button>
            </div>
          </div>

          <ROIEditor
            imageUrl={camera.is_running ? cameraStreamUrl(camera.id) : ""}
            initialRois={rois}
            onChange={setRois}
          />

          {rois.length === 0 && (
            <p className="text-xs text-muted-foreground">
              Без зон — отслеживается весь кадр
            </p>
          )}
        </div>

        {/* ── Настройки (правая колонка) ── */}
        <div className="flex flex-col gap-5">

          {/* Классы */}
          <div className="rounded-xl border border-border bg-card p-4 flex flex-col gap-3">
            <h3 className="text-sm font-medium">Отслеживаемые объекты</h3>
            <div className="flex flex-wrap gap-2">
              {CLASSES.map((cls) => (
                <button
                  key={cls}
                  onClick={() => toggleClass(cls)}
                  className={`rounded-full px-3 py-1 text-xs transition-colors ${
                    targetClasses.includes(cls)
                      ? "bg-primary text-primary-foreground"
                      : "border border-border text-muted-foreground hover:border-primary/50"
                  }`}
                >
                  {cls}
                </button>
              ))}
            </div>
          </div>

          {/* Порог уверенности */}
          <div className="rounded-xl border border-border bg-card p-4 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-medium">Порог уверенности</h3>
              <span className="text-sm font-mono text-primary">{Math.round(confidence * 100)}%</span>
            </div>
            <input
              type="range"
              min={20} max={95} step={1}
              value={Math.round(confidence * 100)}
              onChange={(e) => setConfidence(Number(e.target.value) / 100)}
              className="w-full accent-primary"
            />
            <div className="flex justify-between text-xs text-muted-foreground">
              <span>20% (чувствительнее)</span>
              <span>95% (точнее)</span>
            </div>
          </div>

          {/* Параметры записи */}
          <div className="rounded-xl border border-border bg-card p-4 flex flex-col gap-4">
            <h3 className="text-sm font-medium">Параметры записи</h3>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-muted-foreground">Запись после события (сек)</label>
              <input
                type="number"
                min={1} max={120}
                value={recordAfter}
                onChange={(e) => setRecordAfter(Number(e.target.value))}
                className="rounded-md border border-border bg-input px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary w-full"
              />
            </div>

            <div className="flex flex-col gap-1.5">
              <label className="text-xs text-muted-foreground">Pre-buffer (сек до события)</label>
              <input
                type="number"
                min={0} max={30}
                value={prebuffer}
                onChange={(e) => setPrebuffer(Number(e.target.value))}
                className="rounded-md border border-border bg-input px-3 py-2 text-sm outline-none focus:ring-1 focus:ring-primary w-full"
              />
            </div>
          </div>

          {/* Сохранить */}
          <button
            onClick={handleSave}
            disabled={saving}
            className="flex items-center justify-center gap-2 rounded-xl bg-primary py-2.5 text-sm font-medium text-primary-foreground hover:bg-primary/90 transition-colors disabled:opacity-50"
          >
            {saving ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
            Сохранить конфигурацию
          </button>
        </div>
      </div>
    </div>
  );
}
