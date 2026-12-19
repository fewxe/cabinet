import {
  ArrowRight,
  Check,
  ChevronDown,
  ChevronUp,
  CreditCard,
  FileText,
  Lock,
  LogIn,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Wifi,
  Zap,
} from "lucide-react";
import type { ParseKeys, TFunction } from "i18next";
import type { LucideIcon } from "lucide-react";
import { useReducedMotion } from "motion/react";
import { useEffect, useMemo, useRef, useState } from "react";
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
import { countEase } from "@shared/lib/motion";
import { Button } from "@shared/ui/Button";
import { ButtonLink } from "@shared/ui/ButtonLink";
import { CountUp } from "@shared/ui/CountUp";
import { ErrorCard } from "@shared/ui/ErrorCard";
import { PlanLimits } from "@pages/purchase/PlanLimits";

const INITIAL_PLANS = 6;

const FEATURES: { icon: LucideIcon; titleKey: ParseKeys; textKey: ParseKeys }[] = [
  {
    icon: ShieldCheck,
    titleKey: "landing.features.items.protected.title",
    textKey: "landing.features.items.protected.text",
  },
  {
    icon: Smartphone,
    titleKey: "landing.features.items.devices.title",
    textKey: "landing.features.items.devices.text",
  },
  {
    icon: Zap,
    titleKey: "landing.features.items.speed.title",
    textKey: "landing.features.items.speed.text",
  },
  {
    icon: CreditCard,
    titleKey: "landing.features.items.payment.title",
    textKey: "landing.features.items.payment.text",
  },
];

const HERO_STATUS: { icon: LucideIcon; labelKey: ParseKeys; valueKey: ParseKeys }[] = [
  { icon: Wifi, labelKey: "landing.hero.status.wifi", valueKey: "landing.hero.status.wifiValue" },
  { icon: Lock, labelKey: "landing.hero.status.encrypted", valueKey: "landing.hero.status.encryptedValue" },
  { icon: Smartphone, labelKey: "landing.hero.status.devices", valueKey: "landing.hero.status.devicesValue" },
];

const STEPS: { titleKey: ParseKeys; textKey: ParseKeys }[] = [
  { titleKey: "landing.steps.signIn.title", textKey: "landing.steps.signIn.text" },
  { titleKey: "landing.steps.choose.title", textKey: "landing.steps.choose.text" },
  { titleKey: "landing.steps.connect.title", textKey: "landing.steps.connect.text" },
];

const FAQ: { questionKey: ParseKeys; answerKey: ParseKeys }[] = [
  { questionKey: "landing.faq.items.why.question", answerKey: "landing.faq.items.why.answer" },
  { questionKey: "landing.faq.items.what.question", answerKey: "landing.faq.items.what.answer" },
  { questionKey: "landing.faq.items.devices.question", answerKey: "landing.faq.items.devices.answer" },
  { questionKey: "landing.faq.items.traffic.question", answerKey: "landing.faq.items.traffic.answer" },
  { questionKey: "landing.faq.items.payment.question", answerKey: "landing.faq.items.payment.answer" },
];

/** A snap marker: a 1px point at a section's top that the landing's scroll magnets to under the header. */
function LandingSnapPoint() {
  return <span aria-hidden="true" className="landing-snap-point pointer-events-none absolute top-0 left-0 h-px w-px" />;
}

function prefersReducedMotion() {
  return typeof window !== "undefined" && window.matchMedia?.("(prefers-reduced-motion: reduce)").matches === true;
}

/** Once an element scrolls into view: the price count-up starts. No observer (tests, older browsers) or reduced
 *  motion: starts at once. */
function useInViewOnce<T extends Element>() {
  const ref = useRef<T>(null);
  const [visible, setVisible] = useState(
    () => typeof IntersectionObserver === "undefined" || prefersReducedMotion(),
  );
  useEffect(() => {
    if (visible) return;
    const el = ref.current;
    if (!el) return;
    const observer = new IntersectionObserver(
      (entries) => {
        if (!entries.some((entry) => entry.isIntersecting)) return;
        setVisible(true);
        observer.disconnect();
      },
      { threshold: 0.15, rootMargin: "0px 0px -40px 0px" },
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, [visible]);
  return [ref, visible] as const;
}

function useScrolled(threshold = 12) {
  const [scrolled, setScrolled] = useState(false);
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > threshold);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, [threshold]);
  return scrolled;
}

function priceFor(duration: PlanDuration, currency: string) {
  return duration.prices.find((price) => price.currency === currency) ?? null;
}

function AnimatedPrice({
  amount,
  currency,
  animate,
  start,
  delayMs,
}: {
  amount: string;
  currency: string;
  animate: boolean;
  start: boolean;
  /** stagger in milliseconds, as CSS delays are; motion counts seconds */
  delayMs: number;
}) {
  const { i18n } = useTranslation();
  const ease = useMemo(() => countEase(Number(amount)), [amount]);
  return (
    <CountUp
      text={formatPrice(amount, currency, i18n.language)}
      animate={animate}
      start={start}
      delay={delayMs / 1000}
      duration={2}
      ease={ease}
    />
  );
}

function LandingPlanCard({ plan, currency }: { plan: Plan; currency: string }) {
  const { t, i18n } = useTranslation();
  const [ref, inView] = useInViewOnce<HTMLDivElement>();
  const reduced = useReducedMotion();
  const animatePrices = !reduced && typeof IntersectionObserver !== "undefined";
  const money = (amount: string) => formatPrice(amount, currency, i18n.language);
  const durations = [...plan.durations]
    .filter((duration) => priceFor(duration, currency) !== null)
    .sort((a, b) => a.order_index - b.order_index);
  const popular = plan.badge !== null;
  const signInLink = `/login?next=${encodeURIComponent(`/purchase/${plan.id}`)}`;

  return (
    <div ref={ref} className="h-full">
      <article
        className={`card-lift relative flex h-full flex-col overflow-hidden rounded-card p-5 text-left glass-panel sm:p-6 ${
          popular ? "ring-1 ring-primary/35" : ""
        }`}
      >
        {popular && (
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
              {durations.map((duration, row) => {
                const price = priceFor(duration, currency)!;
                return (
                  <li key={duration.days} className="flex items-center justify-between gap-3 py-2 text-sm">
                    <span className="text-muted-foreground">{durationLabel(duration.days, t)}</span>
                    <span className="flex items-baseline gap-2">
                      {price.discounted_price && (
                        <span className="text-xs text-muted-foreground line-through">{money(price.price)}</span>
                      )}
                      <span className={`font-semibold tabular-nums ${price.discounted_price ? "text-primary" : ""}`}>
                        <AnimatedPrice
                          amount={effectivePrice(price)}
                          currency={currency}
                          animate={animatePrices}
                          start={inView}
                          delayMs={140 + row * 130}
                        />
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
    </div>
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
    <section id="plans" className="relative px-4 py-14 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-6xl">
        <div className="mx-auto max-w-2xl text-center">
          <span className="inline-flex items-center gap-1.5 rounded-full border border-primary/25 bg-primary/10 px-3 py-1 text-xs font-semibold uppercase tracking-wide text-primary">
            {t("landing.plans.eyebrow")}
          </span>
          <h2 className="mt-4 text-3xl font-bold tracking-tight sm:text-4xl">{t("landing.plans.title")}</h2>
          <p className="mt-3 text-base text-muted-foreground">{t("landing.plans.subtitle")}</p>
        </div>
        <div className="mt-10">{content}</div>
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

function FaqSection({ t }: { t: TFunction }) {
  const [open, setOpen] = useState<number | null>(0);
  return (
    <section id="faq" className="relative px-4 py-14 sm:px-6 sm:py-20">
      <div className="mx-auto max-w-3xl">
        <div className="mx-auto max-w-2xl text-center">
          <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("landing.faq.title")}</h2>
          <p className="mt-3 text-base text-muted-foreground">{t("landing.faq.subtitle")}</p>
        </div>
        <div className="mt-8 flex flex-col gap-3">
          {FAQ.map(({ questionKey, answerKey }, index) => {
            const isOpen = open === index;
            return (
              <div key={String(questionKey)}>
                <div className={`glass-panel rounded-2xl transition-colors ${isOpen ? "ring-1 ring-primary/20" : ""}`}>
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    aria-controls={`landing-faq-${index}`}
                    onClick={() => setOpen(isOpen ? null : index)}
                    className="flex w-full items-center justify-between gap-4 rounded-2xl px-5 py-4 text-left text-sm font-semibold sm:text-base"
                  >
                    {t(questionKey)}
                    <ChevronDown
                      className={`size-4 shrink-0 text-muted-foreground transition-transform duration-300 motion-reduce:transition-none ${
                        isOpen ? "rotate-180 text-primary" : ""
                      }`}
                    />
                  </button>
                  <div
                    id={`landing-faq-${index}`}
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out motion-reduce:transition-none ${
                      isOpen ? "grid-rows-[1fr] opacity-100" : "grid-rows-[0fr] opacity-0"
                    }`}
                  >
                    <div className="overflow-hidden">
                      <p className="px-5 pb-4 text-sm leading-relaxed text-muted-foreground">{t(answerKey)}</p>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
}

export function LandingPage() {
  const { t, i18n } = useTranslation();
  const brandName = useBrandName();
  const language = i18n.resolvedLanguage ?? i18n.language;
  const current = isSupportedLanguage(language) ? language : "en";
  const scrolled = useScrolled();

  // While the landing is on screen the page magnet-snaps back to the first screen (see styles.css)
  useEffect(() => {
    const root = document.documentElement;
    root.classList.add("landing-snap");
    return () => root.classList.remove("landing-snap");
  }, []);

  return (
    <div className="relative min-h-[var(--tg-viewport-stable-height,100svh)]">
      {/* the snap magnet sits at the top of the document, so the page rests at scrollY 0 (under the header), not at
          the hero's top below it */}
      <LandingSnapPoint />
      {/* sticky at the root: part of the page on the first screen, condenses into a floating translucent pill on scroll */}
      <header className="sticky top-0 z-50 pt-[var(--safe-top)]">
        <div
          className={`mx-auto max-w-6xl px-4 transition-[padding] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none sm:px-6 ${
            scrolled ? "pt-2 sm:pt-3" : "pt-0"
          }`}
        >
          <div
            className={`relative flex items-center justify-between gap-3 transition-[height,padding,border-radius,background-color,box-shadow] duration-500 ease-[cubic-bezier(0.22,1,0.36,1)] motion-reduce:transition-none ${
              scrolled
                ? "landing-header-pill h-14 rounded-[26px] px-3 sm:px-4"
                : "h-16 rounded-none px-0"
            }`}
          >
            <Link to="/" className="relative flex min-w-0 items-center gap-2.5">
              <BrandMark className="size-8 shrink-0 text-primary" />
              <span className="truncate text-base font-bold tracking-tight">{brandName}</span>
            </Link>
            <nav className="relative hidden items-center gap-6 text-sm text-muted-foreground md:flex">
              {(
                [
                  ["#features", "landing.nav.features"],
                  ["#plans", "landing.nav.plans"],
                  ["#how", "landing.nav.how"],
                  ["#faq", "landing.nav.faq"],
                ] as const
              ).map(([href, key]) => (
                <a key={href} href={href} className="py-1 hover:text-foreground">
                  {t(key)}
                </a>
              ))}
            </nav>
            <div className="relative flex shrink-0 items-center gap-2">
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
        </div>
      </header>

      <main className="relative overflow-x-clip">
        {/* the first screen fills the visible viewport under the header: svh, not dvh, so Android Chrome's collapsing
            toolbar doesn't mis-measure the first paint and re-center the block a frame later */}
        <section className="relative flex min-h-[calc(var(--tg-viewport-stable-height,100svh)-var(--safe-top)-4rem)] flex-col justify-center border-b border-white/[0.04] px-4 pt-8 pb-8 sm:px-6 sm:pt-12 sm:pb-12">
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-0 -z-10 opacity-[0.16] [background-image:linear-gradient(to_right,rgb(255_255_255/0.09)_1px,transparent_1px),linear-gradient(to_bottom,rgb(255_255_255/0.09)_1px,transparent_1px)] [background-size:56px_56px] [mask-image:radial-gradient(ellipse_70%_60%_at_50%_0%,black,transparent)]"
          />
          {/* big blurred glows stay static: animating a blur that large repaints it every frame and stalls iOS Safari */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-[-120px] left-1/2 -z-10 h-[440px] w-[min(780px,100vw)] -translate-x-1/2 rounded-full bg-primary/15 blur-[120px]"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute top-40 right-[-120px] -z-10 size-72 rounded-full bg-primary/10 blur-[90px]"
          />

          {/* minmax(0,1fr) columns and min-w-0 items: a nowrap "truncate" subtitle inside the card otherwise sets
              the column's min-content width and pushes the whole hero a few dozen pixels right on narrow phones */}
          <div className="mx-auto grid w-full max-w-6xl grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1.05fr)_minmax(0,0.95fr)] lg:gap-14">
            <div className="flex min-w-0 flex-col items-center text-center lg:items-start lg:text-left">
              <h1 className="text-4xl leading-[1.06] font-bold tracking-tight text-balance sm:text-5xl lg:text-6xl">
                <span className="block motion-safe:animate-rise" style={{ animationDelay: "80ms" }}>
                  {t("landing.hero.title")}
                </span>
                <span
                  className="block bg-linear-to-r from-primary via-primary to-primary/50 bg-clip-text text-transparent motion-safe:animate-rise"
                  style={{ animationDelay: "160ms" }}
                >
                  {t("landing.hero.titleAccent")}
                </span>
              </h1>
              <p
                className="mt-5 max-w-xl text-base leading-relaxed text-muted-foreground motion-safe:animate-rise sm:text-lg"
                style={{ animationDelay: "240ms" }}
              >
                {t("landing.hero.subtitle")}
              </p>
              <div
                className="mt-8 flex w-full flex-col gap-2.5 motion-safe:animate-rise sm:w-auto sm:flex-row"
                style={{ animationDelay: "320ms" }}
              >
                <ButtonLink to="/login" variant="glassSolid" size="lg" className="w-full sm:w-auto">
                  <LogIn className="size-5" />
                  {t("landing.hero.primary")}
                </ButtonLink>
                <ButtonLink href="#plans" variant="glass" size="lg" className="w-full sm:w-auto">
                  {t("landing.hero.secondary")}
                  <ArrowRight className="size-5" />
                </ButtonLink>
              </div>
              <ul
                className="mt-7 flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground motion-safe:animate-rise sm:text-sm lg:justify-start"
                style={{ animationDelay: "400ms" }}
              >
                {(["first", "second", "third"] as const).map((key) => (
                  <li key={key} className="flex items-center gap-1.5">
                    <Check className="size-4 shrink-0 text-primary" />
                    {t(`landing.hero.points.${key}`)}
                  </li>
                ))}
              </ul>
            </div>

            {/* the connection card: the idea of a protected stream without a word about how it is tunnelled */}
            <div className="w-full min-w-0 motion-safe:animate-rise" style={{ animationDelay: "220ms" }}>
              <div className="relative mx-auto w-full max-w-[440px] lg:ml-auto lg:max-w-none">
                <div
                  aria-hidden="true"
                  className="pointer-events-none absolute -inset-10 -z-10 rounded-full bg-primary/15 blur-3xl"
                />
                <div className="relative overflow-hidden rounded-card glass-panel p-5 sm:p-6">
                  <div
                    aria-hidden="true"
                    className="pointer-events-none absolute -top-24 -right-16 size-56 rounded-full bg-primary/20 blur-3xl"
                  />
                  <div className="relative flex items-center gap-3.5">
                    <span className="relative flex size-12 shrink-0 items-center justify-center rounded-full border border-primary/30 bg-primary/10 text-primary">
                      <span
                        aria-hidden="true"
                        className="absolute inset-0 rounded-full border border-primary/40 motion-safe:animate-pulse-ring"
                      />
                      <ShieldCheck className="size-6" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex items-center gap-2 text-sm font-bold sm:text-base">
                        {t("landing.hero.status.title")}
                        <span className="relative flex size-2 shrink-0">
                          <span
                            aria-hidden="true"
                            className="absolute inline-flex size-full rounded-full bg-success opacity-60 motion-safe:animate-ping"
                          />
                          <span className="relative inline-flex size-2 rounded-full bg-success shadow-[0_0_10px_var(--color-success)]" />
                        </span>
                      </div>
                      <p className="truncate text-xs text-muted-foreground sm:text-sm">
                        {t("landing.hero.status.subtitle")}
                      </p>
                    </div>
                  </div>

                  <div className="relative mt-5 flex flex-col gap-2">
                    {HERO_STATUS.map(({ icon: Icon, labelKey, valueKey }, index) => (
                      <div
                        key={String(labelKey)}
                        className="flex items-center justify-between gap-3 rounded-2xl border border-white/[0.07] bg-black/20 px-3.5 py-3 text-sm motion-safe:animate-rise"
                        style={{ animationDelay: `${460 + index * 110}ms` }}
                      >
                        <span className="flex min-w-0 items-center gap-2.5">
                          <span className="flex size-7 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
                            <Icon className="size-3.5" />
                          </span>
                          <span className="truncate text-muted-foreground">{t(labelKey)}</span>
                        </span>
                        <span className="flex shrink-0 items-center gap-1.5 text-xs font-semibold text-success">
                          <Check className="size-3.5" />
                          {t(valueKey)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        <section id="features" className="relative px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("landing.features.title")}</h2>
              <p className="mt-3 text-base text-muted-foreground">{t("landing.features.subtitle")}</p>
            </div>
            <div className="mt-9 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {FEATURES.map(({ icon: Icon, titleKey, textKey }) => (
                <div key={String(titleKey)} className="h-full">
                  <div className="glass-panel group h-full rounded-card p-5 sm:p-6">
                    <span className="flex size-11 items-center justify-center rounded-full border border-primary/25 bg-primary/10 text-primary transition-transform duration-300 group-hover:scale-110 motion-reduce:transition-none">
                      <Icon className="size-5" />
                    </span>
                    <h3 className="mt-4 text-base font-bold">{t(titleKey)}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(textKey)}</p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <PricingSection t={t} locale={current} />

        <section id="how" className="relative px-4 py-14 sm:px-6 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">{t("landing.steps.title")}</h2>
              <p className="mt-3 text-base text-muted-foreground">{t("landing.steps.subtitle")}</p>
            </div>
            <ol className="mt-9 grid gap-4 md:grid-cols-3">
              {STEPS.map(({ titleKey, textKey }, index) => (
                <li key={String(titleKey)} className="h-full">
                  <div className="glass-panel h-full rounded-card p-5 sm:p-6">
                    <span className="flex size-9 items-center justify-center rounded-full bg-primary/15 text-base font-bold text-primary">
                      {index + 1}
                    </span>
                    <h3 className="mt-4 text-base font-bold">{t(titleKey)}</h3>
                    <p className="mt-1.5 text-sm leading-relaxed text-muted-foreground">{t(textKey)}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </section>

        <FaqSection t={t} />

        <section className="relative px-4 pb-16 sm:px-6 sm:pb-20">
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
          <span>© 2025–2026 {brandName}</span>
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
