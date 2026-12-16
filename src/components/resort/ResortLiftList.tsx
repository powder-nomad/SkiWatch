import { useState } from "react";
import { FiChevronDown, FiChevronUp } from "react-icons/fi";
import type { Lift } from "@/data/Util";
import { useI18n } from "@/lib/i18n/context";
import { getLocalizedText } from "@/lib/i18n/locales";
import { formatTemplate, strings } from "@/lib/i18n/strings";
import type { PlaceStatus } from "@/lib/slopecast/status";
import { RunStateBadge } from "@/components/resort/RunStateBadge";

type ResortLiftListProps = {
  lifts: Lift[];
  /** Live open/closed status; undefined when the resort isn't covered. */
  status?: PlaceStatus;
};

export function ResortLiftList({ lifts, status }: ResortLiftListProps) {
  const { locale, t } = useI18n();
  const [isOpen, setIsOpen] = useState(false);
  const rows = lifts.map((lift) => ({
    id: lift.id,
    name: getLocalizedText(lift.name, locale),
    length: lift.length,
    state: lift.sourceId ? status?.lifts.get(lift.sourceId)?.state : undefined,
  }));
  const openCount = rows.filter((row) => row.state === "open").length;
  const hasStatus = rows.some((row) => row.state);

  return (
    <div className="rounded-2xl border border-slate-200/80 bg-white/90 dark:border-slate-800/70 dark:bg-slate-900/70">
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        aria-expanded={isOpen}
        className="flex w-full items-center justify-between px-4 py-3 text-left"
      >
        <span className="text-sm text-slate-500 dark:text-slate-400">
          {rows.length} {t(strings.resortPage.lifts)}
          {hasStatus && ` · ${formatTemplate(strings.resortPage.openCount, locale, { open: openCount })}`}
        </span>
        {isOpen ? <FiChevronUp className="h-4 w-4" /> : <FiChevronDown className="h-4 w-4" />}
      </button>
      {isOpen && (
        <div className="divide-y divide-slate-100 px-4 dark:divide-slate-800">
          {rows.map((lift) => (
            <div key={lift.id} className="flex flex-col gap-1 py-3 text-sm text-slate-700 dark:text-slate-200 sm:flex-row sm:items-center sm:justify-between">
              <span className="flex items-center gap-2 font-medium">
                {lift.name}
                {lift.state && <RunStateBadge state={lift.state} />}
              </span>
              <span className="text-xs text-slate-500 dark:text-slate-400">
                {lift.length ? `${Math.round(lift.length).toLocaleString()} m` : "—"}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
