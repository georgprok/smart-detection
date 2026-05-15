import { cn } from "@/lib/utils";

interface LiveBadgeProps {
  isLive: boolean;
  className?: string;
}

export default function LiveBadge({ isLive, className }: LiveBadgeProps) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-xs font-medium",
        isLive
          ? "bg-green-500/15 text-green-400"
          : "bg-zinc-700/50 text-zinc-400",
        className
      )}
    >
      <span
        className={cn(
          "h-1.5 w-1.5 rounded-full",
          isLive ? "bg-green-400 animate-pulse" : "bg-zinc-500"
        )}
      />
      {isLive ? "LIVE" : "Офлайн"}
    </span>
  );
}
