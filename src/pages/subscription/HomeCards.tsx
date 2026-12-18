import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import type { RewardType } from "@entities/referral/api";
import type { OwnSubscription } from "@entities/subscription/api";
import { isUnlimited, trafficAlert, trafficOut, trafficRatio } from "@entities/subscription/lib";
import { formatBytes, formatDate, formatGb, formatNumber, GB } from "@shared/lib/format";
import { Ripple } from "@shared/ui/Ripple";
import { StatusPill } from "@shared/ui/StatusPill";

const EYEBROW = "text-[11px] font-extrabold uppercase tracking-[0.22em] text-muted-foreground";
const METRIC_CARD =
  "relative flex min-h-[130px] min-w-0 flex-col items-start overflow-hidden rounded-card p-[17px] text-left glass-panel sm:min-h-[160px] sm:p-6";
const METRIC_VALUE =
  "mt-auto max-w-full truncate pt-4 text-[29px] font-bold leading-none tracking-[-0.04em] tabular-nums text-foreground sm:text-4xl";
const METRIC_CAPTION = "mt-1 line-clamp-2 text-sm leading-snug text-muted-foreground";

/** The home's traffic card, as the prototype's dashboard panel: used of the limit, a progress bar and the remaining
 *  traffic beside the end date. The bar is the admin's accent while everything is fine. */
export function TrafficCard({ sub }: { sub: OwnSubscription }) {
  const { t, i18n } = useTranslation();
  const locale = i18n.language;
  const limit = sub.effective_traffic_limit;
  const used = typeof sub.used_traffic === "number" ? sub.used_traffic : null;
  const limitKnown = typeof limit === "number" && Number.isFinite(limit);
  const ratio = trafficRatio(used, limitKnown ? limit : 0);
  const alert = trafficAlert(sub);
  const out = trafficOut(sub);
  const usedText = used === null ? "—" : formatBytes(used, locale);
  const limitText = !limitKnown ? "—" : limit === 0 ? "∞" : formatGb(limit, locale);
  const remainingText =
    !limitKnown ? "—" : limit === 0 ? "∞" : used === null ? "—" : formatBytes(Math.max(0, limit * GB - used), locale);
  const barTone =
    alert === "error"
      ? "bg-error shadow-[0_0_18px_var(--color-error)]"
      : alert === "warning"
        ? "bg-warning shadow-[0_0_18px_var(--color-warning)]"
        : "home-traffic-bar";
  const until = isUnlimited(sub) ? t("home.noExpiry") : formatDate(sub.expire_at, locale);

  return (
    <section
      aria-labelledby="home-traffic-title"
      className="flex self-start flex-col rounded-card glass-panel px-[18px] pt-[17px] pb-4 sm:p-6 lg:px-[26px] lg:py-6"
    >
      <div className="flex items-center justify-between gap-3">
        <h2 id="home-traffic-title" className={EYEBROW}>
          {t("home.traffic")}
        </h2>
        {out ? (
          <StatusPill label={t("home.notice.trafficOut")} tone="error" />
        ) : alert === "warning" || alert === "error" ? (
          <StatusPill label={t("home.trafficLow")} tone={alert} />
        ) : null}
      </div>
      <div className="mt-[17px] flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 text-sm sm:mt-[22px] sm:text-[15px]">
        <span className="text-muted-foreground">{t("home.trafficUsedLabel")}</span>
        <strong className="font-bold tabular-nums text-foreground">
          {usedText} / {limitText}
        </strong>
      </div>
      <div className="mt-2.5 mb-[11px] sm:mt-3 sm:mb-3.5">
        <div className="h-[7px] overflow-hidden rounded-full border border-white/[0.04] bg-white/[0.09]">
          {ratio !== null && (
            <div
              className={`h-full rounded-full ${barTone}`}
              style={{ width: `${Math.round(ratio * 1000) / 10}%` }}
            />
          )}
        </div>
      </div>
      {limitKnown && limit === 0 && (
        <p className="mb-3 text-xs text-muted-foreground">{t("home.trafficUnlimited")}</p>
      )}
      <div className="grid grid-cols-2 gap-2 sm:gap-2.5">
        <div className="flex min-w-0 flex-col gap-1.5 rounded-[16px] border border-white/[0.08] bg-white/[0.03] p-[13px] sm:rounded-[18px] sm:p-[15px]">
          <span className="text-xs text-muted-foreground">{t("home.trafficRemaining")}</span>
          <b className="truncate text-sm font-bold tabular-nums text-foreground">{remainingText}</b>
        </div>
        <div className="flex min-w-0 flex-col gap-1.5 rounded-[16px] border border-white/[0.08] bg-white/[0.03] p-[13px] sm:rounded-[18px] sm:p-[15px]">
          <span className="text-xs text-muted-foreground">{t("home.trafficValidUntil")}</span>
          <b className="truncate text-sm font-bold tabular-nums text-foreground">{until}</b>
        </div>
      </div>
    </section>
  );
}

/** A home metric card: the designer's small dashboard tile, with a big number over its caption. */
function MetricCard({
  label,
  value,
  caption,
  to,
  onClick,
}: {
  label: string;
  value: string;
  caption: string;
  to?: string;
  onClick?: () => void;
}) {
  const content = (
    <>
      <span className={EYEBROW}>{label}</span>
      <strong className={METRIC_VALUE}>{value}</strong>
      <span className={METRIC_CAPTION}>{caption}</span>
    </>
  );
  if (to) {
    return (
      <Link to={to} className={`${METRIC_CARD} card-lift transition-colors hover:bg-white/[0.02]`}>
        <Ripple />
        {content}
      </Link>
    );
  }
  if (onClick) {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`${METRIC_CARD} card-lift w-full transition-colors hover:bg-white/[0.02]`}
      >
        <Ripple />
        {content}
      </button>
    );
  }
  return <div className={METRIC_CARD}>{content}</div>;
}

/** The home's metric row: devices and the referral balance — either bonus days or points, as the program awards. */
export function HomeMetrics({
  devicesUsed,
  deviceLimit,
  rewardType,
  points,
  bonusDays,
  onDevices,
  onRedeemDays,
}: {
  devicesUsed: number | undefined;
  /** 0 = unlimited */
  deviceLimit: number;
  /** undefined while the program is off or still loading: no referral metric then */
  rewardType: RewardType | undefined;
  points: string | undefined;
  bonusDays: number | undefined;
  onDevices: () => void;
  onRedeemDays: () => void;
}) {
  const { t, i18n } = useTranslation();
  const bonusDaysProgram = rewardType === "EXTRA_DAYS";
  return (
    <div className={`grid gap-3 sm:gap-[18px] ${rewardType ? "grid-cols-2" : "grid-cols-1"}`}>
      <MetricCard
        label={t("home.devices")}
        value={devicesUsed === undefined ? "—" : String(devicesUsed)}
        caption={deviceLimit === 0 ? t("home.devicesUnlimited") : t("home.devicesOutOf", { limit: deviceLimit })}
        onClick={onDevices}
      />
      {rewardType === "POINTS" && (
        <MetricCard
          label={t("home.points")}
          value={points === undefined ? "—" : formatNumber(points, i18n.language)}
          caption={t("home.pointsHint")}
          to="/invite"
        />
      )}
      {bonusDaysProgram && (
        <MetricCard
          label={t("home.bonusDays")}
          value={bonusDays === undefined ? "—" : String(bonusDays)}
          caption={t("home.bonusDaysHint")}
          onClick={onRedeemDays}
        />
      )}
    </div>
  );
}
