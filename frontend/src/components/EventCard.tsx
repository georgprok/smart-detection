import { formatDistanceToNow, format } from "date-fns";
import { ru } from "date-fns/locale";
import { Clock, Video } from "lucide-react";
import { type Event, eventThumbnailUrl } from "@/api/client";
import { cn } from "@/lib/utils";

interface EventCardProps {
  event: Event;
  onClick?: () => void;
  className?: string;
}

function formatDuration(seconds: number | null): string {
  if (!seconds) return "—";
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return m > 0 ? `${m}м ${s}с` : `${s}с`;
}

export default function EventCard({ event, onClick, className }: EventCardProps) {
  const startedAt = new Date(event.started_at);

  return (
    <div
      className={cn(
        "group flex flex-col overflow-hidden rounded-xl border border-border bg-card",
        onClick && "cursor-pointer transition-all hover:border-primary/50 hover:shadow-lg hover:shadow-primary/5",
        className
      )}
      onClick={onClick}
    >
      {/* Thumbnail */}
      <div className="relative aspect-video bg-zinc-900">
        {event.thumbnail_path ? (
          <img
            src={eventThumbnailUrl(event.id)}
            alt="thumbnail"
            className="h-full w-full object-cover"
          />
        ) : (
          <div className="flex h-full items-center justify-center">
            <Video className="h-8 w-8 text-zinc-600" />
          </div>
        )}

        {/* Длительность */}
        {event.duration_seconds && (
          <span className="absolute bottom-2 right-2 rounded bg-black/70 px-1.5 py-0.5 text-xs text-white">
            {formatDuration(event.duration_seconds)}
          </span>
        )}
      </div>

      {/* Метаданные */}
      <div className="flex flex-col gap-1.5 px-3 py-2.5">
        {/* Классы */}
        <div className="flex flex-wrap gap-1">
          {event.classes.map((cls) => (
            <span
              key={cls}
              className="rounded-full bg-primary/10 px-2 py-0.5 text-xs font-medium text-primary"
            >
              {cls}
            </span>
          ))}
          {event.classes.length === 0 && (
            <span className="text-xs text-muted-foreground">нет данных</span>
          )}
        </div>

        {/* Время */}
        <div className="flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="h-3 w-3" />
          <span title={format(startedAt, "dd.MM.yyyy HH:mm:ss")}>
            {formatDistanceToNow(startedAt, { addSuffix: true, locale: ru })}
          </span>
        </div>
      </div>
    </div>
  );
}
