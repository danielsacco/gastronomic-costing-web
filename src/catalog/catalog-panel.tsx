import { useEffect, useRef, useState } from "react";
import type { FormEvent } from "react";
import type { TFunction } from "i18next";
import { useTranslation } from "react-i18next";
import type { Business } from "../businesses/businesses";
import {
  addIngredientPrice,
  archiveIngredient,
  CatalogRequestError,
  createCategory,
  createIngredient,
  fetchCategories,
  fetchCompatibleUnits,
  fetchIngredient,
  fetchIngredientPrices,
  fetchIngredients,
  renameCategory,
  restoreIngredient,
  updateIngredient,
} from "./catalog";
import type {
  Category,
  CategoryType,
  CreateIngredientInput,
  Ingredient,
  IngredientPrice,
  IngredientUnit,
  UpdateIngredientInput,
} from "./catalog";
import "./catalog-panel.css";

type CatalogPanelProps = {
  accessToken: string;
  business: Business;
  onClose: () => void;
};

type RequestFailure =
  { reason: "api"; statusCode: number } | { reason: "network" };

type CatalogAction =
  | "load"
  | "createCategory"
  | "renameCategory"
  | "saveIngredient"
  | "addPrice"
  | "compatibleUnits"
  | "archiveIngredient"
  | "restoreIngredient"
  | "history";

type CompatibleUnitsState =
  | { status: "ready"; ingredientId: string; units: IngredientUnit[] }
  | { status: "error"; ingredientId: string };

type IngredientDraft = {
  name: string;
  purchaseUnit: IngredientUnit;
  packageQuantity: string;
  packagePrice: string;
  categoryId: string;
  effectiveAt: string;
  code: string;
  brand: string;
  description: string;
  source: string;
  note: string;
};

type PriceDraft = {
  ingredientId: string;
  purchaseUnit: IngredientUnit;
  packageQuantity: string;
  packagePrice: string;
  effectiveAt: string;
  source: string;
  note: string;
};

const units: IngredientUnit[] = ["kg", "g", "L", "mL", "cm³"];
const categoryTypes: CategoryType[] = ["INGREDIENT", "RECIPE"];

function getRequestFailure(error: unknown): RequestFailure {
  if (error instanceof CatalogRequestError) {
    return { reason: "api", statusCode: error.status };
  }

  return { reason: "network" };
}

function getActionFailureKey(action: CatalogAction, failure: RequestFailure) {
  return `catalog.errors.${action}${failure.reason === "api" ? "Api" : "Network"}`;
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

function toIsoDateTime(value: string): string | undefined {
  return value ? new Date(value).toISOString() : undefined;
}

function emptyIngredientDraft(): IngredientDraft {
  return {
    name: "",
    purchaseUnit: "kg",
    packageQuantity: "",
    packagePrice: "",
    categoryId: "",
    effectiveAt: "",
    code: "",
    brand: "",
    description: "",
    source: "",
    note: "",
  };
}

export function CatalogPanel({
  accessToken,
  business,
  onClose,
}: CatalogPanelProps) {
  const { i18n, t } = useTranslation();
  const locale = i18n.language.startsWith("es") ? "es-AR" : "en-AR";
  const canWrite = business.role !== "VIEWER";
  const [categories, setCategories] = useState<Category[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailure, setLoadFailure] = useState<RequestFailure | null>(null);
  const [requestFailure, setRequestFailure] = useState<{
    action: CatalogAction;
    failure: RequestFailure;
  } | null>(null);
  const [busyAction, setBusyAction] = useState<CatalogAction | null>(null);
  const [categoryName, setCategoryName] = useState("");
  const [categoryType, setCategoryType] = useState<CategoryType>("INGREDIENT");
  const [editingCategoryId, setEditingCategoryId] = useState<string | null>(
    null,
  );
  const [categoryNameDraft, setCategoryNameDraft] = useState("");
  const [ingredientDraft, setIngredientDraft] =
    useState<IngredientDraft>(emptyIngredientDraft);
  const [editingIngredientId, setEditingIngredientId] = useState<string | null>(
    null,
  );
  const [priceDraft, setPriceDraft] = useState<PriceDraft | null>(null);
  const [compatibleUnitsState, setCompatibleUnitsState] =
    useState<CompatibleUnitsState | null>(null);
  const [includeArchived, setIncludeArchived] = useState(false);
  const ingredientsAbortRef = useRef<AbortController | null>(null);
  const [priceHistory, setPriceHistory] = useState<
    Record<string, IngredientPrice[]>
  >({});
  const [expandedHistoryId, setExpandedHistoryId] = useState<string | null>(
    null,
  );
  const [loadingHistoryId, setLoadingHistoryId] = useState<string | null>(null);
  const [historyFailureId, setHistoryFailureId] = useState<string | null>(null);

  useEffect(() => {
    return () => ingredientsAbortRef.current?.abort();
  }, []);

  const priceDraftIngredientId = priceDraft?.ingredientId ?? null;
  useEffect(() => {
    if (!priceDraftIngredientId) {
      return;
    }

    const controller = new AbortController();

    void fetchCompatibleUnits(
      accessToken,
      business.id,
      priceDraftIngredientId,
      controller.signal,
    )
      .then((compatibleUnits) => {
        setCompatibleUnitsState({
          status: "ready",
          ingredientId: priceDraftIngredientId,
          units: compatibleUnits,
        });
        setPriceDraft((current) =>
          current &&
          current.ingredientId === priceDraftIngredientId &&
          !compatibleUnits.includes(current.purchaseUnit)
            ? {
                ...current,
                purchaseUnit: compatibleUnits[0] ?? current.purchaseUnit,
              }
            : current,
        );
      })
      .catch((error: unknown) => {
        if (controller.signal.aborted) {
          return;
        }
        setCompatibleUnitsState({
          status: "error",
          ingredientId: priceDraftIngredientId,
        });
        setRequestFailure({
          action: "compatibleUnits",
          failure: getRequestFailure(error),
        });
      });

    return () => controller.abort();
  }, [accessToken, business.id, priceDraftIngredientId]);

  useEffect(() => {
    const controller = new AbortController();

    void Promise.all([
      fetchCategories(accessToken, business.id, controller.signal),
      fetchIngredients(accessToken, business.id, controller.signal),
    ])
      .then(([nextCategories, nextIngredients]) => {
        setCategories(nextCategories);
        setIngredients(nextIngredients);
      })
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
  }, [accessToken, business.id]);

  function reportFailure(action: CatalogAction, error: unknown) {
    setRequestFailure({ action, failure: getRequestFailure(error) });
  }

  function resetIngredientDraft() {
    setEditingIngredientId(null);
    setIngredientDraft(emptyIngredientDraft());
  }

  async function handleCreateCategory(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusyAction("createCategory");
    setRequestFailure(null);

    try {
      const category = await createCategory(accessToken, business.id, {
        name: categoryName.trim(),
        type: categoryType,
      });
      setCategories((current) => [...current, category]);
      setCategoryName("");
    } catch (error) {
      reportFailure("createCategory", error);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRenameCategory(
    event: FormEvent<HTMLFormElement>,
    categoryId: string,
  ) {
    event.preventDefault();
    setBusyAction("renameCategory");
    setRequestFailure(null);

    try {
      const category = await renameCategory(
        accessToken,
        business.id,
        categoryId,
        categoryNameDraft.trim(),
      );
      setCategories((current) =>
        current.map((item) => (item.id === category.id ? category : item)),
      );
      setEditingCategoryId(null);
      setCategoryNameDraft("");
    } catch (error) {
      reportFailure("renameCategory", error);
    } finally {
      setBusyAction(null);
    }
  }

  function startEditingIngredient(ingredient: Ingredient) {
    setEditingIngredientId(ingredient.id);
    setIngredientDraft({
      name: ingredient.name,
      purchaseUnit:
        ingredient.currentPrice?.purchaseUnit ?? ingredient.purchaseUnit,
      packageQuantity: "",
      packagePrice: "",
      categoryId: ingredient.categoryId ?? "",
      effectiveAt: "",
      code: ingredient.code ?? "",
      brand: ingredient.brand ?? "",
      description: ingredient.description ?? "",
      source: "",
      note: "",
    });
    setPriceDraft(null);
  }

  async function handleToggleIncludeArchived(nextIncludeArchived: boolean) {
    ingredientsAbortRef.current?.abort();
    const controller = new AbortController();
    ingredientsAbortRef.current = controller;
    setIncludeArchived(nextIncludeArchived);
    setBusyAction("load");
    setRequestFailure(null);

    try {
      const nextIngredients = await fetchIngredients(
        accessToken,
        business.id,
        controller.signal,
        nextIncludeArchived,
      );
      setIngredients(nextIngredients);
    } catch (error) {
      if (!controller.signal.aborted) {
        reportFailure("load", error);
      }
    } finally {
      if (!controller.signal.aborted) {
        setBusyAction(null);
      }
    }
  }

  async function handleArchiveIngredient(ingredientId: string) {
    setBusyAction("archiveIngredient");
    setRequestFailure(null);

    try {
      const archived = await archiveIngredient(
        accessToken,
        business.id,
        ingredientId,
      );
      setIngredients((current) =>
        includeArchived
          ? current.map((item) => (item.id === archived.id ? archived : item))
          : current.filter((item) => item.id !== archived.id),
      );
      if (editingIngredientId === ingredientId) {
        resetIngredientDraft();
      }
      if (priceDraft?.ingredientId === ingredientId) {
        setPriceDraft(null);
      }
    } catch (error) {
      reportFailure("archiveIngredient", error);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRestoreIngredient(ingredientId: string) {
    setBusyAction("restoreIngredient");
    setRequestFailure(null);

    try {
      const restored = await restoreIngredient(
        accessToken,
        business.id,
        ingredientId,
      );
      setIngredients((current) =>
        current.map((item) => (item.id === restored.id ? restored : item)),
      );
    } catch (error) {
      reportFailure("restoreIngredient", error);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleSaveIngredient(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusyAction("saveIngredient");
    setRequestFailure(null);

    try {
      if (editingIngredientId) {
        const input: UpdateIngredientInput = {
          name: ingredientDraft.name.trim(),
          code: ingredientDraft.code.trim() || null,
          brand: ingredientDraft.brand.trim() || null,
          description: ingredientDraft.description.trim() || null,
          categoryId: ingredientDraft.categoryId || null,
        };
        const ingredient = await updateIngredient(
          accessToken,
          business.id,
          editingIngredientId,
          input,
        );
        setIngredients((current) =>
          current.map((item) =>
            item.id === ingredient.id ? ingredient : item,
          ),
        );
      } else {
        const effectiveAt = toIsoDateTime(ingredientDraft.effectiveAt);
        const input: CreateIngredientInput = {
          name: ingredientDraft.name.trim(),
          purchaseUnit: ingredientDraft.purchaseUnit,
          packageQuantity: ingredientDraft.packageQuantity.trim(),
          packagePrice: ingredientDraft.packagePrice.trim(),
          ...(effectiveAt ? { effectiveAt } : {}),
          ...(ingredientDraft.categoryId
            ? { categoryId: ingredientDraft.categoryId }
            : {}),
          ...(ingredientDraft.code.trim()
            ? { code: ingredientDraft.code.trim() }
            : {}),
          ...(ingredientDraft.brand.trim()
            ? { brand: ingredientDraft.brand.trim() }
            : {}),
          ...(ingredientDraft.description.trim()
            ? { description: ingredientDraft.description.trim() }
            : {}),
          ...(ingredientDraft.source.trim()
            ? { source: ingredientDraft.source.trim() }
            : {}),
          ...(ingredientDraft.note.trim()
            ? { note: ingredientDraft.note.trim() }
            : {}),
        };
        const ingredient = await createIngredient(
          accessToken,
          business.id,
          input,
        );
        setIngredients((current) => [...current, ingredient]);
      }

      resetIngredientDraft();
    } catch (error) {
      reportFailure("saveIngredient", error);
    } finally {
      setBusyAction(null);
    }
  }

  async function handleAddPrice(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!priceDraft) {
      return;
    }

    setBusyAction("addPrice");
    setRequestFailure(null);
    try {
      const effectiveAt = toIsoDateTime(priceDraft.effectiveAt);
      await addIngredientPrice(
        accessToken,
        business.id,
        priceDraft.ingredientId,
        {
          purchaseUnit: priceDraft.purchaseUnit,
          packageQuantity: priceDraft.packageQuantity.trim(),
          packagePrice: priceDraft.packagePrice.trim(),
          ...(effectiveAt ? { effectiveAt } : {}),
          ...(priceDraft.source.trim()
            ? { source: priceDraft.source.trim() }
            : {}),
          ...(priceDraft.note.trim() ? { note: priceDraft.note.trim() } : {}),
        },
      );
      try {
        const ingredient = await fetchIngredient(
          accessToken,
          business.id,
          priceDraft.ingredientId,
        );
        setIngredients((current) =>
          current.map((item) =>
            item.id === ingredient.id ? ingredient : item,
          ),
        );
      } catch (error) {
        reportFailure("load", error);
      }
      setPriceHistory((current) => {
        const next = { ...current };
        delete next[priceDraft.ingredientId];
        return next;
      });
      setHistoryFailureId(null);
      setExpandedHistoryId((current) =>
        current === priceDraft.ingredientId ? null : current,
      );
      setPriceDraft(null);
    } catch (error) {
      reportFailure("addPrice", error);
    } finally {
      setBusyAction(null);
    }
  }

  async function togglePriceHistory(ingredientId: string) {
    if (expandedHistoryId === ingredientId) {
      setExpandedHistoryId(null);
      return;
    }

    setExpandedHistoryId(ingredientId);
    if (priceHistory[ingredientId]) {
      return;
    }

    setLoadingHistoryId(ingredientId);
    setHistoryFailureId(null);
    setRequestFailure(null);
    try {
      const history = await fetchIngredientPrices(
        accessToken,
        business.id,
        ingredientId,
      );
      setPriceHistory((current) => ({ ...current, [ingredientId]: history }));
    } catch (error) {
      setHistoryFailureId(ingredientId);
      reportFailure("history", error);
    } finally {
      setLoadingHistoryId(null);
    }
  }

  function startAddingPrice(ingredient: Ingredient) {
    setEditingIngredientId(null);
    setIngredientDraft(emptyIngredientDraft());
    setRequestFailure(null);
    setCompatibleUnitsState(null);
    setPriceDraft({
      ingredientId: ingredient.id,
      purchaseUnit:
        ingredient.currentPrice?.purchaseUnit ?? ingredient.purchaseUnit,
      packageQuantity: ingredient.currentPrice?.packageQuantity ?? "",
      packagePrice: ingredient.currentPrice?.packagePrice ?? "",
      effectiveAt: "",
      source: "",
      note: "",
    });
  }

  const categoryNameById = new Map(
    categories.map((category) => [category.id, category.name]),
  );

  return (
    <section
      className="catalog-panel"
      aria-labelledby="catalog-title"
      aria-busy={isLoading || busyAction !== null}
    >
      <header className="catalog-header">
        <div>
          <p className="eyebrow">{t("catalog.eyebrow")}</p>
          <h3 id="catalog-title">
            {t("catalog.title", { name: business.name })}
          </h3>
          <p className="catalog-description">
            {t("catalog.description", {
              currency: business.currencyCode,
            })}
          </p>
        </div>
        <button
          className="catalog-secondary-button"
          type="button"
          onClick={onClose}
        >
          {t("catalog.close")}
        </button>
      </header>

      {loadFailure && (
        <p className="catalog-error" role="alert">
          {t(getActionFailureKey("load", loadFailure), {
            status:
              loadFailure.reason === "api" ? loadFailure.statusCode : undefined,
          })}
        </p>
      )}
      {requestFailure && (
        <p className="catalog-error" role="alert">
          {t(
            getActionFailureKey(requestFailure.action, requestFailure.failure),
            {
              status:
                requestFailure.failure.reason === "api"
                  ? requestFailure.failure.statusCode
                  : undefined,
            },
          )}
        </p>
      )}
      {isLoading && <p role="status">{t("catalog.loading")}</p>}

      {!isLoading && !loadFailure && (
        <>
          <section
            className="catalog-section"
            aria-labelledby="categories-title"
          >
            <header className="catalog-section-header">
              <div>
                <h4 id="categories-title">{t("catalog.categoriesTitle")}</h4>
                <p>{t("catalog.categoriesDescription")}</p>
              </div>
            </header>
            <div className="catalog-category-grid">
              {categoryTypes.map((type) => (
                <div className="catalog-category-group" key={type}>
                  <h5>{t(`catalog.categoryTypes.${type}`)}</h5>
                  {categories.filter((category) => category.type === type)
                    .length === 0 ? (
                    <p className="catalog-muted">{t("catalog.noCategories")}</p>
                  ) : (
                    <ul className="catalog-category-list">
                      {categories
                        .filter((category) => category.type === type)
                        .map((category) => (
                          <li key={category.id}>
                            {editingCategoryId === category.id ? (
                              <form
                                className="catalog-inline-form"
                                onSubmit={(event) =>
                                  void handleRenameCategory(event, category.id)
                                }
                              >
                                <label
                                  className="visually-hidden"
                                  htmlFor={`category-name-${category.id}`}
                                >
                                  {t("catalog.categoryName")}
                                </label>
                                <input
                                  id={`category-name-${category.id}`}
                                  required
                                  value={categoryNameDraft}
                                  onChange={(event) =>
                                    setCategoryNameDraft(event.target.value)
                                  }
                                />
                                <button
                                  className="catalog-small-button"
                                  type="submit"
                                  disabled={busyAction !== null}
                                >
                                  {t("catalog.save")}
                                </button>
                                <button
                                  className="catalog-text-button"
                                  type="button"
                                  onClick={() => setEditingCategoryId(null)}
                                >
                                  {t("catalog.cancel")}
                                </button>
                              </form>
                            ) : (
                              <>
                                <span>{category.name}</span>
                                {canWrite && (
                                  <button
                                    className="catalog-text-button"
                                    type="button"
                                    onClick={() => {
                                      setEditingCategoryId(category.id);
                                      setCategoryNameDraft(category.name);
                                    }}
                                  >
                                    {t("catalog.rename")}
                                  </button>
                                )}
                              </>
                            )}
                          </li>
                        ))}
                    </ul>
                  )}
                </div>
              ))}
            </div>

            {canWrite && (
              <form
                className="catalog-form catalog-category-form"
                onSubmit={(event) => void handleCreateCategory(event)}
              >
                <h5>{t("catalog.createCategoryTitle")}</h5>
                <label htmlFor={`category-new-name-${business.id}`}>
                  {t("catalog.categoryName")}
                </label>
                <input
                  id={`category-new-name-${business.id}`}
                  required
                  value={categoryName}
                  onChange={(event) => setCategoryName(event.target.value)}
                />
                <label htmlFor={`category-new-type-${business.id}`}>
                  {t("catalog.categoryType")}
                </label>
                <select
                  id={`category-new-type-${business.id}`}
                  value={categoryType}
                  onChange={(event) =>
                    setCategoryType(event.target.value as CategoryType)
                  }
                >
                  {categoryTypes.map((type) => (
                    <option key={type} value={type}>
                      {t(`catalog.categoryTypes.${type}`)}
                    </option>
                  ))}
                </select>
                <button
                  className="catalog-primary-button"
                  type="submit"
                  disabled={busyAction !== null}
                >
                  {t(
                    busyAction === "createCategory"
                      ? "catalog.creatingCategory"
                      : "catalog.createCategory",
                  )}
                </button>
              </form>
            )}
          </section>

          <section
            className="catalog-section"
            aria-labelledby="ingredients-title"
          >
            <header className="catalog-section-header">
              <div>
                <h4 id="ingredients-title">{t("catalog.ingredientsTitle")}</h4>
                <p>{t("catalog.ingredientsDescription")}</p>
              </div>
              <label className="catalog-archive-toggle">
                <input
                  type="checkbox"
                  checked={includeArchived}
                  onChange={(event) =>
                    void handleToggleIncludeArchived(event.target.checked)
                  }
                />
                <span>{t("catalog.showArchived")}</span>
              </label>
            </header>
            {ingredients.length === 0 ? (
              <p className="catalog-muted">{t("catalog.noIngredients")}</p>
            ) : (
              <ul className="catalog-ingredient-list">
                {ingredients.map((ingredient) => {
                  const isArchived = ingredient.archivedAt !== null;
                  const isPriceDraftForIngredient =
                    priceDraft?.ingredientId === ingredient.id;
                  const isCompatibleUnitsReady =
                    isPriceDraftForIngredient &&
                    compatibleUnitsState?.status === "ready" &&
                    compatibleUnitsState.ingredientId === ingredient.id;
                  const isCompatibleUnitsError =
                    isPriceDraftForIngredient &&
                    compatibleUnitsState?.status === "error" &&
                    compatibleUnitsState.ingredientId === ingredient.id;
                  const isCompatibleUnitsLoading =
                    isPriceDraftForIngredient &&
                    !isCompatibleUnitsReady &&
                    !isCompatibleUnitsError;
                  const selectableUnits = isCompatibleUnitsReady
                    ? compatibleUnitsState.units
                    : isPriceDraftForIngredient
                      ? [priceDraft.purchaseUnit]
                      : [];

                  return (
                    <li className="catalog-ingredient-card" key={ingredient.id}>
                      <header className="catalog-ingredient-header">
                        <div>
                          <div className="catalog-ingredient-title-row">
                            <h5>{ingredient.name}</h5>
                            {isArchived && (
                              <span className="catalog-archived-badge">
                                {t("catalog.archivedBadge")}
                              </span>
                            )}
                          </div>
                          <p className="catalog-muted">
                            {ingredient.categoryId
                              ? (categoryNameById.get(ingredient.categoryId) ??
                                t("catalog.unknownCategory"))
                              : t("catalog.uncategorized")}
                            {ingredient.brand ? ` · ${ingredient.brand}` : ""}
                          </p>
                        </div>
                        {canWrite && (
                          <div className="catalog-card-actions">
                            {isArchived ? (
                              <button
                                className="catalog-text-button"
                                type="button"
                                disabled={busyAction !== null}
                                onClick={() =>
                                  void handleRestoreIngredient(ingredient.id)
                                }
                              >
                                {t("catalog.restore")}
                              </button>
                            ) : (
                              <>
                                <button
                                  className="catalog-text-button"
                                  type="button"
                                  disabled={busyAction !== null}
                                  onClick={() =>
                                    startEditingIngredient(ingredient)
                                  }
                                >
                                  {t("catalog.edit")}
                                </button>
                                <button
                                  className="catalog-text-button"
                                  type="button"
                                  disabled={busyAction !== null}
                                  onClick={() => startAddingPrice(ingredient)}
                                >
                                  {t("catalog.addPrice")}
                                </button>
                                <button
                                  className="catalog-text-button"
                                  type="button"
                                  disabled={busyAction !== null}
                                  onClick={() =>
                                    void handleArchiveIngredient(ingredient.id)
                                  }
                                >
                                  {t("catalog.archive")}
                                </button>
                              </>
                            )}
                          </div>
                        )}
                      </header>
                      <div className="catalog-price-summary">
                        {ingredient.currentPrice ? (
                          <>
                            <p>
                              <span>{t("catalog.packagePrice")}</span>
                              <strong>
                                {ingredient.currentPrice.packagePrice}{" "}
                                {ingredient.currentPrice.currencyCode}
                              </strong>
                            </p>
                            <p>
                              <span>{t("catalog.packageSize")}</span>
                              <strong>
                                {ingredient.currentPrice.packageQuantity}{" "}
                                {ingredient.currentPrice.purchaseUnit}
                              </strong>
                            </p>
                            <p>
                              <span>{t("catalog.unitCost")}</span>
                              <strong>
                                {ingredient.currentPrice.unitCost}{" "}
                                {ingredient.currentPrice.currencyCode}/
                                {ingredient.currentPrice.purchaseUnit}
                              </strong>
                            </p>
                            <p>
                              <span>{t("catalog.effectiveAt")}</span>
                              <strong>
                                {formatTimestamp(
                                  ingredient.currentPrice.effectiveAt,
                                  locale,
                                  business.timeZone,
                                )}
                              </strong>
                            </p>
                          </>
                        ) : (
                          <p className="catalog-muted">
                            {t("catalog.noCurrentPrice")}
                          </p>
                        )}
                      </div>
                      {ingredient.description && (
                        <p className="catalog-ingredient-description">
                          {ingredient.description}
                        </p>
                      )}

                      {priceDraft?.ingredientId === ingredient.id && (
                        <form
                          className="catalog-form catalog-edit-form"
                          onSubmit={(event) => void handleAddPrice(event)}
                        >
                          <h6>{t("catalog.addPriceTitle")}</h6>
                          {isCompatibleUnitsLoading && (
                            <p role="status">
                              {t("catalog.loadingCompatibleUnits")}
                            </p>
                          )}
                          {isCompatibleUnitsError && (
                            <p className="catalog-error" role="alert">
                              {t("catalog.compatibleUnitsUnavailable")}
                            </p>
                          )}
                          <label htmlFor={`price-unit-${ingredient.id}`}>
                            {t("catalog.purchaseUnit")}
                          </label>
                          <select
                            id={`price-unit-${ingredient.id}`}
                            disabled={
                              !isCompatibleUnitsReady || busyAction !== null
                            }
                            value={priceDraft.purchaseUnit}
                            onChange={(event) =>
                              setPriceDraft({
                                ...priceDraft,
                                purchaseUnit: event.target
                                  .value as IngredientUnit,
                              })
                            }
                          >
                            {selectableUnits.map((unit) => (
                              <option key={unit} value={unit}>
                                {unit}
                              </option>
                            ))}
                          </select>
                          <label htmlFor={`price-quantity-${ingredient.id}`}>
                            {t("catalog.packageQuantity")}
                          </label>
                          <input
                            id={`price-quantity-${ingredient.id}`}
                            required
                            inputMode="decimal"
                            value={priceDraft.packageQuantity}
                            onChange={(event) =>
                              setPriceDraft({
                                ...priceDraft,
                                packageQuantity: event.target.value,
                              })
                            }
                          />
                          <label htmlFor={`price-total-${ingredient.id}`}>
                            {t("catalog.totalPackagePrice")}
                          </label>
                          <input
                            id={`price-total-${ingredient.id}`}
                            required
                            inputMode="decimal"
                            value={priceDraft.packagePrice}
                            onChange={(event) =>
                              setPriceDraft({
                                ...priceDraft,
                                packagePrice: event.target.value,
                              })
                            }
                          />
                          <p className="catalog-field-hint">
                            {t("catalog.decimalHint")}
                          </p>
                          <label htmlFor={`price-source-${ingredient.id}`}>
                            {t("catalog.source")}
                          </label>
                          <input
                            id={`price-source-${ingredient.id}`}
                            value={priceDraft.source}
                            onChange={(event) =>
                              setPriceDraft({
                                ...priceDraft,
                                source: event.target.value,
                              })
                            }
                          />
                          <label htmlFor={`price-note-${ingredient.id}`}>
                            {t("catalog.note")}
                          </label>
                          <textarea
                            id={`price-note-${ingredient.id}`}
                            rows={2}
                            value={priceDraft.note}
                            onChange={(event) =>
                              setPriceDraft({
                                ...priceDraft,
                                note: event.target.value,
                              })
                            }
                          />
                          <label
                            htmlFor={`price-effective-at-${ingredient.id}`}
                          >
                            {t("catalog.effectiveAtField")}
                          </label>
                          <input
                            id={`price-effective-at-${ingredient.id}`}
                            type="datetime-local"
                            value={priceDraft.effectiveAt}
                            onChange={(event) =>
                              setPriceDraft({
                                ...priceDraft,
                                effectiveAt: event.target.value,
                              })
                            }
                          />
                          <p className="catalog-field-hint">
                            {t("catalog.priceEffectiveNow")}
                          </p>
                          <div className="catalog-form-actions">
                            <button
                              className="catalog-primary-button"
                              type="submit"
                              disabled={
                                !isCompatibleUnitsReady || busyAction !== null
                              }
                            >
                              {t(
                                busyAction === "addPrice"
                                  ? "catalog.addingPrice"
                                  : "catalog.savePrice",
                              )}
                            </button>
                            <button
                              className="catalog-secondary-button"
                              type="button"
                              onClick={() => setPriceDraft(null)}
                            >
                              {t("catalog.cancel")}
                            </button>
                          </div>
                        </form>
                      )}

                      <div className="catalog-history">
                        <button
                          className="catalog-text-button"
                          type="button"
                          aria-expanded={expandedHistoryId === ingredient.id}
                          onClick={() => void togglePriceHistory(ingredient.id)}
                        >
                          {t(
                            expandedHistoryId === ingredient.id
                              ? "catalog.hideHistory"
                              : "catalog.showHistory",
                          )}
                        </button>
                        {expandedHistoryId === ingredient.id && (
                          <div aria-live="polite">
                            {loadingHistoryId === ingredient.id ? (
                              <p role="status">{t("catalog.loadingHistory")}</p>
                            ) : historyFailureId === ingredient.id ? (
                              <p className="catalog-muted">
                                {t("catalog.historyUnavailable")}
                              </p>
                            ) : priceHistory[ingredient.id]?.length ? (
                              <ol className="catalog-history-list">
                                {priceHistory[ingredient.id].map((price) => (
                                  <li key={price.id}>
                                    <strong>
                                      {price.packagePrice} {price.currencyCode}
                                    </strong>
                                    <span>
                                      {price.packageQuantity}{" "}
                                      {price.purchaseUnit}
                                    </span>
                                    <span>
                                      {t("catalog.effectiveAt")}{" "}
                                      {formatTimestamp(
                                        price.effectiveAt,
                                        locale,
                                        business.timeZone,
                                      )}
                                    </span>
                                    {price.source && (
                                      <span>{price.source}</span>
                                    )}
                                    {price.note && <span>{price.note}</span>}
                                  </li>
                                ))}
                              </ol>
                            ) : (
                              <p className="catalog-muted">
                                {t("catalog.noPriceHistory")}
                              </p>
                            )}
                          </div>
                        )}
                      </div>
                    </li>
                  );
                })}
              </ul>
            )}

            {canWrite && (
              <form
                className="catalog-form catalog-ingredient-form"
                onSubmit={(event) => void handleSaveIngredient(event)}
              >
                <h5>
                  {t(
                    editingIngredientId
                      ? "catalog.editIngredientTitle"
                      : "catalog.createIngredientTitle",
                  )}
                </h5>
                <IngredientMetadataFields
                  businessId={business.id}
                  categories={categories}
                  draft={ingredientDraft}
                  setDraft={setIngredientDraft}
                  t={t}
                />
                {!editingIngredientId && (
                  <>
                    <label htmlFor={`new-unit-${business.id}`}>
                      {t("catalog.purchaseUnit")}
                    </label>
                    <select
                      id={`new-unit-${business.id}`}
                      value={ingredientDraft.purchaseUnit}
                      onChange={(event) =>
                        setIngredientDraft({
                          ...ingredientDraft,
                          purchaseUnit: event.target.value as IngredientUnit,
                        })
                      }
                    >
                      {units.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                    <label htmlFor={`new-quantity-${business.id}`}>
                      {t("catalog.packageQuantity")}
                    </label>
                    <input
                      id={`new-quantity-${business.id}`}
                      required
                      inputMode="decimal"
                      value={ingredientDraft.packageQuantity}
                      onChange={(event) =>
                        setIngredientDraft({
                          ...ingredientDraft,
                          packageQuantity: event.target.value,
                        })
                      }
                    />
                    <label htmlFor={`new-total-${business.id}`}>
                      {t("catalog.totalPackagePrice")}
                    </label>
                    <input
                      id={`new-total-${business.id}`}
                      required
                      inputMode="decimal"
                      value={ingredientDraft.packagePrice}
                      onChange={(event) =>
                        setIngredientDraft({
                          ...ingredientDraft,
                          packagePrice: event.target.value,
                        })
                      }
                    />
                    <label htmlFor={`new-effective-at-${business.id}`}>
                      {t("catalog.effectiveAtField")}
                    </label>
                    <input
                      id={`new-effective-at-${business.id}`}
                      type="datetime-local"
                      value={ingredientDraft.effectiveAt}
                      onChange={(event) =>
                        setIngredientDraft({
                          ...ingredientDraft,
                          effectiveAt: event.target.value,
                        })
                      }
                    />
                    <p className="catalog-field-hint">
                      {t("catalog.initialEffectiveAtHint")}
                    </p>
                    <p className="catalog-field-hint">
                      {t("catalog.decimalHint")}
                    </p>
                    <p className="catalog-field-hint">
                      {t("catalog.initialPriceHint", {
                        currency: business.currencyCode,
                      })}
                    </p>
                    <label htmlFor={`new-source-${business.id}`}>
                      {t("catalog.source")}
                    </label>
                    <input
                      id={`new-source-${business.id}`}
                      value={ingredientDraft.source}
                      onChange={(event) =>
                        setIngredientDraft({
                          ...ingredientDraft,
                          source: event.target.value,
                        })
                      }
                    />
                    <label htmlFor={`new-note-${business.id}`}>
                      {t("catalog.note")}
                    </label>
                    <textarea
                      id={`new-note-${business.id}`}
                      rows={2}
                      value={ingredientDraft.note}
                      onChange={(event) =>
                        setIngredientDraft({
                          ...ingredientDraft,
                          note: event.target.value,
                        })
                      }
                    />
                  </>
                )}
                <div className="catalog-form-actions">
                  <button
                    className="catalog-primary-button"
                    type="submit"
                    disabled={busyAction !== null}
                  >
                    {t(
                      busyAction === "saveIngredient"
                        ? "catalog.saving"
                        : editingIngredientId
                          ? "catalog.save"
                          : "catalog.createIngredient",
                    )}
                  </button>
                  {editingIngredientId && (
                    <button
                      className="catalog-secondary-button"
                      type="button"
                      onClick={resetIngredientDraft}
                    >
                      {t("catalog.cancel")}
                    </button>
                  )}
                </div>
              </form>
            )}
          </section>
        </>
      )}
    </section>
  );
}

type IngredientMetadataFieldsProps = {
  businessId: string;
  categories: Category[];
  draft: IngredientDraft;
  setDraft: (draft: IngredientDraft) => void;
  t: TFunction;
};

function IngredientMetadataFields({
  businessId,
  categories,
  draft,
  setDraft,
  t,
}: IngredientMetadataFieldsProps) {
  return (
    <>
      <label htmlFor={`ingredient-name-${businessId}`}>
        {t("catalog.name")}
      </label>
      <input
        id={`ingredient-name-${businessId}`}
        required
        value={draft.name}
        onChange={(event) => setDraft({ ...draft, name: event.target.value })}
      />
      <label htmlFor={`ingredient-category-${businessId}`}>
        {t("catalog.category")}
      </label>
      <select
        id={`ingredient-category-${businessId}`}
        value={draft.categoryId}
        onChange={(event) =>
          setDraft({ ...draft, categoryId: event.target.value })
        }
      >
        <option value="">{t("catalog.uncategorized")}</option>
        {categories
          .filter((category) => category.type === "INGREDIENT")
          .map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
      </select>
      <label htmlFor={`ingredient-code-${businessId}`}>
        {t("catalog.code")}
      </label>
      <input
        id={`ingredient-code-${businessId}`}
        value={draft.code}
        onChange={(event) => setDraft({ ...draft, code: event.target.value })}
      />
      <label htmlFor={`ingredient-brand-${businessId}`}>
        {t("catalog.brand")}
      </label>
      <input
        id={`ingredient-brand-${businessId}`}
        value={draft.brand}
        onChange={(event) => setDraft({ ...draft, brand: event.target.value })}
      />
      <label htmlFor={`ingredient-description-${businessId}`}>
        {t("catalog.descriptionField")}
      </label>
      <textarea
        id={`ingredient-description-${businessId}`}
        rows={3}
        value={draft.description}
        onChange={(event) =>
          setDraft({ ...draft, description: event.target.value })
        }
      />
    </>
  );
}
