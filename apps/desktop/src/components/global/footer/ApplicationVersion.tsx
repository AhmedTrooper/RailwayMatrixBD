import { useNavigate } from "react-router-dom";
import { useApplicationStore } from "@/store/ApplicationStore";
import { isTauriRuntime, openExternalUrl } from "@/utils/http";

export default function ApplicationVersion() {
  const navigate = useNavigate();
  const updateMetadata = useApplicationStore((state) => state.updateMetadata);
  const release_url = updateMetadata?.release_url;
  const pendingUpdate = useApplicationStore((state) => state.pendingUpdate);
  const applicationVersion = useApplicationStore(
    (state) => state.applicationVersion
  );
  const isUpdateAvailable = useApplicationStore(
    (state) => state.isUpdateAvailable
  );
  const onlineVersion = useApplicationStore((state) => state.onlineVersion);

  if (!applicationVersion) return null;

  if (isUpdateAvailable && (pendingUpdate || release_url)) {
    const handleOpenUpdate = () => {
      if (isTauriRuntime() && pendingUpdate) {
        navigate("/update");
      } else if (release_url) {
        void openExternalUrl(release_url);
      }
    };

    return (
      <button
        type="button"
        onClick={handleOpenUpdate}
        className="inline-flex items-center gap-1 rounded px-1.5 py-0.5 text-[11px] font-semibold text-nord-yellow bg-nord-yellow/12 border border-nord-yellow/30 hover:bg-nord-yellow/20 transition-colors whitespace-nowrap tabular-nums cursor-pointer"
      >
        v{applicationVersion} → v{onlineVersion}
      </button>
    );
  }

  return (
    <span className="inline-flex items-center text-[11px] font-medium text-rail-muted whitespace-nowrap tabular-nums">
      v{applicationVersion}
    </span>
  );
}
