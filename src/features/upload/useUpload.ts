import { useCallback, useEffect, useReducer, useRef } from "react";
import { api, ApiError } from "../../lib/api";
import { initialUpload, uploadReducer } from "./upload-machine";
import { runUpload } from "./upload-engine";
import { clearSession } from "./resume-store";
import { useVideoEvents } from "./useVideoEvents";

export function useUpload() {
  const [state, dispatch] = useReducer(uploadReducer, initialUpload);
  const controller = useRef<AbortController | null>(null);
  const run = useCallback(async (file: File) => {
    const ctrl = new AbortController();
    controller.current = ctrl;
    try {
      const videoId = await runUpload(file, ctrl.signal, {
        created: (videoId, totalBytes, sentBytes) =>
          dispatch({ type: "CREATED", videoId, totalBytes, sentBytes }),
        progress: (sentBytes) => dispatch({ type: "PROGRESS", sentBytes }),
        completing: () => dispatch({ type: "COMPLETING" }),
      });
      dispatch({ type: "COMPLETED", videoId });
    } catch (err) {
      if (ctrl.signal.aborted) return; // pause or cancel already updated the state
      const retryable = !(err instanceof ApiError && err.status < 500);
      dispatch({ type: "ERROR", message: (err as Error).message, retryable });
    }
  }, []);

  const start = (file: File) => {
    dispatch({ type: "START", file });
    void run(file);
  };
  const pause = () => {
    controller.current?.abort();
    dispatch({ type: "PAUSE" });
  };
  const resume = () => {
    if (state.tag !== "paused") return;
    dispatch({ type: "RESUME" });
    void run(state.file);
  };
  const cancel = async () => {
    controller.current?.abort();
    if (state.tag === "uploading" || state.tag === "paused") {
      clearSession(state.file);
      await api(`/videos/${state.videoId}/upload`, { method: "DELETE" }).catch(
        () => {},
      );
    }
    dispatch({ type: "CANCEL" });
  };
  const reset = () => dispatch({ type: "RESET" });

  useVideoEvents(state.tag === "processing" ? state.videoId : null, (e) =>
    dispatch(
      e.kind === "status"
        ? { type: "SERVER_STATUS", status: e.status, reason: e.reason }
        : { type: "SERVER_PROGRESS", stage: e.stage, percent: e.percent },
    ),
  );

  useEffect(() => () => controller.current?.abort(), []);

  return { state, start, pause, resume, cancel, reset };
}
