import { useMemo } from "react";
import { Link } from "react-router-dom";
import { FiPlay } from "react-icons/fi";
import { StreamType } from "@/data/Util";
import { useResortIndex } from "@/lib/resortData";
import { useI18n } from "@/lib/i18n/context";
import { strings } from "@/lib/i18n/strings";
import { useLastWatched } from "@/hooks/useLastWatched";

/**
 * Shown in the player slot when nothing is selected. Deliberately does NOT
 * list resorts — the sidebar / bottom sheet webcam list is the single place
 * to pick from. Only offers a Resume shortcut to the last-watched stream.
 */
function PlayerEmptyState() {
  const { t } = useI18n();
  const { findStreamById, getRouteForStreamId } = useResortIndex();
  const { lastWatched } = useLastWatched();

  const resumeTarget = useMemo(() => {
    if (!lastWatched) return null;
    const entry = findStreamById(lastWatched);
    if (!entry || entry.stream.type === StreamType.Unavailable) return null;
    const route = getRouteForStreamId(lastWatched);
    if (!route) return null;
    return {
      path: `/webcams/${route.resortSlug}/${route.streamSlug}`,
      label: `${t(entry.resort.name)} · ${t(entry.stream.name)}`,
    };
  }, [lastWatched, findStreamById, getRouteForStreamId, t]);

  return (
    <div className="flex h-full w-full flex-col items-center justify-center gap-4 px-4 py-8 sm:px-6">
      <div className="text-center">
        <h2 className="text-base font-semibold text-slate-800 dark:text-slate-100">
          {t(strings.player.emptyTitle)}
        </h2>
        <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
          {t(strings.webcam.emptyPickResort)}
        </p>
      </div>
      {resumeTarget && (
        <Link
          to={resumeTarget.path}
          className="inline-flex max-w-full items-center gap-2 rounded-full border border-accent-light/40 bg-accent-light/10 px-3 py-1.5 text-xs font-medium text-accent-light hover:bg-accent-light/20 dark:border-accent-dark/40 dark:bg-accent-dark/10 dark:text-accent-dark dark:hover:bg-accent-dark/20"
        >
          <FiPlay className="h-3.5 w-3.5 shrink-0" aria-hidden />
          <span className="truncate">
            {t(strings.webcam.resume)}: <span className="font-semibold">{resumeTarget.label}</span>
          </span>
        </Link>
      )}
    </div>
  );
}

export default PlayerEmptyState;
