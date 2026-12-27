import { useAuthorizationStore } from "@/store/AuthorizationStore";
import { Card, CardBody, CardHeader } from "@heroui/card";
import { Button, Input } from "@heroui/react";
import { readText } from "@tauri-apps/plugin-clipboard-manager";
import { ClipboardPaste, KeyRound, Trash2 } from "lucide-react";
import clsx from "clsx";
import { isTauriRuntime } from "@/utils/http";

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

  const fields = [
    { label: "Token", value: token ?? "", setter: setToken, key: "token" },
    { label: "SSDK", value: ssdk ?? "", setter: setSSDK, key: "ssdk" },
    { label: "UUDID", value: uudid ?? "", setter: setUUDId, key: "uudid" },
  ];

  const statusBadge = (
    <span
      className={clsx(
        "px-2 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wide whitespace-nowrap",
        allSet
          ? "bg-emerald-500/15 text-emerald-300 border border-emerald-400/30"
          : "bg-amber-500/15 text-amber-300 border border-amber-400/30"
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
              "bg-rail-raised/90 border-rail-input hover:border-rail-border-strong group-data-[focus=true]:border-blue-400",
            label: "text-rail-muted",
            input: "text-rail-ink",
          }}
          endContent={
            <Button
              isIconOnly
              size="sm"
              variant="light"
              aria-label={`Paste ${field.label}`}
              onPress={() => handlePaste(field.setter)}
            >
              <ClipboardPaste size={15} className="text-rail-muted" />
            </Button>
          }
        />
      ))}

      {!allSet && (
        <p className="text-[11px] leading-relaxed text-amber-200 bg-amber-500/10 border border-amber-400/30 rounded-lg px-2.5 py-2">
          Copy <strong>Token</strong>, <strong>SSDK</strong> (x-device-key), and{" "}
          <strong>UUDID</strong> (x-device-id) from eticket.railway.gov.bd local
          storage.
        </p>
      )}

      <div className="flex flex-wrap items-center gap-2 text-[11px] text-rail-muted">
        {[
          { name: "Token", ok: Boolean(token) },
          { name: "SSDK", ok: Boolean(ssdk) },
          { name: "UUDID", ok: Boolean(uudid) },
        ].map((item) => (
          <span
            key={item.name}
            className="inline-flex items-center gap-1.5 rounded-md bg-rail-canvas/80 border border-slate-800 px-2 py-0.5 text-rail-muted"
          >
            <span
              className={clsx(
                "h-1.5 w-1.5 rounded-full",
                item.ok ? "bg-emerald-400" : "bg-slate-600"
              )}
            />
            {item.name}
          </span>
        ))}
      </div>

      <Button
        variant="bordered"
        size="sm"
        className="w-full font-semibold border-rose-400/30 bg-rose-500/10 hover:bg-rose-500/20 text-rose-200"
        startContent={<Trash2 size={14} />}
        onPress={resetAuthData}
      >
        Clear All Data
      </Button>
    </>
  );

  if (embedded) {
    return (
      <div className="grid gap-3 min-w-0">
        <div className="flex items-center justify-between gap-2">
          <span className="text-[11px] font-medium text-rail-subtle uppercase tracking-wider">
            Status
          </span>
          {statusBadge}
        </div>
        {formContent}
      </div>
    );
  }

  return (
    <Card className="w-full min-w-0 rail-card">
      <CardHeader className="flex flex-wrap items-center justify-between gap-2 px-3 sm:px-4 pt-3 sm:pt-4 pb-2 border-b border-slate-800/80">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-6 h-6 rounded-md bg-gradient-to-br from-blue-500/25 to-cyan-500/20 border border-blue-400/30 flex items-center justify-center text-sky-300 shrink-0">
            <KeyRound size={13} />
          </span>
          <h2 className="text-sm sm:text-base font-bold text-rail-ink truncate">
            Session Credentials
          </h2>
        </div>
        {statusBadge}
      </CardHeader>

      <CardBody className="grid gap-3 p-3 sm:p-4">{formContent}</CardBody>
    </Card>
  );
}
