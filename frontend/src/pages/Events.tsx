import { useEffect, useState, useCallback } from "react";
import { FileVideo, X, Download, Trash2, Filter } from "lucide-react";
import { listCameras, listEvents, deleteEvent, type Camera, type Event, type EventsFilter } from "@/api/client";
import EventCard from "@/components/EventCard";
import VideoPlayer from "@/components/VideoPlayer";

const KNOWN_CLASSES = ["person", "cat", "dog", "car", "truck", "bus", "bicycle", "motorcycle", "bird"];

export default function Events() {
  const [cameras, setCameras] = useState<Camera[]>([]);
  const [events, setEvents] = useState<Event[]>([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState<Event | null>(null);
  const [filter, setFilter] = useState<EventsFilter>({ limit: 50, offset: 0 });
  const [hasMore, setHasMore] = useState(false);

  useEffect(() => {
    listCameras().then(setCameras).catch(() => {});
  }, []);

  const load = useCallback(async (f: EventsFilter) => {
    setLoading(true);
    try {
      const data = await listEvents(f);
      setEvents(data);
      setHasMore(data.length === (f.limit ?? 50));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(filter); }, [filter, load]);

  const setFilterField = <K extends keyof EventsFilter>(key: K, value: EventsFilter[K]) =>
    setFilter((f) => ({ ...f, [key]: value, offset: 0 }));

  const handleDelete = async (event: Event) => {
    if (!confirm("Удалить запись события и видеофайл?")) return;
    await deleteEvent(event.id);
    setSelected(null);
    setEvents((ev) => ev.filter((e) => e.id !== event.id));
  };

  const activeCameraName = (id: string) =>
    cameras.find((c) => c.id === id)?.name ?? id;

  return (
    <div className="flex flex-col gap-6">
      {/* Заголовок */}
      <div className="flex items-center gap-2.5">
        <FileVideo className="h-5 w-5 text-primary" />
        <h1 className="text-xl font-semibold">Архив событий</h1>
        {!loading && (
          <span className="text-sm text-muted-foreground">{events.length} записей</span>
        )}
      </div>

      {/* Фильтры */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border bg-card p-3">
        <Filter className="h-4 w-4 text-muted-foreground shrink-0" />

        {/* Камера */}
        <select
          className="rounded-md border border-border bg-input px-3 py-1.5 text-sm outline-none focus:ring-1 focus:ring-primary"
          value={filter.camera_id ?? ""}
          onChange={(e) => setFilterField("camera_id", e.target.value || undefined)}
        >
          <option value="">Все камеры</option>
          {cameras.map((c) => (
            <option key={c.id} value={c.id}>{c.name}</option>
          ))}
        </select>

        {/* Дата от */}
        <input
          type="date"
          className="rounded-md border border-border bg-input px-3 py-1.5 text-sm outline-none focus:ring-1 focus:ring-primary"
          value={filter.from?.slice(0, 10) ?? ""}
          onChange={(e) => setFilterField("from", e.target.value ? `${e.target.value}T00:00:00` : undefined)}
        />

        {/* Дата до */}
        <input
          type="date"
          className="rounded-md border border-border bg-input px-3 py-1.5 text-sm outline-none focus:ring-1 focus:ring-primary"
          value={filter.to?.slice(0, 10) ?? ""}
          onChange={(e) => setFilterField("to", e.target.value ? `${e.target.value}T23:59:59` : undefined)}
        />

        {/* Класс */}
        <div className="flex flex-wrap gap-1.5">
          {KNOWN_CLASSES.map((cls) => (
            <button
              key={cls}
              onClick={() => setFilterField("class", filter.class === cls ? undefined : cls)}
              className={`rounded-full px-2.5 py-0.5 text-xs transition-colors ${
                filter.class === cls
                  ? "bg-primary text-primary-foreground"
                  : "border border-border text-muted-foreground hover:border-primary/50"
              }`}
            >
              {cls}
            </button>
          ))}
        </div>

        {/* Сброс */}
        {(filter.camera_id || filter.from || filter.to || filter.class) && (
          <button
            onClick={() => setFilter({ limit: 50, offset: 0 })}
            className="flex items-center gap-1 text-xs text-muted-foreground hover:text-foreground transition-colors ml-auto"
          >
            <X className="h-3 w-3" /> Сбросить
          </button>
        )}
      </div>

      {/* Сетка */}
      {loading ? (
        <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
          {[1,2,3,4,5,6,7,8].map((i) => (
            <div key={i} className="aspect-video animate-pulse rounded-xl bg-card border border-border" />
          ))}
        </div>
      ) : events.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border py-20 text-center">
          <FileVideo className="mb-3 h-10 w-10 text-muted-foreground/30" />
          <p className="text-sm font-medium text-muted-foreground">Событий не найдено</p>
          <p className="mt-1 text-xs text-muted-foreground/60">Измените фильтры или дождитесь первого события</p>
        </div>
      ) : (
        <>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-4">
            {events.map((ev) => (
              <EventCard key={ev.id} event={ev} onClick={() => setSelected(ev)} />
            ))}
          </div>
          {hasMore && (
            <button
              onClick={() => setFilter((f) => ({ ...f, offset: (f.offset ?? 0) + (f.limit ?? 50) }))}
              className="mx-auto rounded-lg border border-border px-6 py-2 text-sm text-muted-foreground hover:bg-accent transition-colors"
            >
              Загрузить ещё
            </button>
          )}
        </>
      )}

      {/* Диалог просмотра события */}
      {selected && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4">
          <div className="w-full max-w-2xl rounded-2xl border border-border bg-card shadow-2xl">
            {/* Шапка */}
            <div className="flex items-center justify-between border-b border-border px-5 py-4">
              <div>
                <p className="font-medium text-sm">{activeCameraName(selected.camera_id)}</p>
                <p className="text-xs text-muted-foreground">
                  {new Date(selected.started_at).toLocaleString("ru")}
                  {selected.duration_seconds && ` · ${Math.round(selected.duration_seconds)}с`}
                </p>
              </div>
              <div className="flex items-center gap-2">
                {selected.video_path && (
                  <a
                    href={`/api/events/${selected.id}/video`}
                    download
                    className="flex items-center gap-1.5 rounded-md border border-border px-3 py-1.5 text-xs hover:bg-accent transition-colors"
                  >
                    <Download className="h-3.5 w-3.5" />
                    Скачать
                  </a>
                )}
                <button
                  onClick={() => handleDelete(selected)}
                  className="flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs text-muted-foreground hover:bg-destructive/10 hover:text-destructive transition-colors"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                  Удалить
                </button>
                <button
                  onClick={() => setSelected(null)}
                  className="rounded-md p-1.5 text-muted-foreground hover:bg-accent transition-colors"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            {/* Видео */}
            <div className="p-4">
              <VideoPlayer eventId={selected.id} />
            </div>

            {/* Классы */}
            {selected.classes.length > 0 && (
              <div className="flex flex-wrap gap-1.5 px-5 pb-4">
                {selected.classes.map((cls) => (
                  <span key={cls} className="rounded-full bg-primary/10 px-2.5 py-0.5 text-xs text-primary">
                    {cls}
                  </span>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
