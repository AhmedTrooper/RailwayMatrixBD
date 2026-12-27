import { useNavigate } from "react-router-dom";
import { useApplicationStore } from "@/store/ApplicationStore";
import { openExternalUrl } from "@/utils/http";
import { Card, CardBody, CardFooter, CardHeader } from "@heroui/card";
import { Button } from "@heroui/react";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { isEmpty } from "lodash";

export default function UpdatePage() {
  const navigate = useNavigate();
  const updateMetadata = useApplicationStore((state) => state.updateMetadata);
  const installUpdate = useApplicationStore((state) => state.installUpdate);
  const updateInstalling = useApplicationStore(
    (state) => state.updateInstalling
  );
  const updateInstalled = useApplicationStore((state) => state.updateInstalled);

  if (!updateMetadata) {
    return (
      <div className="p-3 sm:p-6 flex justify-center">
        <Card className="w-full max-w-lg rail-card text-rail-ink">
          <CardHeader className="flex items-center justify-between gap-2 font-bold text-base border-b border-rail-border">
            <span>Application Update</span>
            <Button
              size="sm"
              variant="bordered"
              className="border-rail-border-strong text-rail-ink"
              startContent={<ArrowLeft size={14} />}
              onPress={() => navigate("/")}
            >
              Back
            </Button>
          </CardHeader>
          <CardBody className="text-sm text-rail-muted">
            No pending update is currently loaded. You are up to date.
          </CardBody>
        </Card>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-6 flex justify-center">
      <Card className="w-full max-w-lg rail-card text-rail-ink">
        <CardHeader className="flex items-center justify-between gap-2 font-bold text-base border-b border-rail-border">
          <span>Update v{updateMetadata.version}</span>
          <Button
            size="sm"
            variant="bordered"
            className="border-rail-border-strong text-rail-ink"
            startContent={<ArrowLeft size={14} />}
            onPress={() => navigate("/")}
          >
            Back
          </Button>
        </CardHeader>
        <CardBody className="gap-3 text-sm text-rail-muted">
          {updateMetadata.author && <p>Author: {updateMetadata.author}</p>}
          {!isEmpty(updateMetadata.release_date) && (
            <p>Release Date: {updateMetadata.release_date}</p>
          )}
          {!isEmpty(updateMetadata.features) && (
            <div className="border p-3 border-rail-border bg-rail-canvas/70 rounded-lg">
              <p className="font-semibold text-rail-ink mb-1">Features</p>
              <ul className="list-disc pl-4 space-y-0.5 text-xs">
                {updateMetadata.features.map((feature, index) => (
                  <li key={index}>{feature}</li>
                ))}
              </ul>
            </div>
          )}
          {!isEmpty(updateMetadata.fixed_errors) && (
            <div className="border p-3 border-rail-border bg-rail-canvas/70 rounded-lg">
              <p className="font-semibold text-rail-ink mb-1">Fixed</p>
              <ul className="list-disc pl-4 space-y-0.5 text-xs">
                {updateMetadata.fixed_errors.map((fxError, index) => (
                  <li key={index}>{fxError}</li>
                ))}
              </ul>
            </div>
          )}
          {!isEmpty(updateMetadata.platforms) && (
            <div className="text-xs space-y-1">
              <p className="font-semibold text-rail-ink">Supported Platforms</p>
              <ul className="list-disc pl-4 space-y-0.5">
                {updateMetadata.platforms.map((platform, index) => (
                  <li key={index}>{platform}</li>
                ))}
              </ul>
              <p className="pt-1">Severity: {updateMetadata.severity}</p>
            </div>
          )}
        </CardBody>
        <CardFooter className="flex-col gap-2 items-start border-t border-rail-border">
          {updateMetadata.notes && (
            <p className="text-xs text-rail-muted whitespace-pre-wrap">
              {updateMetadata.notes}
            </p>
          )}
          <Button
            className="w-full font-semibold rail-btn-gradient"
            isDisabled={updateInstalling || updateInstalled}
            onPress={() => installUpdate()}
          >
            {updateInstalled
              ? "Update installed — restarting..."
              : updateInstalling
              ? "Downloading and installing..."
              : "Download and install"}
          </Button>
          {updateMetadata.release_url && (
            <Button
              size="sm"
              variant="bordered"
              className="w-full font-medium border-rail-border-strong text-rail-muted hover:text-rail-ink"
              endContent={<ExternalLink size={13} />}
              onPress={() => void openExternalUrl(updateMetadata.release_url!)}
            >
              Open GitHub Releases
            </Button>
          )}
        </CardFooter>
      </Card>
    </div>
  );
}
