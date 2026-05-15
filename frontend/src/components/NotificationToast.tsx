import { useEffect } from "react";
import { useNavigate } from "react-router-dom";
import { toast } from "sonner";
import { AlertCircle } from "lucide-react";
import { wsClient } from "@/api/ws";
import type { WSMessage } from "@/api/ws";
import { listCameras, eventThumbnailUrl } from "@/api/client";
import type { Camera } from "@/api/client";

// Компонент не рендерит разметку — только слушает WS и вызывает sonner toast
export default function NotificationToast() {
  const navigate = useNavigate();

  useEffect(() => {
    const off = wsClient.on("event_start", async (msg: WSMessage) => {
      let cameraName = msg.camera_id ?? "Камера";
      try {
        const cameras = await listCameras();
        cameraName = cameras.find((c: Camera) => c.id === msg.camera_id)?.name ?? cameraName;
      } catch {}

      const thumbUrl = msg.event_id ? eventThumbnailUrl(msg.event_id) : undefined;
      const classLabel = (msg.classes ?? []).join(", ") || "объект";

      toast(cameraName, {
        description: `Обнаружен: ${classLabel}`,
        icon: thumbUrl ? (
          <img src={thumbUrl} className="h-10 w-14 rounded object-cover" />
        ) : (
          <AlertCircle className="h-5 w-5 text-primary" />
        ),
        action: msg.event_id
          ? {
              label: "Открыть",
              onClick: () => navigate("/events"),
            }
          : undefined,
        duration: 6000,
      });
    });

    return () => off();
  }, [navigate]);

  return null;
}
