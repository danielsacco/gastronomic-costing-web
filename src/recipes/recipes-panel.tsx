import { useEffect, useState } from "react";
import type { FormEvent } from "react";
import { useTranslation } from "react-i18next";
import type { Business } from "../businesses/businesses";
import {
  CatalogRequestError,
  fetchCategories,
  fetchIngredients,
} from "../catalog/catalog";
import type { Category, Ingredient } from "../catalog/catalog";
import {
  archiveRecipe,
  createRecipe,
  fetchRecipeImage,
  fetchRecipes,
  RecipeRequestError,
  removeRecipeImage,
  updateRecipe,
  uploadRecipeImage,
} from "./recipes";
import type {
  CreateRecipeInput,
  Recipe,
  RecipeIngredientInput,
} from "./recipes";
import "./recipes-panel.css";

type RecipesPanelProps = {
  accessToken: string;
  business: Business;
};

type RequestFailure =
  { reason: "api"; statusCode: number } | { reason: "network" };
type RecipeAction = "load" | "save" | "archive" | "image";
type IngredientDraft = RecipeIngredientInput;
type ExpenseDraft = { description: string; amount: string };
type RecipeDraft = {
  name: string;
  description: string;
  servingYield: string;
  categoryId: string;
  notes: string;
  ingredients: IngredientDraft[];
  steps: string[];
  expenses: ExpenseDraft[];
};

const massUnits: RecipeIngredientInput["unit"][] = ["kg", "g"];
const volumeUnits: RecipeIngredientInput["unit"][] = ["L", "mL", "cm³"];

function emptyDraft(): RecipeDraft {
  return {
    name: "",
    description: "",
    servingYield: "1",
    categoryId: "",
    notes: "",
    ingredients: [{ ingredientId: "", quantity: "", unit: "kg" }],
    steps: [],
    expenses: [],
  };
}

function getRequestFailure(error: unknown): RequestFailure {
  if (
    error instanceof RecipeRequestError ||
    error instanceof CatalogRequestError
  ) {
    return { reason: "api", statusCode: error.status };
  }

  return { reason: "network" };
}

function getCompatibleUnits(ingredient: Ingredient | undefined) {
  if (!ingredient) return massUnits;
  return ingredient.purchaseUnit === "kg" || ingredient.purchaseUnit === "g"
    ? massUnits
    : volumeUnits;
}

function toDraft(recipe: Recipe): RecipeDraft {
  return {
    name: recipe.name,
    description: recipe.description ?? "",
    servingYield: recipe.servingYield,
    categoryId: recipe.categoryId ?? "",
    notes: recipe.notes ?? "",
    ingredients: recipe.ingredients.map(({ ingredientId, quantity, unit }) => ({
      ingredientId,
      quantity,
      unit,
    })),
    steps: recipe.steps.map(({ instruction }) => instruction),
    expenses: recipe.expenses.map(({ description, amount }) => ({
      description,
      amount,
    })),
  };
}

export function RecipesPanel({ accessToken, business }: RecipesPanelProps) {
  const { t } = useTranslation();
  const canWrite = business.role !== "VIEWER";
  const [categories, setCategories] = useState<Category[]>([]);
  const [ingredients, setIngredients] = useState<Ingredient[]>([]);
  const [recipes, setRecipes] = useState<Recipe[]>([]);
  const [includeArchived, setIncludeArchived] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailure, setLoadFailure] = useState<RequestFailure | null>(null);
  const [actionFailure, setActionFailure] = useState<{
    action: RecipeAction;
    failure: RequestFailure;
  } | null>(null);
  const [busyAction, setBusyAction] = useState<RecipeAction | null>(null);
  const [isRecipeFormOpen, setIsRecipeFormOpen] = useState(false);
  const [editingRecipeId, setEditingRecipeId] = useState<string | null>(null);
  const [draft, setDraft] = useState<RecipeDraft>(emptyDraft);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    void Promise.all([
      fetchRecipes(
        accessToken,
        business.id,
        includeArchived,
        controller.signal,
      ),
      fetchCategories(accessToken, business.id, controller.signal),
      fetchIngredients(accessToken, business.id, controller.signal),
    ])
      .then(([loadedRecipes, loadedCategories, loadedIngredients]) => {
        setRecipes(loadedRecipes);
        setCategories(loadedCategories.filter(({ type }) => type === "RECIPE"));
        setIngredients(loadedIngredients);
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
  }, [accessToken, business.id, includeArchived]);

  const editingRecipe = recipes.find(({ id }) => id === editingRecipeId);
  useEffect(() => {
    if (!editingRecipe?.imageUrl) {
      return;
    }

    const controller = new AbortController();
    let objectUrl: string | null = null;
    void fetchRecipeImage(
      accessToken,
      editingRecipe.imageUrl,
      controller.signal,
    )
      .then((blob) => {
        objectUrl = URL.createObjectURL(blob);
        setImagePreview(objectUrl);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) {
          setActionFailure({
            action: "image",
            failure: getRequestFailure(error),
          });
        }
      });

    return () => {
      controller.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [accessToken, editingRecipe?.imageUrl]);

  function startCreate() {
    setIsRecipeFormOpen(true);
    setEditingRecipeId(null);
    setDraft(emptyDraft());
    setImageFile(null);
    setImagePreview(null);
    setActionFailure(null);
  }

  function startEdit(recipe: Recipe) {
    setIsRecipeFormOpen(true);
    setEditingRecipeId(recipe.id);
    setDraft(toDraft(recipe));
    setImageFile(null);
    setImagePreview(null);
    setActionFailure(null);
  }

  function updateDraft<K extends keyof RecipeDraft>(
    key: K,
    value: RecipeDraft[K],
  ) {
    setDraft((current) => ({ ...current, [key]: value }));
  }

  function updateIngredient(
    index: number,
    field: keyof IngredientDraft,
    value: string,
  ) {
    setDraft((current) => ({
      ...current,
      ingredients: current.ingredients.map((item, itemIndex) => {
        if (itemIndex !== index) return item;
        if (field === "ingredientId") {
          const selected = ingredients.find(({ id }) => id === value);
          const units = getCompatibleUnits(selected);
          return {
            ...item,
            ingredientId: value,
            unit: units.includes(item.unit)
              ? item.unit
              : (units[0] ?? item.unit),
          };
        }
        if (field === "unit") {
          return { ...item, unit: value as IngredientDraft["unit"] };
        }
        return { ...item, quantity: value };
      }),
    }));
  }

  function makeInput(): CreateRecipeInput {
    return {
      name: draft.name.trim(),
      description: draft.description.trim(),
      servingYield: draft.servingYield.trim(),
      categoryId: draft.categoryId || null,
      notes: draft.notes.trim() || null,
      ingredients: draft.ingredients.map((item) => ({
        ingredientId: item.ingredientId,
        quantity: item.quantity.trim(),
        unit: item.unit,
      })),
      steps: draft.steps.map((instruction) => ({
        instruction: instruction.trim(),
      })),
      expenses: draft.expenses.map(({ description, amount }) => ({
        description: description.trim(),
        amount: amount.trim(),
      })),
    };
  }

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setBusyAction("save");
    setActionFailure(null);

    let uploadingImage = false;
    try {
      const input = makeInput();
      let saved = editingRecipeId
        ? await updateRecipe(accessToken, business.id, editingRecipeId, input)
        : await createRecipe(accessToken, business.id, input);
      setRecipes((current) => [
        ...current.filter(({ id }) => id !== saved.id),
        saved,
      ]);

      if (imageFile) {
        setEditingRecipeId(saved.id);
        setDraft(toDraft(saved));
        uploadingImage = true;
        saved = await uploadRecipeImage(
          accessToken,
          business.id,
          saved.id,
          imageFile,
        );
        setRecipes((current) => [
          ...current.filter(({ id }) => id !== saved.id),
          saved,
        ]);
      }
      setEditingRecipeId(null);
      setDraft(emptyDraft());
      setImageFile(null);
      setImagePreview(null);
      setIsRecipeFormOpen(false);
    } catch (error) {
      setActionFailure({
        action: uploadingImage ? "image" : "save",
        failure: getRequestFailure(error),
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleArchive(recipeId: string) {
    setBusyAction("archive");
    setActionFailure(null);
    try {
      const archived = await archiveRecipe(accessToken, business.id, recipeId);
      setRecipes((current) =>
        current.map((recipe) => (recipe.id === recipeId ? archived : recipe)),
      );
    } catch (error) {
      setActionFailure({
        action: "archive",
        failure: getRequestFailure(error),
      });
    } finally {
      setBusyAction(null);
    }
  }

  async function handleRemoveImage() {
    if (!editingRecipeId) return;
    setBusyAction("image");
    setActionFailure(null);
    try {
      const updated = await removeRecipeImage(
        accessToken,
        business.id,
        editingRecipeId,
      );
      setRecipes((current) =>
        current.map((recipe) =>
          recipe.id === editingRecipeId ? updated : recipe,
        ),
      );
      setImagePreview(null);
    } catch (error) {
      setActionFailure({ action: "image", failure: getRequestFailure(error) });
    } finally {
      setBusyAction(null);
    }
  }

  function actionError(action: RecipeAction) {
    if (!actionFailure || actionFailure.action !== action) return null;
    const key =
      actionFailure.failure.reason === "api" ? "ApiError" : "NetworkError";
    return (
      <p className="recipes-error" role="alert">
        {t(`recipes.errors.${action}${key}`, {
          status:
            actionFailure.failure.reason === "api"
              ? actionFailure.failure.statusCode
              : undefined,
        })}
      </p>
    );
  }

  return (
    <section
      className="recipes-panel"
      aria-label={t("recipes.title", { name: business.name })}
    >
      {canWrite && (
        <header className="recipes-header">
          <button
            className="catalog-primary-button"
            type="button"
            onClick={startCreate}
          >
            {t("recipes.newRecipe")}
          </button>
        </header>
      )}

      {isLoading && <p role="status">{t("recipes.loading")}</p>}
      {loadFailure && (
        <p className="recipes-error" role="alert">
          {loadFailure.reason === "api"
            ? t("recipes.errors.loadApiError", {
                status: loadFailure.statusCode,
              })
            : t("recipes.errors.loadNetworkError")}
        </p>
      )}
      {!isLoading && !loadFailure && recipes.length === 0 && (
        <p>{t("recipes.empty")}</p>
      )}
      <label className="recipes-archived-filter">
        <input
          type="checkbox"
          checked={includeArchived}
          onChange={(event) => {
            setIsLoading(true);
            setLoadFailure(null);
            setIncludeArchived(event.target.checked);
          }}
        />
        {t("recipes.includeArchived")}
      </label>

      {canWrite && isRecipeFormOpen && (
        <form className="recipes-form" onSubmit={handleSave}>
          <h4>
            {t(editingRecipeId ? "recipes.editTitle" : "recipes.createTitle")}
          </h4>
          <label htmlFor="recipe-name">{t("recipes.name")}</label>
          <input
            id="recipe-name"
            required
            maxLength={200}
            value={draft.name}
            onChange={(event) => updateDraft("name", event.target.value)}
          />
          <label htmlFor="recipe-description">
            {t("recipes.descriptionField")}
          </label>
          <textarea
            id="recipe-description"
            required
            maxLength={5000}
            value={draft.description}
            onChange={(event) => updateDraft("description", event.target.value)}
          />
          <label htmlFor="recipe-yield">{t("recipes.servingYield")}</label>
          <input
            id="recipe-yield"
            required
            inputMode="decimal"
            value={draft.servingYield}
            onChange={(event) =>
              updateDraft("servingYield", event.target.value)
            }
          />
          <label htmlFor="recipe-category">{t("recipes.category")}</label>
          <select
            id="recipe-category"
            value={draft.categoryId}
            onChange={(event) => updateDraft("categoryId", event.target.value)}
          >
            <option value="">{t("recipes.uncategorized")}</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
          <label htmlFor="recipe-notes">{t("recipes.notes")}</label>
          <textarea
            id="recipe-notes"
            maxLength={5000}
            value={draft.notes}
            onChange={(event) => updateDraft("notes", event.target.value)}
          />

          <fieldset className="recipes-fieldset">
            <legend>{t("recipes.ingredients")}</legend>
            {draft.ingredients.map((item, index) => {
              const compatibleUnits = getCompatibleUnits(
                ingredients.find(({ id }) => id === item.ingredientId),
              );
              return (
                <div className="recipes-row" key={`ingredient-${index}`}>
                  <label>
                    <span>{t("recipes.ingredient")}</span>
                    <select
                      aria-label={`${t("recipes.ingredient")} ${index + 1}`}
                      required
                      value={item.ingredientId}
                      onChange={(event) =>
                        updateIngredient(
                          index,
                          "ingredientId",
                          event.target.value,
                        )
                      }
                    >
                      <option value="">{t("recipes.chooseIngredient")}</option>
                      {ingredients.map((ingredient) => (
                        <option key={ingredient.id} value={ingredient.id}>
                          {ingredient.name}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    <span>{t("recipes.quantity")}</span>
                    <input
                      aria-label={`${t("recipes.quantity")} ${index + 1}`}
                      required
                      inputMode="decimal"
                      value={item.quantity}
                      onChange={(event) =>
                        updateIngredient(index, "quantity", event.target.value)
                      }
                    />
                  </label>
                  <label>
                    <span>{t("recipes.unit")}</span>
                    <select
                      aria-label={`${t("recipes.unit")} ${index + 1}`}
                      value={item.unit}
                      onChange={(event) =>
                        updateIngredient(index, "unit", event.target.value)
                      }
                    >
                      {compatibleUnits.map((unit) => (
                        <option key={unit} value={unit}>
                          {unit}
                        </option>
                      ))}
                    </select>
                  </label>
                  <button
                    className="catalog-text-button"
                    type="button"
                    disabled={draft.ingredients.length === 1}
                    onClick={() =>
                      updateDraft(
                        "ingredients",
                        draft.ingredients.filter(
                          (_, itemIndex) => itemIndex !== index,
                        ),
                      )
                    }
                  >
                    {t("recipes.remove")}
                  </button>
                </div>
              );
            })}
            <button
              className="catalog-secondary-button"
              type="button"
              onClick={() =>
                updateDraft("ingredients", [
                  ...draft.ingredients,
                  { ingredientId: "", quantity: "", unit: "kg" },
                ])
              }
            >
              {t("recipes.addIngredient")}
            </button>
          </fieldset>

          <fieldset className="recipes-fieldset">
            <legend>{t("recipes.steps")}</legend>
            {draft.steps.map((step, index) => (
              <div className="recipes-row" key={`step-${index}`}>
                <label>
                  <span>{t("recipes.stepNumber", { number: index + 1 })}</span>
                  <textarea
                    required
                    value={step}
                    onChange={(event) =>
                      updateDraft(
                        "steps",
                        draft.steps.map((current, itemIndex) =>
                          itemIndex === index ? event.target.value : current,
                        ),
                      )
                    }
                  />
                </label>
                <button
                  className="catalog-text-button"
                  type="button"
                  onClick={() =>
                    updateDraft(
                      "steps",
                      draft.steps.filter((_, itemIndex) => itemIndex !== index),
                    )
                  }
                >
                  {t("recipes.remove")}
                </button>
              </div>
            ))}
            <button
              className="catalog-secondary-button"
              type="button"
              onClick={() => updateDraft("steps", [...draft.steps, ""])}
            >
              {t("recipes.addStep")}
            </button>
          </fieldset>

          <fieldset className="recipes-fieldset">
            <legend>
              {t("recipes.expenses", { currency: business.currencyCode })}
            </legend>
            {draft.expenses.map((expense, index) => (
              <div className="recipes-row" key={`expense-${index}`}>
                <label>
                  <span>{t("recipes.expenseDescription")}</span>
                  <input
                    required
                    value={expense.description}
                    onChange={(event) =>
                      updateDraft(
                        "expenses",
                        draft.expenses.map((current, itemIndex) =>
                          itemIndex === index
                            ? { ...current, description: event.target.value }
                            : current,
                        ),
                      )
                    }
                  />
                </label>
                <label>
                  <span>
                    {t("recipes.expenseAmount", {
                      currency: business.currencyCode,
                    })}
                  </span>
                  <input
                    required
                    inputMode="decimal"
                    value={expense.amount}
                    onChange={(event) =>
                      updateDraft(
                        "expenses",
                        draft.expenses.map((current, itemIndex) =>
                          itemIndex === index
                            ? { ...current, amount: event.target.value }
                            : current,
                        ),
                      )
                    }
                  />
                </label>
                <button
                  className="catalog-text-button"
                  type="button"
                  onClick={() =>
                    updateDraft(
                      "expenses",
                      draft.expenses.filter(
                        (_, itemIndex) => itemIndex !== index,
                      ),
                    )
                  }
                >
                  {t("recipes.remove")}
                </button>
              </div>
            ))}
            <button
              className="catalog-secondary-button"
              type="button"
              onClick={() =>
                updateDraft("expenses", [
                  ...draft.expenses,
                  { description: "", amount: "" },
                ])
              }
            >
              {t("recipes.addExpense")}
            </button>
          </fieldset>

          <label htmlFor="recipe-image">{t("recipes.image")}</label>
          <input
            id="recipe-image"
            type="file"
            accept="image/jpeg,image/png,image/webp"
            onChange={(event) => setImageFile(event.target.files?.[0] ?? null)}
          />
          {imagePreview && (
            <img
              className="recipes-image-preview"
              src={imagePreview}
              alt={t("recipes.imageAlt", {
                name: editingRecipe?.name ?? draft.name,
              })}
            />
          )}
          {editingRecipe?.imageUrl && (
            <button
              className="catalog-text-button"
              type="button"
              disabled={busyAction === "image"}
              onClick={() => void handleRemoveImage()}
            >
              {t("recipes.removeImage")}
            </button>
          )}
          {actionError("save")}
          {actionError("image")}
          <div className="recipes-form-actions">
            <button
              className="catalog-primary-button"
              type="submit"
              disabled={busyAction !== null}
            >
              {t(busyAction === "save" ? "recipes.saving" : "recipes.save")}
            </button>
            <button
              className="catalog-secondary-button"
              type="button"
              disabled={busyAction !== null}
              onClick={() => {
                setIsRecipeFormOpen(false);
                setEditingRecipeId(null);
                setDraft(emptyDraft());
                setImageFile(null);
                setImagePreview(null);
                setActionFailure(null);
              }}
            >
              {t("recipes.cancelForm")}
            </button>
          </div>
        </form>
      )}

      {actionError("archive")}
      <ul className="recipes-list">
        {recipes.map((recipe) => (
          <li className="recipes-card" key={recipe.id}>
            <div className="recipes-card-header">
              <div>
                <h4>{recipe.name}</h4>
                {recipe.archivedAt && (
                  <span className="recipes-archived-badge">
                    {t("recipes.archived")}
                  </span>
                )}
              </div>
              <span>
                {t("recipes.yieldSummary", { yield: recipe.servingYield })}
              </span>
            </div>
            {recipe.description && <p>{recipe.description}</p>}
            <p>
              {t("recipes.ingredientCount", {
                count: recipe.ingredients.length,
              })}
            </p>
            <ul>
              {recipe.ingredients.map((item) => (
                <li key={item.id}>
                  {item.ingredientName}: {item.quantity} {item.unit}
                </li>
              ))}
            </ul>
            <ol>
              {recipe.steps.map((step) => (
                <li key={`${recipe.id}-step-${step.position}`}>
                  {step.instruction}
                </li>
              ))}
            </ol>
            {recipe.expenses.length > 0 && (
              <ul>
                {recipe.expenses.map((expense) => (
                  <li key={expense.id}>
                    {expense.description}: {expense.amount}{" "}
                    {business.currencyCode}
                  </li>
                ))}
              </ul>
            )}
            {canWrite && !recipe.archivedAt && (
              <div className="recipes-form-actions">
                <button
                  className="catalog-secondary-button"
                  type="button"
                  onClick={() => startEdit(recipe)}
                >
                  {t("recipes.edit")}
                </button>
                <button
                  className="catalog-text-button"
                  type="button"
                  disabled={busyAction !== null}
                  onClick={() => void handleArchive(recipe.id)}
                >
                  {t("recipes.archive")}
                </button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  );
}
