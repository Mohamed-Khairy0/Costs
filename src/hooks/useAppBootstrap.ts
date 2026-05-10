import { useEffect } from "react";
import { useAppStore } from "@/store/appStore";

export function useAppBootstrap() {
  const initialize = useAppStore((state) => state.initialize);
  const ready = useAppStore((state) => state.ready);

  useEffect(() => {
    void initialize();
  }, [initialize]);

  return ready;
}
