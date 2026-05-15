import React, { useRef, useState, useCallback, useEffect } from "react";
import { cn } from "@/lib/utils";

// ROI в относительных координатах [x, y, w, h] 0..1
export type ROITuple = [number, number, number, number];

interface DrawState {
  startX: number;
  startY: number;
  currentX: number;
  currentY: number;
}

interface ROIEditorProps {
  imageUrl: string;                          // MJPEG stream URL
  initialRois: ROITuple[];
  onChange: (rois: ROITuple[]) => void;
}

const MIN_SIZE = 0.02;  // минимальный размер ROI в долях кадра

export default function ROIEditor({ imageUrl, initialRois, onChange }: ROIEditorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [rois, setRois] = useState<ROITuple[]>(initialRois);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);
  const [drawing, setDrawing] = useState<DrawState | null>(null);

  // Синхронизируем если initialRois изменились снаружи
  useEffect(() => {
    setRois(initialRois);
  }, [JSON.stringify(initialRois)]);

  const toRelative = useCallback((e: React.MouseEvent): { x: number; y: number } => {
    const rect = containerRef.current!.getBoundingClientRect();
    return {
      x: Math.max(0, Math.min(1, (e.clientX - rect.left) / rect.width)),
      y: Math.max(0, Math.min(1, (e.clientY - rect.top) / rect.height)),
    };
  }, []);

  const handleMouseDown = useCallback(
    (e: React.MouseEvent) => {
      if (e.button !== 0) return;
      e.preventDefault();
      const { x, y } = toRelative(e);
      setSelectedIdx(null);
      setDrawing({ startX: x, startY: y, currentX: x, currentY: y });
    },
    [toRelative]
  );

  const handleMouseMove = useCallback(
    (e: React.MouseEvent) => {
      if (!drawing) return;
      const { x, y } = toRelative(e);
      setDrawing((d) => d && { ...d, currentX: x, currentY: y });
    },
    [drawing, toRelative]
  );

  const handleMouseUp = useCallback(() => {
    if (!drawing) return;
    const x = Math.min(drawing.startX, drawing.currentX);
    const y = Math.min(drawing.startY, drawing.currentY);
    const w = Math.abs(drawing.currentX - drawing.startX);
    const h = Math.abs(drawing.currentY - drawing.startY);

    if (w > MIN_SIZE && h > MIN_SIZE) {
      const newRois: ROITuple[] = [...rois, [x, y, w, h]];
      setRois(newRois);
      onChange(newRois);
    }
    setDrawing(null);
  }, [drawing, rois, onChange]);

  const deleteRoi = useCallback(
    (idx: number, e: React.MouseEvent) => {
      e.stopPropagation();
      const newRois = rois.filter((_, i) => i !== idx);
      setRois(newRois);
      setSelectedIdx(null);
      onChange(newRois);
    },
    [rois, onChange]
  );

  // Текущий прямоугольник пока рисуем
  const preview = drawing
    ? {
        x: Math.min(drawing.startX, drawing.currentX),
        y: Math.min(drawing.startY, drawing.currentY),
        w: Math.abs(drawing.currentX - drawing.startX),
        h: Math.abs(drawing.currentY - drawing.startY),
      }
    : null;

  return (
    <div className="flex flex-col gap-2">
      <div
        ref={containerRef}
        className="relative w-full overflow-hidden rounded-lg border border-border bg-zinc-900 select-none"
        style={{ aspectRatio: "16/9", cursor: "crosshair" }}
        onMouseDown={handleMouseDown}
        onMouseMove={handleMouseMove}
        onMouseUp={handleMouseUp}
        onMouseLeave={handleMouseUp}
      >
        {/* MJPEG превью */}
        <img
          src={imageUrl}
          className="h-full w-full object-cover pointer-events-none"
          alt="preview"
          draggable={false}
        />

        {/* Подсказка когда зон нет */}
        {rois.length === 0 && !drawing && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <div className="rounded-lg bg-black/50 px-4 py-2 text-center text-sm text-zinc-300 backdrop-blur-sm">
              Нарисуйте зону отслеживания
            </div>
          </div>
        )}

        {/* Существующие ROI */}
        {rois.map((roi, idx) => (
          <div
            key={idx}
            className={cn(
              "absolute border-2 transition-colors",
              selectedIdx === idx
                ? "border-yellow-400 bg-yellow-400/10"
                : "border-yellow-500/80 bg-yellow-500/5 hover:border-yellow-400"
            )}
            style={{
              left: `${roi[0] * 100}%`,
              top: `${roi[1] * 100}%`,
              width: `${roi[2] * 100}%`,
              height: `${roi[3] * 100}%`,
            }}
            onClick={(e) => {
              e.stopPropagation();
              setSelectedIdx(selectedIdx === idx ? null : idx);
            }}
          >
            {/* Угловые маркеры */}
            {[
              "top-0 left-0 -translate-x-1/2 -translate-y-1/2",
              "top-0 right-0 translate-x-1/2 -translate-y-1/2",
              "bottom-0 left-0 -translate-x-1/2 translate-y-1/2",
              "bottom-0 right-0 translate-x-1/2 translate-y-1/2",
            ].map((pos, i) => (
              <div
                key={i}
                className={cn("absolute h-2 w-2 rounded-sm bg-yellow-400", pos)}
              />
            ))}

            {/* Кнопка удаления */}
            {selectedIdx === idx && (
              <button
                className="absolute -top-3 -right-3 flex h-5 w-5 items-center justify-center rounded-full bg-red-500 text-white text-xs leading-none hover:bg-red-600 z-10"
                onClick={(e) => deleteRoi(idx, e)}
                title="Удалить зону"
              >
                ×
              </button>
            )}

            {/* Номер зоны */}
            <span className="absolute top-1 left-1 text-xs font-bold text-yellow-400 leading-none">
              {idx + 1}
            </span>
          </div>
        ))}

        {/* Прямоугольник в процессе рисования */}
        {preview && preview.w > 0.005 && preview.h > 0.005 && (
          <div
            className="absolute border-2 border-dashed border-white/80 bg-white/5 pointer-events-none"
            style={{
              left: `${preview.x * 100}%`,
              top: `${preview.y * 100}%`,
              width: `${preview.w * 100}%`,
              height: `${preview.h * 100}%`,
            }}
          />
        )}
      </div>

      {/* Список зон */}
      {rois.length > 0 && (
        <div className="flex flex-wrap gap-2">
          {rois.map((roi, idx) => (
            <div
              key={idx}
              className={cn(
                "flex items-center gap-1.5 rounded-md border px-2 py-1 text-xs cursor-pointer transition-colors",
                selectedIdx === idx
                  ? "border-yellow-400 bg-yellow-400/10 text-yellow-400"
                  : "border-border text-muted-foreground hover:border-yellow-500/50"
              )}
              onClick={() => setSelectedIdx(selectedIdx === idx ? null : idx)}
            >
              <span>Зона {idx + 1}</span>
              <span className="text-muted-foreground">
                {Math.round(roi[2] * 100)}×{Math.round(roi[3] * 100)}%
              </span>
              <button
                className="ml-1 text-muted-foreground hover:text-red-400"
                onClick={(e) => deleteRoi(idx, e)}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
