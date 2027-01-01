import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import {
  BusinessRequestError,
  createBusiness,
  fetchBusinesses,
} from "./businesses";
import type { Business, CreateBusinessInput } from "./businesses";
import { CatalogPanel } from "../catalog/catalog-panel";
import { EnergyRatesPanel } from "../energy-rates/energy-rates-panel";
import { RecipesPanel } from "../recipes/recipes-panel";

type RequestFailure =
  { reason: "api"; statusCode: number } | { reason: "network" };

function getRequestFailure(error: unknown): RequestFailure {
  if (error instanceof BusinessRequestError) {
    return { reason: "api", statusCode: error.status };
  }

  return { reason: "network" };
}

function getFailureMessage(
  failure: RequestFailure,
  t: TFunction,
  action: "load" | "create",
): string {
  if (failure.reason === "api") {
    return t(`businesses.${action}ApiError`, {
      status: failure.statusCode,
    });
  }

  return t(`businesses.${action}NetworkError`);
}

type BusinessesPanelProps = {
  accessToken: string;
};

export function BusinessesPanel({ accessToken }: BusinessesPanelProps) {
  const { t } = useTranslation();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(
    null,
  );
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailure, setLoadFailure] = useState<RequestFailure | null>(null);
  const [name, setName] = useState("");
  const [currencyCode, setCurrencyCode] = useState("");
  const [timeZone, setTimeZone] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitFailure, setSubmitFailure] = useState<RequestFailure | null>(
    null,
  );

  useEffect(() => {
    const controller = new AbortController();

    void fetchBusinesses(accessToken, controller.signal)
      .then(setBusinesses)
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setLoadFailure(getRequestFailure(error));
        }
      })
      .finally(() => {
        if (!controller.signal.aborted) {
          setIsLoading(false);
        }
      });

    return () => controller.abort();
  }, [accessToken]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setSubmitFailure(null);

    const input: CreateBusinessInput = {
      name: name.trim(),
      currencyCode: currencyCode.trim().toUpperCase(),
      ...(timeZone.trim() ? { timeZone: timeZone.trim() } : {}),
    };

    try {
      const business = await createBusiness(accessToken, input);
      setLoadFailure(null);
      setBusinesses((current) => [...current, business]);
      setName("");
      setTimeZone("");
    } catch (error) {
      setSubmitFailure(getRequestFailure(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <section
      className="businesses-panel"
      aria-labelledby="businesses-title"
      aria-busy={isLoading || isSubmitting}
    >
      <header>
        <p className="eyebrow">{t("businesses.eyebrow")}</p>
        <h2 id="businesses-title">{t("businesses.title")}</h2>
        <p className="businesses-description">{t("businesses.description")}</p>
      </header>

      <div className="businesses-grid">
        <form className="business-form" onSubmit={handleSubmit}>
          <h3>{t("businesses.createTitle")}</h3>
          <label htmlFor="business-name">{t("businesses.nameLabel")}</label>
          <input
            id="business-name"
            name="name"
            autoComplete="organization"
            required
            value={name}
            onChange={(event) => setName(event.target.value)}
          />
          <label htmlFor="business-currency">
            {t("businesses.currencyLabel")}
          </label>
          <input
            id="business-currency"
            name="currencyCode"
            autoComplete="off"
            maxLength={3}
            pattern="[A-Za-z]{3}"
            required
            value={currencyCode}
            onChange={(event) =>
              setCurrencyCode(event.target.value.toUpperCase())
            }
          />
          <p className="field-hint">{t("businesses.currencyHint")}</p>
          <label htmlFor="business-time-zone">
            {t("businesses.timeZoneLabel")}
          </label>
          <input
            id="business-time-zone"
            name="timeZone"
            autoComplete="off"
            placeholder="America/Argentina/Buenos_Aires"
            value={timeZone}
            onChange={(event) => setTimeZone(event.target.value)}
          />
          <p className="field-hint">{t("businesses.timeZoneHint")}</p>
          {submitFailure && (
            <p className="auth-error" role="alert">
              {getFailureMessage(submitFailure, t, "create")}
            </p>
          )}
          <button className="auth-button" type="submit" disabled={isSubmitting}>
            {t(isSubmitting ? "businesses.creating" : "businesses.create")}
          </button>
        </form>

        <div className="business-list" aria-live="polite">
          <h3>{t("businesses.listTitle")}</h3>
          {isLoading && <p role="status">{t("businesses.loading")}</p>}
          {loadFailure && (
            <p className="auth-error" role="alert">
              {getFailureMessage(loadFailure, t, "load")}
            </p>
          )}
          {!isLoading && !loadFailure && businesses.length === 0 && (
            <p>{t("businesses.empty")}</p>
          )}
          {!isLoading && !loadFailure && businesses.length > 0 && (
            <ul>
              {businesses.map((business) => (
                <li className="business-list-item" key={business.id}>
                  <div className="business-list-item-details">
                    <strong>{business.name}</strong>
                    <span>{business.currencyCode}</span>
                    <span>{business.timeZone}</span>
                    <span>{t(`businesses.role.${business.role}`)}</span>
                  </div>
                  <button
                    className="catalog-secondary-button"
                    type="button"
                    onClick={() => setSelectedBusiness(business)}
                  >
                    {t("businesses.manageCatalog")}
                  </button>
                  <button
                    className="catalog-secondary-button"
                    type="button"
                    onClick={() => setSelectedBusiness(business)}
                  >
                    {t("businesses.manageRecipes")}
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
      {selectedBusiness && (
        <>
          <CatalogPanel
            key={`catalog-${selectedBusiness.id}`}
            accessToken={accessToken}
            business={selectedBusiness}
            onClose={() => setSelectedBusiness(null)}
          />
          <EnergyRatesPanel
            key={`energy-${selectedBusiness.id}`}
            accessToken={accessToken}
            business={selectedBusiness}
            onBusinessUpdated={(updated) => {
              setSelectedBusiness(updated);
              setBusinesses((current) =>
                current.map((item) =>
                  item.id === updated.id ? updated : item,
                ),
              );
            }}
          />
          <RecipesPanel
            key={`recipes-${selectedBusiness.id}`}
            accessToken={accessToken}
            business={selectedBusiness}
          />
        </>
      )}
    </section>
  );
}
