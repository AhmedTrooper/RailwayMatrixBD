import { useEffect } from "react";
import "./App.css";
import MenuBar from "./components/global/menubar/MenuBar";
import { Outlet } from "react-router-dom";
import useOsInfoStore from "./store/osInfoStore";
import { useStationStore } from "./store/stationListStore";
import { useJourneyStore } from "./store/journeyStore";
import { useTrainListStore } from "./store/trainListStore";
import clsx from "clsx";
import Footer from "./components/global/footer/Footer";
import { useApplicationStore } from "./store/ApplicationStore";
import AuthSidebarShell from "./components/global/AuthSidebarShell";
import { Download, X } from "lucide-react";
import { Button } from "@heroui/react";
import { isTauriRuntime, openExternalUrl } from "./utils/http";

function App() {
  const detectOS = useOsInfoStore((state) => state.detectMobileOS);
  const isMobileOS = useOsInfoStore((state) => state.isMobileOS);
  const stationList = useStationStore((state) => state.stationList);
  const trainList = useTrainListStore((state) => state.trainList);
  const detectUpdate = useApplicationStore((state) => state.detectUpdate);
  const setOriginStationList = useJourneyStore(
    (state) => state.setOriginStationList
  );
  const setDestinationStationList = useJourneyStore(
    (state) => state.setDestinationStationList
  );
  const setFormattedTrainList = useJourneyStore(
    (state) => state.setFormattedTrainList
  );
  const fetchApplicationVersion = useApplicationStore(
    (state) => state.fetchApplicationVersion
  );
  const updateMetadata = useApplicationStore((state) => state.updateMetadata);
  const isUpdateAvailable = useApplicationStore(
    (state) => state.isUpdateAvailable
  );
  const setShowWarningDialog = useApplicationStore(
    (state) => state.setShowWarningDialog
  );
  const showWarningDialog = useApplicationStore(
    (state) => state.showWarningDialog
  );

  useEffect(() => {
    document.documentElement.classList.add("dark");
    detectOS();
    fetchApplicationVersion();
    detectUpdate();
  }, [detectOS, fetchApplicationVersion, detectUpdate]);

  useEffect(() => {
    const items = stationList.map((station: string, index: number) => ({
      key: index,
      label: station,
    }));
    setOriginStationList(items);
    setDestinationStationList(items);
    const formatedTrainItems = trainList.map(
      (train: string, index: number) => ({
        key: index,
        label: train,
      })
    );
    setFormattedTrainList(formatedTrainItems);
  }, [
    stationList,
    setOriginStationList,
    setDestinationStationList,
    setFormattedTrainList,
    trainList,
  ]);

  useEffect(() => {
    const handleContextMenu = (event: MouseEvent) => {
      event.preventDefault();
    };
    document.addEventListener("contextmenu", handleContextMenu);
    return () => {
      document.removeEventListener("contextmenu", handleContextMenu);
    };
  }, []);

  return (
    <div
      className={clsx(
        "min-h-dvh flex flex-col bg-rail-canvas text-rail-ink overflow-x-clip",
        {
          "pt-8 lg:h-dvh lg:overflow-hidden": !isMobileOS,
        }
      )}
    >
      {!isMobileOS && <MenuBar />}

      <AuthSidebarShell hasDesktopTitlebar={!isMobileOS}>
        {isTauriRuntime() &&
          isUpdateAvailable &&
          updateMetadata?.severity === "high" &&
          showWarningDialog && (
            <div className="mx-auto mt-3 w-[calc(100%-1rem)] max-w-md rounded-lg rail-card border-nord-red/45 p-3.5 grid gap-2.5 z-40 shrink-0">
              <div className="flex items-center justify-between gap-2">
                <h1 className="font-semibold text-nord-red text-xs uppercase tracking-wider">
                  Application Update Required
                </h1>
                <button
                  type="button"
                  aria-label="Dismiss update warning"
                  onClick={() => setShowWarningDialog(false)}
                  className="p-1 rounded hover:bg-rail-hover text-rail-muted hover:text-rail-ink transition-colors cursor-pointer"
                >
                  <X size={14} />
                </button>
              </div>
              <p className="text-xs text-rail-muted leading-relaxed">
                This version of the application is no longer supported. A
                critical update is available. Please update to continue.
              </p>
              <Button
                className="w-full font-semibold rail-btn-gradient"
                size="sm"
                startContent={<Download size={14} />}
                onPress={() => {
                  if (updateMetadata.release_url) {
                    void openExternalUrl(updateMetadata.release_url);
                  }
                }}
              >
                Download Now
              </Button>
            </div>
          )}

        <main className="flex-1 w-full min-w-0 min-h-0 flex flex-col">
          <Outlet />
        </main>

        {!isMobileOS && <Footer />}
      </AuthSidebarShell>
    </div>
  );
}

export default App;
