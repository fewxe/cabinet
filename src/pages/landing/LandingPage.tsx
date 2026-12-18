import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  FileText,
  LogIn,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Zap,
} from "lucide-react";
import type { ParseKeys, TFunction } from "i18next";
import type { LucideIcon } from "lucide-react";
import { useState } from "react";
import { useTranslation } from "react-i18next";
import { Link } from "react-router";

import { useBrandName } from "@entities/appearance/api";
import { BrandMark } from "@entities/appearance/BrandMark";
import { usePublicCatalogQuery, type Plan, type PlanDuration } from "@entities/plan/api";
import { PlanDescription } from "@entities/plan/PlanDescription";
import { PlanIcon } from "@entities/plan/PlanIcon";
import { effectivePrice } from "@features/purchase/savings";
import { durationLabel } from "@features/purchase/wizard";
import { LANGUAGE_NAMES, SUPPORTED_LANGUAGES, isSupportedLanguage } from "@shared/i18n";
import { formatPrice } from "@shared/lib/format";
import { Button } from "@shared/ui/Button";
import { ButtonLink } from "@shared/ui/ButtonLink";
import { ErrorCard } from "@shared/ui/ErrorCard";
import { PlanLimits } from "@pages/purchase/PlanLimits";

const INITIAL_PLANS = 6;

const FEATURES: { icon: LucideIcon; titleKey: ParseKeys; textKey: ParseKeys }[] = [
  {
    icon: Zap,
    titleKey: "landing.features.items.speed.title",
    textKey: "landing.features.items.speed.text",
  },
  {
    icon: Smartphone,
    titleKey: "landing.features.items.devices.title",
    textKey: "landing.features.items.devices.text",
  },
  {
    icon: ShieldCheck,
    titleKey: "landing.features.items.prices.title",
    textKey: "landing.features.items.prices.text",
  },
  {
    icon: CreditCard,
    titleKey: "landing.features.items.payment.title",
    textKey: "landing.features.items.payment.text",
  },
];

const STEPS: { titleKey: ParseKeys; textKey: ParseKeys }[] = [
  { titleKey: "landing.steps.signIn.title", textKey: "landing.steps.signIn.text" },
  { titleKey: "landing.steps.choose.title", textKey: "landing.steps.choose.text" },
  { titleKey: "landing.steps.connect.title", textKey: "landing.steps.connect.text" },
];

const CURRENT_YEAR = new Date().getFullYear();

function priceFor(duration: PlanDuration, currency: string) {
  return duration.prices.find((price) => price.currency === currency) ?? null;
}

function LandingPlanCard({ plan, currency }: { plan: Plan; currency: string }) {
  const { t, i18n } = useTranslation();
  const money = (amount: string) => formatPrice(amount, currency, i18n.language);
  const durations = [...plan.durations]
    .filter((duration) => priceFor(duration, currency) !== null)
    .sort((a, b) => a.order_index - b.order_index);
  const popular = plan.badge !== null;
  const signInLink = `/login?next=${encodeURIComponent(`/purchase/${plan.id}`)}`;

  return (
    <article
      className={`card-lift relative flex h-full flex-col overflow-hidden rounded-card p-5 text-left glass-panel sm:p-6 ${
        popular ? "ring-1 ring-primary/35" : ""
      }`}
    >
      {plan.badge && (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute inset-y-0 -left-1/2 hidden w-1/2 bg-linear-to-r from-transparent via-white/[0.09] to-transparent motion-safe:block motion-safe:animate-shine"
        />
      )}
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-center gap-2">
          <PlanIcon
            id={plan.icon_emoji_id}
            glyph={plan.icon_emoji_fallback}
            className="size-5 shrink-0"
            fallback={plan.is_trial ? <Sparkles className="size-5 shrink-0 text-primary" /> : <Zap className="size-5 shrink-0 text-primary" />}
          />
          <h3 className="truncate text-lg font-bold tracking-tight">{plan.name}</h3>
        </div>
        {plan.badge && (
          <span className="shrink-0 rounded-full bg-primary px-2.5 py-1 text-[11px] font-semibold uppercase tracking-wide text-primary-foreground">
            {t(`purchase.badge.${plan.badge}`)}
          </span>
        )}
      </div>

      {plan.description && (
        <p className="mt-2.5 text-sm text-muted-foreground">
          <PlanDescription markup={plan.description_markup ?? plan.description} />
        </p>
      )}

      <div className="mt-4 rounded-2xl border border-white/[0.07] bg-black/15 p-3.5">
        <PlanLimits plan={plan} />
      </div>

      <div className="mt-4 flex-1">
        {durations.length > 0 ? (
          <ul className="divide-y divide-white/[0.06]">
            {durations.map((duration) => {
              const price = priceFor(duration, currency)!;
              return (
                <li key={duration.days} className="flex items-center justify-between gap-3 py-2 text-sm">
                  <span className="text-muted-foreground">{durationLabel(duration.days, t)}</span>
                  <span className="flex items-baseline gap-2">
                    {price.discounted_price && (
                      <span className="text-xs text-muted-foreground line-through">{money(price.price)}</span>
                    )}
                    <span className={`font-semibold tabular-nums ${price.discounted_price ? "text-primary" : ""}`}>
                      {money(effectivePrice(price))}
                    </span>
                  </span>
                </li>
              );
            })}
          </ul>
        ) : (
          <p className="text-sm text-muted-foreground">{t("landing.plans.noPrice")}</p>
        )}
      </div>

      <ButtonLink
        to={signInLink}
        variant={popular ? "glassSolid" : "glass"}
        size="md"
        className="mt-5 w-full"
      >
        {t("landing.plans.choose")}
        <ArrowRight className="size-4" />
      </ButtonLink>
    </article>
  );
}

function CatalogSkeleton() {
  return (
    <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
      {[0, 1, 2].map((i) => (
        <div key={i} className="glass-panel rounded-card p-5 motion-safe:animate-pulse sm:p-6">
          <div className="h-6 w-1/2 rounded-full bg-white/[0.08]" />
          <div className="mt-3 h-4 w-full rounded-full bg-white/[0.05]" />
          <div className="mt-2 h-4 w-2/3 rounded-full bg-white/[0.05]" />
          <div className="mt-6 h-16 rounded-2xl bg-white/[0.05]" />
          <div className="mt-5 flex flex-col gap-2">
            {[0, 1, 2].map((row) => (
              <div key={row} className="h-4 w-full rounded-full bg-white/[0.05]" />
            ))}
          </div>
          <div className="mt-6 h-9 rounded-full bg-white/[0.08]" />
        </div>
      ))}
    </div>
  );
}

function PricingSection({ t, locale }: { t: TFunction; locale: string }) {
  const catalog = usePublicCatalogQuery(locale);
  const [expanded, setExpanded] = useState(false);
  const plans = catalog.data?.items ?? [];
  const sortedPlans = [...plans].sort((a, b) => a.order_index - b.order_index);
  const visiblePlans = expanded ? sortedPlans : sortedPlans.slice(0, INITIAL_PLANS);
  const hasMore = sortedPlans.length > INITIAL_PLANS;

  let content;
  if (catalog.isPending) content = <CatalogSkeleton />;
  else if (catalog.isError && !catalog.data) {
    content = (
      <div className="glass-panel rounded-card p-2">
        <ErrorCard block error={catalog.error} onRetry={() => void catalog.refetch()} />
      </div>
    );
  } else if (plans.length === 0) {
    content = (
      <div className="glass-panel rounded-card p-8 text-center text-sm text-muted-foreground">
        {t("landing.plans.empty")}
      </div>
    );
  } else {
    content = (
      <div className="grid items-stretch gap-4 md:grid-cols-2 lg:grid-cols-3">
        {visiblePlans.map((plan) => (
          <LandingPlanCard key={plan.id} plan={plan} currency={catalog.data!.anchor_currency} />
        ))}
      </div>
    );
  }

  return (
    <section id="plans" className="scroll-mt-24 px-4 py-14 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            {t("landing.plans.eyebrow")}
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{t("landing.plans.title")}</h2>
          <p className="mt-3 text-base text-muted-foreground">{t("landing.plans.subtitle")}</p>
        </div>
        <div className="mt-9">{content}</div>
        {hasMore && (
          <div className="mt-6 flex justify-center">
            <Button
              variant="glass"
              size="md"
              aria-expanded={expanded}
              onClick={() => setExpanded((value) => !value)}
            >
              {expanded ? (
                <>
                  <ChevronUp className="size-4" />
                  {t("landing.plans.showLess")}
                </>
              ) : (
                <>
                  <ChevronDown className="size-4" />
                  {t("landing.plans.showAll", { count: sortedPlans.length })}
                </>
              )}
            </Button>
          </div>
        )}
        {plans.length > 0 && (
          <p className="mt-6 text-center text-xs text-muted-foreground">{t("landing.plans.note")}</p>
        )}
      </div>
    </section>
  );
}

export function LandingPage() {
  const { t, i18n } = useTranslation();
  const brandName = useBrandName();
  const language = i18n.resolvedLanguage ?? i18n.language;
  const current = isSupportedLanguage(language) ? language : "en";

  return (
    <div className="relative min-h-[var(--tg-viewport-stable-height,100dvh)] overflow-x-hidden">
      <header className="sticky top-0 z-30 border-b border-white/[0.06] bg-canvas/60 pt-[var(--safe-top)] backdrop-blur-xl">
        <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link to="/" className="flex min-w-0 items-center gap-2.5">
            <BrandMark className="size-8 shrink-0 text-primary" />
            <span className="truncate text-base font-bold tracking-tight">{brandName}</span>
          </Link>
          <nav className="hidden items-center gap-6 text-sm text-muted-foreground md:flex">
            <a href="#features" className="transition-colors hover:text-foreground">
              {t("landing.nav.features")}
            </a>
            <a href="#plans" className="transition-colors hover:text-foreground">
              {t("landing.nav.plans")}
            </a>
            <a href="#how" className="transition-colors hover:text-foreground">
              {t("landing.nav.how")}
            </a>
          </nav>
          <div className="flex shrink-0 items-center gap-2">
            <div
              role="group"
              aria-label={t("landing.language")}
              className="flex items-center rounded-full border border-white/[0.08] bg-white/[0.03] p-0.5 text-xs font-semibold"
            >
              {SUPPORTED_LANGUAGES.map((option) => {
                const active = option === current;
                return (
                  <button
                    key={option}
                    type="button"
                    lang={option}
                    title={LANGUAGE_NAMES[option]}
                    aria-pressed={active}
                    onClick={() => {
                      if (!active) void i18n.changeLanguage(option);
                    }}
                    className={`flex h-8 min-w-9 items-center justify-center rounded-full px-2.5 transition-colors ${
                      active
                        ? "bg-primary text-primary-foreground"
                        : "text-muted-foreground hover:text-foreground"
                    }`}
                  >
                    {option.toUpperCase()}
                  </button>
                );
              })}
            </div>
            <ButtonLink to="/login" variant="glassSolid" size="md">
              <LogIn className="size-4" />
              {t("landing.login")}
            </ButtonLink>
          </div>
        </div>
      </header>

      <main>
        <section className="relative px-4 pt-14 pb-14 sm:px-6 sm:pt-20 sm:pb-20 lg:pt-28">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-0 left-1/2 -z-10 h-[420px] w-[min(760px,100vw)] -translate-x-1/2 rounded-full bg-primary/15 blur-[120px]"
          />
          <div className="mx-auto flex max-w-4xl flex-col items-center text-center">
            <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3.5 py-1.5 text-xs font-semibold tracking-wide text-primary">
              <Sparkles className="size-3.5" />
              {t("landing.hero.eyebrow")}
            </span>
            <h1 className="mt-5 text-4xl leading-[1.08] font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
              {t("landing.hero.title")}
            </h1>
            <p className="mt-5 max-w-2xl text-base leading-relaxed text-muted-foreground sm:text-lg">
              {t("landing.hero.subtitle")}
            </p>
            <div className="mt-8 flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row">
              <ButtonLink to="/login" variant="glassSolid" size="lg" className="w-full sm:w-auto">
                <LogIn className="size-5" />
                {t("landing.hero.primary")}
              </ButtonLink>
              <ButtonLink href="#plans" variant="glass" size="lg" className="w-full sm:w-auto">
                {t("landing.hero.secondary")}
                <ArrowRight className="size-5" />
              </ButtonLink>
            </div>
            <ul className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground sm:text-sm">
              {(["first", "second", "third"] as const).map((key) => (
                <li key={key} className="flex items-center gap-1.5">
                  <Check className="size-4 text-primary" />
                  {t(`landing.hero.points.${key}`)}
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section id="features" className="scroll-mt-24 px-4 py-12 sm:px-6 sm:py-16">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("landing.features.title")}</h2>
              <p className="mt-3 text-base text-muted-foreground">{t("landing.features.subtitle")}</p>
            </div>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ icon: Icon, titleKey, textKey }) => (
                <div key={String(titleKey)} className="glass-panel rounded-3xl p-5">
                  <span className="flex size-10 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-primary">
                    <Icon className="size-5" />
                  </span>
                  <h3 className="mt-4 text-base font-bold">{t(titleKey)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(textKey)}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        <PricingSection t={t} locale={current} />

        <section id="how" className="scroll-mt-24 px-4 py-12 sm:px-6 sm:py-16">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("landing.steps.title")}</h2>
              <p className="mt-3 text-base text-muted-foreground">{t("landing.steps.subtitle")}</p>
            </div>
            <ol className="mt-8 grid gap-4 md:grid-cols-3">
              {STEPS.map(({ titleKey, textKey }, index) => (
                <li key={String(titleKey)} className="glass-panel rounded-card p-5 sm:p-6">
                  <span className="flex size-9 items-center justify-center rounded-full bg-primary/15 text-base font-bold text-primary">
                    {index + 1}
                  </span>
                  <h3 className="mt-4 text-base font-bold">{t(titleKey)}</h3>
                  <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(textKey)}</p>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <section className="px-4 pb-16 sm:px-6 sm:pb-20">
          <div className="relative mx-auto max-w-6xl overflow-hidden rounded-card glass-panel px-6 py-10 text-center sm:px-10 sm:py-12">
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -top-24 left-1/2 h-64 w-[min(560px,100%)] -translate-x-1/2 rounded-full bg-primary/20 blur-3xl"
            />
            <div className="relative mx-auto flex max-w-xl flex-col items-center">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("landing.cta.title")}</h2>
              <p className="mt-3 text-base text-muted-foreground">{t("landing.cta.subtitle")}</p>
              <ButtonLink to="/login" variant="glassSolid" size="lg" className="mt-6 w-full sm:w-auto">
                <LogIn className="size-5" />
                {t("landing.cta.button")}
              </ButtonLink>
            </div>
          </div>
        </section>
      </main>

      <footer className="border-t border-white/[0.06] px-4 py-6 pb-[calc(max(var(--safe-bottom),16px)+8px)] sm:px-6">
        <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-4 text-sm text-muted-foreground sm:flex-row">
          <div className="flex items-center gap-2">
            <BrandMark className="size-5 text-primary" />
            <span>
              © {CURRENT_YEAR} {brandName}
            </span>
          </div>
          <div className="flex items-center gap-5">
            <Link to="/legal" className="flex items-center gap-1.5 transition-colors hover:text-foreground">
              <FileText className="size-4" />
              {t("landing.footer.documents")}
            </Link>
            <Link to="/login" className="transition-colors hover:text-foreground">
              {t("landing.login")}
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
