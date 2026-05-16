import { Settings, Info } from "lucide-react";

export default function SettingsPage() {
  return (
    <div className="flex flex-col gap-6 max-w-2xl">
      <div className="flex items-center gap-2.5">
        <Settings className="h-5 w-5 text-primary" />
        <h1 className="text-xl font-semibold">Настройки</h1>
      </div>

      {/* О системе */}
      <div className="rounded-xl border border-border bg-card p-5 flex flex-col gap-4">
        <h2 className="text-sm font-medium flex items-center gap-2">
          <Info className="h-4 w-4 text-primary" />
          О системе
        </h2>
        <div className="grid grid-cols-2 gap-x-8 gap-y-2 text-sm">
          {[
            ["Версия", "1.0.0 MVP"],
            ["Модель детекции", "YOLO26s"],
            ["Трекер", "ByteTrack"],
            ["Транспорт превью", "MJPEG"],
            ["База данных", "SQLite"],
            ["Бэкенд", "FastAPI + Python"],
          ].map(([label, value]) => (
            <div key={label} className="contents">
              <span className="text-muted-foreground">{label}</span>
              <span className="font-mono text-xs text-foreground">{value}</span>
            </div>
          ))}
        </div>
      </div>

      {/* Пути */}
      <div className="rounded-xl border border-border bg-card p-5 flex flex-col gap-3">
        <h2 className="text-sm font-medium">Конфигурация сервера</h2>
        <p className="text-xs text-muted-foreground">
          Для изменения путей к записям, модели и базе данных отредактируйте{" "}
          <code className="rounded bg-muted px-1 py-0.5 font-mono">backend/config.yaml</code>{" "}
          и перезапустите сервер.
        </p>
        <div className="rounded-md border border-border bg-muted/30 p-3 font-mono text-xs text-muted-foreground space-y-1">
          <div>model: yolo11s.pt</div>
          <div>output_dir: records/</div>
          <div>db_path: app.db</div>
          <div>host: 0.0.0.0 | port: 8000</div>
        </div>
      </div>

      {/* Быстрый старт */}
      <div className="rounded-xl border border-border bg-card p-5 flex flex-col gap-3">
        <h2 className="text-sm font-medium">Быстрый старт</h2>
        <div className="space-y-2 text-xs text-muted-foreground">
          <p>1. Перейдите в <strong className="text-foreground">Камеры</strong> → добавьте камеру (RTSP или вебка).</p>
          <p>2. Нажмите на камеру → откроется экран настройки.</p>
          <p>3. Нарисуйте <strong className="text-foreground">зоны отслеживания</strong> поверх превью.</p>
          <p>4. Выберите объекты и нажмите «Сохранить конфигурацию».</p>
          <p>5. События появятся в <strong className="text-foreground">Архиве событий</strong> автоматически.</p>
        </div>
      </div>
    </div>
  );
}
