import { useEffect, useState } from "react";
import type { FormEvent, ReactNode } from "react";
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

export type BusinessesPanelContent = {
  businessSelector: ReactNode;
  createBusinessButton: ReactNode;
  createBusinessForm: ReactNode;
  workspace: ReactNode;
};

type BusinessesPanelProps = {
  accessToken: string;
  children: (content: BusinessesPanelContent) => ReactNode;
};

type BusinessSection = "catalog" | "recipes" | "energyRates";

export function BusinessesPanel({
  accessToken,
  children,
}: BusinessesPanelProps) {
  const { t } = useTranslation();
  const [businesses, setBusinesses] = useState<Business[]>([]);
  const [selectedBusiness, setSelectedBusiness] = useState<Business | null>(
    null,
  );
  const [activeBusinessSection, setActiveBusinessSection] =
    useState<BusinessSection>("catalog");
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailure, setLoadFailure] = useState<RequestFailure | null>(null);
  const [name, setName] = useState("");
  const [currencyCode, setCurrencyCode] = useState("");
  const [timeZone, setTimeZone] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitFailure, setSubmitFailure] = useState<RequestFailure | null>(
    null,
  );
  const [isCreateFormOpen, setIsCreateFormOpen] = useState(false);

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
      setSelectedBusiness(business);
      setActiveBusinessSection("catalog");
      setIsCreateFormOpen(false);
      setName("");
      setTimeZone("");
    } catch (error) {
      setSubmitFailure(getRequestFailure(error));
    } finally {
      setIsSubmitting(false);
    }
  }

  function openBusiness(business: Business, section: BusinessSection) {
    setSelectedBusiness(business);
    setActiveBusinessSection(section);
    setIsCreateFormOpen(false);
  }

  return children({
    businessSelector: (
      <div className="business-selector-wrap">
        <select
          className="business-select"
          aria-label={t("businesses.selectLabel")}
          value={selectedBusiness?.id ?? ""}
          disabled={isLoading || loadFailure !== null}
          onChange={(event) => {
            const business =
              businesses.find(({ id }) => id === event.target.value) ?? null;

            if (business) {
              openBusiness(business, "catalog");
            } else {
              setSelectedBusiness(null);
            }
          }}
        >
          <option value="">
            {isLoading
              ? t("businesses.loading")
              : businesses.length > 0
                ? t("businesses.selectPrompt")
                : t("businesses.empty")}
          </option>
          {businesses.map((business) => (
            <option key={business.id} value={business.id}>
              {business.name} ({business.currencyCode})
            </option>
          ))}
        </select>
        {loadFailure && (
          <p className="auth-error business-selector-error" role="alert">
            {getFailureMessage(loadFailure, t, "load")}
          </p>
        )}
      </div>
    ),
    createBusinessButton: (
      <button
        className="auth-button"
        type="button"
        onClick={() => setIsCreateFormOpen((open) => !open)}
        aria-expanded={isCreateFormOpen}
        aria-controls={isCreateFormOpen ? "business-create-panel" : undefined}
      >
        {t("businesses.createAction")}
      </button>
    ),
    createBusinessForm: isCreateFormOpen ? (
      <section
        id="business-create-panel"
        className="business-create-panel"
        aria-labelledby="business-create-title"
        aria-busy={isSubmitting}
      >
        <header className="business-create-header">
          <h2 id="business-create-title">{t("businesses.createTitle")}</h2>
          <button
            className="catalog-secondary-button"
            type="button"
            onClick={() => setIsCreateFormOpen(false)}
          >
            {t("businesses.cancel")}
          </button>
        </header>
        <form className="business-form" onSubmit={handleSubmit}>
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
      </section>
    ) : null,
    workspace: selectedBusiness ? (
      <section
        className="businesses-panel"
        aria-label={t("businesses.workspaceLabel", {
          name: selectedBusiness.name,
        })}
      >
        <nav
          className="business-section-nav"
          aria-label={t("businesses.sectionsLabel")}
        >
          <button
            type="button"
            aria-current={
              activeBusinessSection === "catalog" ? "page" : undefined
            }
            onClick={() => setActiveBusinessSection("catalog")}
          >
            {t("businesses.catalogSection")}
          </button>
          <button
            type="button"
            aria-current={
              activeBusinessSection === "recipes" ? "page" : undefined
            }
            onClick={() => setActiveBusinessSection("recipes")}
          >
            {t("businesses.recipesSection")}
          </button>
          <button
            type="button"
            aria-current={
              activeBusinessSection === "energyRates" ? "page" : undefined
            }
            onClick={() => setActiveBusinessSection("energyRates")}
          >
            {t("businesses.energyRatesSection")}
          </button>
        </nav>
        <div
          className="business-section-panel"
          hidden={activeBusinessSection !== "catalog"}
        >
          <CatalogPanel
            key={`catalog-${selectedBusiness.id}`}
            accessToken={accessToken}
            business={selectedBusiness}
          />
        </div>
        <div
          className="business-section-panel"
          hidden={activeBusinessSection !== "energyRates"}
        >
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
        </div>
        <div
          className="business-section-panel"
          hidden={activeBusinessSection !== "recipes"}
        >
          <RecipesPanel
            key={`recipes-${selectedBusiness.id}`}
            accessToken={accessToken}
            business={selectedBusiness}
          />
        </div>
      </section>
    ) : null,
  });
}
