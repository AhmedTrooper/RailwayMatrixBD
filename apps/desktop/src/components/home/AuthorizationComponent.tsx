import { useState } from "react";
import { useAuthorizationStore } from "@/store/AuthorizationStore";
import { Card, CardBody, CardHeader } from "@heroui/card";
import { addToast, Button, Input } from "@heroui/react";
import { readText } from "@tauri-apps/plugin-clipboard-manager";
import { ClipboardPaste, Database, KeyRound, Trash2 } from "lucide-react";
import clsx from "clsx";
import { isTauriRuntime } from "@/utils/http";
import { clearSeatCache } from "@/utils/seatCacheDb";
import ThemeSwitcher from "@/components/global/ThemeSwitcher";

type AuthorizationComponentProps = {
  embedded?: boolean;
};

export default function AuthorizationComponent({
  embedded = false,
}: AuthorizationComponentProps) {
  const token = useAuthorizationStore((state) => state.token);
  const setToken = useAuthorizationStore((state) => state.setToken);
  const ssdk = useAuthorizationStore((state) => state.ssdk);
  const setSSDK = useAuthorizationStore((state) => state.setSSDK);
  const uudid = useAuthorizationStore((state) => state.uudid);
  const setUUDId = useAuthorizationStore((state) => state.setUUDId);
  const resetAuthData = useAuthorizationStore((state) => state.resetAuthData);
  const [clearingCache, setClearingCache] = useState(false);

  const allSet = Boolean(token && ssdk && uudid);

  const handlePaste = async (setter: (value: string) => void) => {
    try {
      const text = isTauriRuntime()
        ? await readText()
        : await navigator.clipboard.readText();
      if (text) {
        setter(text);
      }
    } catch {
      // Clipboard read can fail if permission is denied or empty.
    }
  };

  const handleClearSeatCache = async () => {
    if (clearingCache) return;
    setClearingCache(true);
    try {
      await clearSeatCache();
      addToast({
        title: "Seat cache cleared",
        description: "Next search will fetch live seat counts.",
        color: "success",
        timeout: 2000,
      });
    } finally {
      setClearingCache(false);
    }
  };

  const fields = [
    { label: "Token", value: token ?? "", setter: setToken, key: "token" },
    { label: "SSDK", value: ssdk ?? "", setter: setSSDK, key: "ssdk" },
    { label: "UUDID", value: uudid ?? "", setter: setUUDId, key: "uudid" },
  ];

  const statusBadge = (
    <span
      className={clsx(
        "px-1.5 py-0.5 rounded text-[10px] font-semibold uppercase tracking-wider whitespace-nowrap",
        allSet
          ? "bg-nord-green/15 text-nord-green border border-nord-green/30"
          : "bg-nord-yellow/15 text-nord-yellow border border-nord-yellow/35"
      )}
    >
      {allSet ? "Ready" : "Required"}
    </span>
  );

  const formContent = (
    <>
      {fields.map((field) => (
        <Input
          key={field.key}
          label={field.label}
          type="password"
          variant="bordered"
          size="sm"
          value={field.value}
          onChange={(e) => field.setter(e.target.value)}
          classNames={{
            inputWrapper:
              "bg-rail-raised border-rail-input hover:border-rail-border-strong group-data-[focus=true]:border-nord-frost rounded-md",
            label: "!text-rail-muted text-[11px]",
            input: "text-rail-ink text-xs",
          }}
          endContent={
            <Button
              isIconOnly
              size="sm"
              variant="light"
              aria-label={`Paste ${field.label}`}
              onPress={() => handlePaste(field.setter)}
            >
              <ClipboardPaste size={14} className="text-rail-muted" />
            </Button>
          }
        />
      ))}

      {!allSet && (
        <p className="text-[11px] leading-relaxed text-nord-yellow bg-nord-yellow/10 border border-nord-yellow/30 rounded-md px-2.5 py-2">
          Copy <strong>Token</strong>, <strong>SSDK</strong> (x-device-key), and{" "}
          <strong>UUDID</strong> (x-device-id) from eticket.railway.gov.bd local
          storage.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-rail-muted">
        {[
          { name: "Token", ok: Boolean(token) },
          { name: "SSDK", ok: Boolean(ssdk) },
          { name: "UUDID", ok: Boolean(uudid) },
        ].map((item) => (
          <span
            key={item.name}
            className="inline-flex items-center gap-1.5 rounded bg-rail-canvas border border-rail-border px-2 py-0.5 text-rail-muted"
          >
            <span
              className={clsx(
                "h-1.5 w-1.5 rounded-full",
                item.ok ? "bg-nord-green" : "bg-rail-border-strong"
              )}
            />
            {item.name}
          </span>
        ))}
      </div>

      <Button
        variant="bordered"
        size="sm"
        className="w-full h-8 text-xs font-medium rounded-md border-nord-red/40 bg-nord-red/12 hover:bg-nord-red/22 text-rail-ink"
        startContent={<Trash2 size={13} className="text-nord-red" />}
        onPress={resetAuthData}
      >
        Clear Credentials
      </Button>

      <div className="pt-2.5 mt-1 border-t border-rail-border grid gap-2">
        <div className="flex items-center justify-between gap-2 text-[10px] font-semibold uppercase tracking-wider text-rail-subtle">
          <span className="inline-flex items-center gap-1.5">
            <Database size={11} className="text-nord-frost" />
            Local Seat Cache
          </span>
          <span className="text-rail-muted font-medium normal-case">
            10m TTL
          </span>
        </div>
        <Button
          variant="bordered"
          size="sm"
          isLoading={clearingCache}
          isDisabled={clearingCache}
          className="w-full h-8 text-xs font-medium rounded-md rail-btn-secondary"
          startContent={!clearingCache ? <Database size={13} /> : undefined}
          onPress={handleClearSeatCache}
        >
          Clear Seat Cache
        </Button>
      </div>

      <div className="pt-2.5 mt-1 border-t border-rail-border">
        <ThemeSwitcher variant="list" />
      </div>
    </>
  );

  if (embedded) {
    return (
      <div className="grid gap-2.5 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[10px] font-semibold text-rail-subtle uppercase tracking-wider">
            Auth Status
          </span>
          {statusBadge}
        </div>
        {formContent}
      </div>
    );
  }

  return (
    <Card className="w-full min-w-0 rail-card rounded-lg">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 px-3 pt-3 pb-2 border-b border-rail-border">
        <div className="flex items-center gap-2 min-w-0">
          <KeyRound size={14} className="text-nord-frost shrink-0" />
          <h2 className="text-xs font-semibold text-rail-ink truncate">
            Session Credentials
          </h2>
        </div>
        {statusBadge}
      </CardHeader>

      <CardBody className="grid gap-2.5 p-3">{formContent}</CardBody>
    </Card>
  );
}
