import { useEffect } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import { Toaster } from "sonner";

import Layout from "@/components/Layout";
import Dashboard from "@/pages/Dashboard";
import Cameras from "@/pages/Cameras";
import CameraSetup from "@/pages/CameraSetup";
import Events from "@/pages/Events";
import Settings from "@/pages/Settings";

import { wsClient } from "@/api/ws";
import { useNotifications, type NotificationStore } from "@/stores/notifications";
import { listCameras, type Camera } from "@/api/client";

export default function App() {
  const addNotification = useNotifications((s: NotificationStore) => s.add);

  useEffect(() => {
    wsClient.connect();

    const off = wsClient.on("event_start", async (msg) => {
      let camera_name: string | undefined;
      try {
        const cameras = await listCameras();
        camera_name = cameras.find((c: Camera) => c.id === msg.camera_id)?.name;
      } catch {}

      addNotification({
        camera_id: msg.camera_id ?? "",
        camera_name,
        event_id: msg.event_id ?? 0,
        classes: msg.classes ?? [],
      });
    });

    return () => {
      off();
      wsClient.disconnect();
    };
  }, [addNotification]);

  return (
    <BrowserRouter>
      <Toaster position="bottom-right" theme="dark" richColors closeButton />
      <Routes>
        <Route path="/" element={<Layout />}>
          <Route index element={<Dashboard />} />
          <Route path="cameras" element={<Cameras />} />
          <Route path="cameras/:id" element={<CameraSetup />} />
          <Route path="events" element={<Events />} />
          <Route path="settings" element={<Settings />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
