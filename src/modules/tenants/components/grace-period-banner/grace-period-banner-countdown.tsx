"use client";

import { useEffect, useState } from "react";

interface GracePeriodBannerCountdownProps {
  expiresAt: string;
  serverNowIso: string;
}

function formatRemaining(ms: number): string {
  const totalSeconds = Math.max(0, Math.floor(ms / 1000));
  const hours = Math.floor(totalSeconds / 3600);
  const minutes = Math.floor((totalSeconds % 3600) / 60);
  const seconds = totalSeconds % 60;

  return `${String(hours).padStart(2, "0")}h ${String(minutes).padStart(2, "0")}m ${String(seconds).padStart(2, "0")}s`;
}

const GracePeriodBannerCountdown = ({
  expiresAt,
  serverNowIso,
}: GracePeriodBannerCountdownProps) => {
  const [remainingMs, setRemainingMs] = useState<number>(() =>
    Math.max(0, new Date(expiresAt).getTime() - new Date(serverNowIso).getTime())
  );

  useEffect(() => {
    const expiresMs = new Date(expiresAt).getTime();
    const updateRemaining = () => {
      setRemainingMs(Math.max(0, expiresMs - Date.now()));
    };
    updateRemaining();
    const timer = window.setInterval(updateRemaining, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  return (
    <span className="font-mono font-semibold tabular-nums">
      {formatRemaining(remainingMs)}
    </span>
  );
};

export default GracePeriodBannerCountdown;
