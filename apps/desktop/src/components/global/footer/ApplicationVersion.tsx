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
        className="inline-flex items-center gap-1.5 rounded-full border border-amber-400/30 bg-amber-500/15 px-2.5 py-0.5 text-[11px] font-semibold text-amber-300 hover:bg-amber-500/25 transition-colors whitespace-nowrap tabular-nums cursor-pointer"
      >
        v{applicationVersion} → v{onlineVersion}
      </button>
    );
  }

  return (
    <span className="inline-flex items-center rounded-full border border-sky-400/30 bg-blue-500/15 px-2.5 py-0.5 text-[11px] font-medium text-sky-300 whitespace-nowrap tabular-nums">
      v{applicationVersion}
    </span>
  );
}
