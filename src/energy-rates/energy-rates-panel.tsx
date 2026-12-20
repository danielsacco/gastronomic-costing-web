import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import { BusinessRequestError, updateBusiness } from "../businesses/businesses";
import type { Business } from "../businesses/businesses";
import {
  createEnergyRate,
  EnergyRatesRequestError,
  fetchCurrentEnergyRates,
  fetchEnergyRateHistory,
} from "./energy-rates";
import type {
  CurrentEnergyRates,
  EnergyRate,
  EnergyType,
} from "./energy-rates";

type EnergyRatesPanelProps = {
  accessToken: string;
  business: Business;
  onBusinessUpdated?: (business: Business) => void;
};

type RequestFailure =
  { reason: "api"; statusCode: number } | { reason: "network" };

type EnergyRatesAction = "load" | "create" | "timeZone";

const energyTypes: EnergyType[] = ["ELECTRICITY", "GAS"];

function getFailure(error: unknown): RequestFailure {
  if (
    error instanceof EnergyRatesRequestError ||
    error instanceof BusinessRequestError
  ) {
    return { reason: "api", statusCode: error.status };
  }

  return { reason: "network" };
}

function getFailureKey(action: EnergyRatesAction, failure: RequestFailure) {
  return `energyRates.errors.${action}${failure.reason === "api" ? "Api" : "Network"}`;
}

function formatTimestamp(
  value: string,
  locale: string,
  timeZone: string,
): string {
  return new Intl.DateTimeFormat(locale, {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone,
  }).format(new Date(value));
}

export function EnergyRatesPanel({
  accessToken,
  business,
  onBusinessUpdated,
}: EnergyRatesPanelProps) {
  const { i18n, t } = useTranslation();
  const locale = i18n.language.startsWith("es") ? "es-AR" : "en-AR";
  const isAdministrator = business.role === "ADMINISTRATOR";

  const [currentRates, setCurrentRates] = useState<CurrentEnergyRates | null>(
    null,
  );
  const [history, setHistory] = useState<EnergyRate[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailure, setLoadFailure] = useState<RequestFailure | null>(null);
  const [requestFailure, setRequestFailure] = useState<{
    action: EnergyRatesAction;
    failure: RequestFailure;
  } | null>(null);
  const [busyAction, setBusyAction] = useState<EnergyRatesAction | null>(null);

  const [timeZoneDraft, setTimeZoneDraft] = useState(business.timeZone);
  const [asOfDraft, setAsOfDraft] = useState("");
  const [historyFilter, setHistoryFilter] = useState<EnergyType | "ALL">("ALL");

  const [energyType, setEnergyType] = useState<EnergyType>("ELECTRICITY");
  const [rate, setRate] = useState("");
  const [provider, setProvider] = useState("");
  const [effectiveAt, setEffectiveAt] = useState("");
  const [note, setNote] = useState("");

  const queryAbortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    return () => queryAbortRef.current?.abort();
  }, []);

  useEffect(() => {
    const controller = new AbortController();

    void Promise.all([
      fetchCurrentEnergyRates(
        accessToken,
        business.id,
        undefined,
        controller.signal,
      ),
      fetchEnergyRateHistory(
        accessToken,
        business.id,
        undefined,
        controller.signal,
      ),
    ])
      .then(([nextCurrent, nextHistory]) => {
        setCurrentRates(nextCurrent);
        setHistory(nextHistory);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadFailure(getFailure(error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [accessToken, business.id]);

  async function refreshCurrent(asOfValue?: string) {
    queryAbortRef.current?.abort();
    const controller = new AbortController();
    queryAbortRef.current = controller;
    setBusyAction("load");
    setRequestFailure(null);

    try {
      const nextCurrent = await fetchCurrentEnergyRates(
        accessToken,
        business.id,
        asOfValue || undefined,
        controller.signal,
      );
      setCurrentRates(nextCurrent);
    } catch (error) {
      if (!controller.signal.aborted) {
        setRequestFailure({ action: "load", failure: getFailure(error) });
      }
    } finally {
      if (!controller.signal.aborted) {
        setBusyAction(null);
      }
    }
  }

  async function handleFilterHistory(nextFilter: EnergyType | "ALL") {
    queryAbortRef.current?.abort();
    const controller = new AbortController();
    queryAbortRef.current = controller;
    setHistoryFilter(nextFilter);
    setBusyAction("load");
    setRequestFailure(null);

    try {
      const nextHistory = await fetchEnergyRateHistory(
        accessToken,
        business.id,
        nextFilter === "ALL" ? undefined : nextFilter,
        controller.signal,
      );
      setHistory(nextHistory);
    } catch (error) {
      if (!controller.signal.aborted) {
        setRequestFailure({ action: "load", failure: getFailure(error) });
      }
    } finally {
      if (!controller.signal.aborted) {
        setBusyAction(null);
      }
    }
  }

  async function handleUpdateTimeZone(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusyAction("timeZone");
    setRequestFailure(null);

    try {
      const updated = await updateBusiness(accessToken, business.id, {
        timeZone: timeZoneDraft.trim(),
      });
      setTimeZoneDraft(updated.timeZone);
      onBusinessUpdated?.(updated);
      const nextCurrent = await fetchCurrentEnergyRates(
        accessToken,
        business.id,
        asOfDraft || undefined,
      );
      setCurrentRates(nextCurrent);
    } catch (error) {
      setRequestFailure({ action: "timeZone", failure: getFailure(error) });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleCreateRate(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusyAction("create");
    setRequestFailure(null);

    try {
      await createEnergyRate(accessToken, business.id, {
        energyType,
        rate: rate.trim(),
        ...(provider.trim() ? { provider: provider.trim() } : {}),
        ...(effectiveAt ? { effectiveAt } : {}),
        ...(note.trim() ? { note: note.trim() } : {}),
      });
      setRate("");
      setProvider("");
      setEffectiveAt("");
      setNote("");
      const [nextCurrent, nextHistory] = await Promise.all([
        fetchCurrentEnergyRates(
          accessToken,
          business.id,
          asOfDraft || undefined,
        ),
        fetchEnergyRateHistory(
          accessToken,
          business.id,
          historyFilter === "ALL" ? undefined : historyFilter,
        ),
      ]);
      setCurrentRates(nextCurrent);
      setHistory(nextHistory);
    } catch (error) {
      setRequestFailure({ action: "create", failure: getFailure(error) });
    } finally {
      setBusyAction(null);
    }
  }

  return (
    <section
      className="catalog-section"
      aria-labelledby="energy-rates-title"
      aria-busy={isLoading || busyAction !== null}
    >
      <header className="catalog-section-header">
        <div>
          <p className="eyebrow">{t("energyRates.eyebrow")}</p>
          <h4 id="energy-rates-title">{t("energyRates.title")}</h4>
          <p>
            {t("energyRates.description", {
              timeZone: business.timeZone,
            })}
          </p>
        </div>
      </header>

      {loadFailure && (
        <p className="catalog-error" role="alert">
          {t(getFailureKey("load", loadFailure), {
            status:
              loadFailure.reason === "api" ? loadFailure.statusCode : undefined,
          })}
        </p>
      )}
      {requestFailure && (
        <p className="catalog-error" role="alert">
          {t(getFailureKey(requestFailure.action, requestFailure.failure), {
            status:
              requestFailure.failure.reason === "api"
                ? requestFailure.failure.statusCode
                : undefined,
          })}
        </p>
      )}
      {isLoading && <p role="status">{t("energyRates.loading")}</p>}

      {!isLoading && !loadFailure && (
        <>
          {isAdministrator && (
            <form
              className="catalog-form"
              onSubmit={(event) => void handleUpdateTimeZone(event)}
            >
              <h5>{t("energyRates.timeZoneTitle")}</h5>
              <label htmlFor={`business-tz-edit-${business.id}`}>
                {t("energyRates.timeZoneField")}
              </label>
              <input
                id={`business-tz-edit-${business.id}`}
                required
                value={timeZoneDraft}
                onChange={(event) => setTimeZoneDraft(event.target.value)}
              />
              <button
                className="catalog-secondary-button"
                type="submit"
                disabled={busyAction !== null}
              >
                {t(
                  busyAction === "timeZone"
                    ? "energyRates.savingTimeZone"
                    : "energyRates.saveTimeZone",
                )}
              </button>
            </form>
          )}

          <div className="catalog-category-group">
            <h5>{t("energyRates.currentTitle")}</h5>
            <form
              className="catalog-inline-form"
              onSubmit={(event) => {
                event.preventDefault();
                void refreshCurrent(asOfDraft);
              }}
            >
              <label htmlFor={`energy-as-of-${business.id}`}>
                {t("energyRates.asOfField")}
              </label>
              <input
                id={`energy-as-of-${business.id}`}
                type="datetime-local"
                value={asOfDraft}
                onChange={(event) => setAsOfDraft(event.target.value)}
              />
              <button
                className="catalog-small-button"
                type="submit"
                disabled={busyAction !== null}
              >
                {t("energyRates.applyAsOf")}
              </button>
              {asOfDraft && (
                <button
                  className="catalog-text-button"
                  type="button"
                  onClick={() => {
                    setAsOfDraft("");
                    void refreshCurrent("");
                  }}
                >
                  {t("energyRates.resetAsOf")}
                </button>
              )}
            </form>
            <p className="catalog-field-hint">
              {t("energyRates.asOfHint", { timeZone: business.timeZone })}
            </p>

            <div className="catalog-price-summary">
              <RateSummaryBlock
                label={t("energyRates.electricityLabel")}
                rate={currentRates?.electricity ?? null}
                locale={locale}
                timeZone={business.timeZone}
              />
              <RateSummaryBlock
                label={t("energyRates.gasLabel")}
                rate={currentRates?.gas ?? null}
                locale={locale}
                timeZone={business.timeZone}
              />
            </div>
          </div>

          {isAdministrator && (
            <form
              className="catalog-form"
              onSubmit={(event) => void handleCreateRate(event)}
            >
              <h5>{t("energyRates.createTitle")}</h5>
              <label htmlFor={`energy-type-${business.id}`}>
                {t("energyRates.energyTypeField")}
              </label>
              <select
                id={`energy-type-${business.id}`}
                value={energyType}
                onChange={(event) =>
                  setEnergyType(event.target.value as EnergyType)
                }
              >
                {energyTypes.map((type) => (
                  <option key={type} value={type}>
                    {t(`energyRates.types.${type}`)}
                  </option>
                ))}
              </select>
              <label htmlFor={`energy-rate-${business.id}`}>
                {t("energyRates.rateField", {
                  currency: business.currencyCode,
                })}
              </label>
              <input
                id={`energy-rate-${business.id}`}
                required
                inputMode="decimal"
                value={rate}
                onChange={(event) => setRate(event.target.value)}
              />
              <p className="catalog-field-hint">
                {t("energyRates.decimalHint")}
              </p>
              <label htmlFor={`energy-provider-${business.id}`}>
                {t("energyRates.providerField")}
              </label>
              <input
                id={`energy-provider-${business.id}`}
                value={provider}
                onChange={(event) => setProvider(event.target.value)}
              />
              <label htmlFor={`energy-effective-at-${business.id}`}>
                {t("energyRates.effectiveAtField")}
              </label>
              <input
                id={`energy-effective-at-${business.id}`}
                type="datetime-local"
                value={effectiveAt}
                onChange={(event) => setEffectiveAt(event.target.value)}
              />
              <p className="catalog-field-hint">
                {t("energyRates.effectiveAtHint", {
                  timeZone: business.timeZone,
                })}
              </p>
              <label htmlFor={`energy-note-${business.id}`}>
                {t("energyRates.noteField")}
              </label>
              <textarea
                id={`energy-note-${business.id}`}
                rows={2}
                value={note}
                onChange={(event) => setNote(event.target.value)}
              />
              <button
                className="catalog-primary-button"
                type="submit"
                disabled={busyAction !== null}
              >
                {t(
                  busyAction === "create"
                    ? "energyRates.savingRate"
                    : "energyRates.saveRate",
                )}
              </button>
            </form>
          )}

          <div className="catalog-category-group">
            <h5>{t("energyRates.historyTitle")}</h5>
            <label htmlFor={`energy-filter-${business.id}`}>
              {t("energyRates.filterField")}
            </label>
            <select
              id={`energy-filter-${business.id}`}
              value={historyFilter}
              onChange={(event) =>
                void handleFilterHistory(
                  event.target.value as EnergyType | "ALL",
                )
              }
            >
              <option value="ALL">{t("energyRates.filterAll")}</option>
              {energyTypes.map((type) => (
                <option key={type} value={type}>
                  {t(`energyRates.types.${type}`)}
                </option>
              ))}
            </select>
            {history.length === 0 ? (
              <p className="catalog-muted">{t("energyRates.noHistory")}</p>
            ) : (
              <ol className="catalog-history-list">
                {history.map((entry) => (
                  <li key={entry.id}>
                    <strong>
                      {t(`energyRates.types.${entry.energyType}`)}: {entry.rate}{" "}
                      {entry.currencyCode}/{entry.unit}
                    </strong>
                    <span>
                      {t("energyRates.effectiveAt")}{" "}
                      {formatTimestamp(
                        entry.effectiveAt,
                        locale,
                        business.timeZone,
                      )}
                    </span>
                    {entry.provider && (
                      <span>
                        {t("energyRates.provider")}: {entry.provider}
                      </span>
                    )}
                    {entry.note && (
                      <span>
                        {t("energyRates.note")}: {entry.note}
                      </span>
                    )}
                  </li>
                ))}
              </ol>
            )}
          </div>
        </>
      )}
    </section>
  );
}

function RateSummaryBlock({
  label,
  rate,
  locale,
  timeZone,
}: {
  label: string;
  rate: EnergyRate | null;
  locale: string;
  timeZone: string;
}) {
  const { t } = useTranslation();

  return (
    <p>
      <span>{label}</span>
      {rate ? (
        <>
          <strong>
            {rate.rate} {rate.currencyCode}/{rate.unit}
          </strong>
          <span className="catalog-muted">
            {t("energyRates.effectiveAt")}{" "}
            {formatTimestamp(rate.effectiveAt, locale, timeZone)}
            {rate.provider ? ` · ${rate.provider}` : ""}
          </span>
        </>
      ) : (
        <span className="catalog-muted">{t("energyRates.noRate")}</span>
      )}
    </p>
  );
}
