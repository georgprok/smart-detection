import { useEffect, useState } from "react";
import { LayoutDashboard, RefreshCw } from "lucide-react";
import { listCameras, type Camera } from "@/api/client";
import CameraCard from "@/components/CameraCard";

export default function Dashboard() {
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listCameras();
      setCameras(data);
    } catch {
      setError("Не удалось загрузить список камер");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
    // Обновляем статус камер каждые 10 секунд
    const interval = setInterval(load, 10_000);
    return () => clearInterval(interval);
  }, []);

  return (
    <div className="flex flex-col gap-6">
      {/* Заголовок */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2.5">
          <LayoutDashboard className="h-5 w-5 text-primary" />
          <h1 className="text-xl font-semibold text-foreground">Мониторинг</h1>
          {cameras.length > 0 && (
            <span className="text-sm text-muted-foreground">
              {cameras.filter((c) => c.is_running).length}/{cameras.length} онлайн
            </span>
          )}
        </div>
        <button
          onClick={load}
          className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-sm text-muted-foreground hover:bg-accent hover:text-foreground transition-colors"
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Обновить
        </button>
      </div>

      {/* Состояния */}
      {loading && cameras.length === 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="aspect-video animate-pulse rounded-xl bg-card border border-border"
            />
          ))}
        </div>
      )}

      {error && (
        <div className="rounded-lg border border-destructive/30 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      {!loading && !error && cameras.length === 0 && (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-20 text-center">
          <LayoutDashboard className="mb-3 h-10 w-10 text-muted-foreground/30" />
          <p className="text-sm font-medium text-muted-foreground">Камеры не добавлены</p>
          <p className="mt-1 text-xs text-muted-foreground/60">
            Перейдите в раздел «Камеры» чтобы добавить первую камеру
          </p>
        </div>
      )}

      {cameras.length > 0 && (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {cameras.map((cam) => (
            <CameraCard key={cam.id} camera={cam} />
          ))}
        </div>
      )}
    </div>
  );
}
