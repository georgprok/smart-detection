import { useNavigate } from "react-router-dom";
import { Settings2 } from "lucide-react";
import { type Camera, cameraStreamUrl } from "@/api/client";
import LiveBadge from "./LiveBadge";
import { cn } from "@/lib/utils";

interface CameraCardProps {
  camera: Camera;
  className?: string;
}

export default function CameraCard({ camera, className }: CameraCardProps) {
  const navigate = useNavigate();

  return (
    <div
      className={cn(
        "group relative flex flex-col overflow-hidden rounded-xl border border-border bg-card",
        "cursor-pointer transition-all hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5",
        className
      )}
      onClick={() => navigate(`/cameras/${camera.id}`)}
    >
      {/* Превью */}
      <div className="relative aspect-video bg-zinc-900">
        {camera.is_running ? (
          <img
            src={cameraStreamUrl(camera.id)}
            alt={camera.name}
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <p className="text-sm text-muted-foreground">Камера не активна</p>
          </div>
        )}

        {/* Бейдж поверх превью */}
        <div className="absolute top-2 left-2">
          <LiveBadge isLive={camera.is_running} />
        </div>

        {/* Кнопка настроек — появляется при ховере */}
        <button
          className={cn(
            "absolute top-2 right-2 rounded-md bg-black/60 p-1.5 opacity-0 transition-opacity",
            "group-hover:opacity-100 hover:bg-black/80"
          )}
          onClick={(e) => {
            e.stopPropagation();
            navigate(`/cameras/${camera.id}`);
          }}
        >
          <Settings2 className="h-4 w-4 text-white" />
        </button>
      </div>

      {/* Инфо */}
      <div className="flex items-center justify-between px-3 py-2.5">
        <div className="min-w-0">
          <p className="truncate text-sm font-medium text-foreground">{camera.name}</p>
          <p className="truncate text-xs text-muted-foreground">{camera.source}</p>
        </div>
        {camera.target_classes.length > 0 && (
          <div className="flex flex-wrap gap-1 justify-end ml-2">
            {camera.target_classes.slice(0, 2).map((cls) => (
              <span
                key={cls}
                className="rounded-full bg-primary/10 px-1.5 py-0.5 text-xs text-primary"
              >
                {cls}
              </span>
            ))}
            {camera.target_classes.length > 2 && (
              <span className="text-xs text-muted-foreground">
                +{camera.target_classes.length - 2}
              </span>
            )}
          </div>
        )}
      </div>
    </div>
  );
}
