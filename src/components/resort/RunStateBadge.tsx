import type { RunState } from "@/lib/slopecast/status";
import { useI18n } from "@/lib/i18n/context";
import { strings } from "@/lib/i18n/strings";

const stateStyles: Record<RunState, string> = {
  open: "bg-emerald-100 text-emerald-800 dark:bg-emerald-500/20 dark:text-emerald-200",
  closed: "bg-slate-100 text-slate-600 dark:bg-slate-700/60 dark:text-slate-300",
};

/** Open/closed pill for a run or lift from Slopecast. */
export function RunStateBadge({ state }: { state: RunState }) {
  const { t } = useI18n();
  return (
    <span className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${stateStyles[state]}`}>
      {t(state === "open" ? strings.resortPage.runOpen : strings.resortPage.runClosed)}
    </span>
  );
}
