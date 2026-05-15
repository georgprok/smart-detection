interface VideoPlayerProps {
  eventId: number;
}

export default function VideoPlayer({ eventId }: VideoPlayerProps) {
  return (
    <video
      controls
      className="w-full rounded-lg bg-black"
      src={`/api/events/${eventId}/video`}
    >
      Ваш браузер не поддерживает тег video.
    </video>
  );
}