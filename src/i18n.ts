import i18n from "i18next";
import { initReactI18next } from "react-i18next";

void i18n.use(initReactI18next).init({
  resources: {
    en: {
      translation: {
        app: {
          name: "Gastronomic Costing",
          eyebrow: "Recipe costing",
          welcome: "Know the cost behind every dish.",
          description:
            "Keep ingredients, recipes, and cost estimates together for your business.",
          numberExample: "Argentina locale example",
        },
        language: {
          label: "Language",
          english: "English",
          spanish: "Español",
        },
        auth: {
          eyebrow: "Your account",
          title: "Sign in to continue",
          signIn: "Sign in",
          signOut: "Sign out",
          initializing: "Connecting to the identity provider…",
          checkingSession: "Verifying your session…",
          signedInAs: "Signed in as",
          sessionApiError: "The API rejected the session request ({{status}}).",
          sessionNetworkError:
            "Could not reach the API to verify your session.",
          missingToken: "No access token is available for this session.",
          identityProviderError: "The identity provider request failed.",
        },
        businesses: {
          eyebrow: "Your workspace",
          title: "Your businesses",
          description:
            "Create a business workspace or review the businesses you belong to.",
          createTitle: "Create a business",
          nameLabel: "Business name",
          currencyLabel: "Currency code",
          currencyHint: "Enter a valid ISO 4217 code, such as ARS or USD.",
          timeZoneLabel: "Time zone",
          timeZoneHint:
            "Optional IANA time zone (defaults to America/Argentina/Buenos_Aires).",
          create: "Create business",
          creating: "Creating…",
          listTitle: "Businesses you belong to",
          manageCatalog: "Manage catalog",
          manageRecipes: "Manage recipes",
          loading: "Loading businesses…",
          empty: "You do not belong to any businesses yet.",
          loadApiError: "The API could not load businesses ({{status}}).",
          loadNetworkError: "Could not reach the API to load businesses.",
          createApiError: "The API could not create the business ({{status}}).",
          createNetworkError: "Could not reach the API to create the business.",
          role: {
            ADMINISTRATOR: "Administrator",
            OPERATOR: "Operator",
            VIEWER: "Viewer",
          },
        },
        catalog: {
          eyebrow: "Business catalog",
          title: "Catalog for {{name}}",
          description:
            "Manage ingredient and recipe categories, ingredients, and package-price history. Currency: {{currency}}.",
          close: "Close catalog",
          loading: "Loading catalog…",
          categoriesTitle: "Categories",
          categoriesDescription:
            "Keep ingredient and recipe categories organized for this business.",
          categoryTypes: {
            INGREDIENT: "Ingredient categories",
            RECIPE: "Recipe categories",
          },
          noCategories: "No categories yet.",
          createCategoryTitle: "Create a category",
          categoryName: "Category name",
          categoryType: "Category type",
          rename: "Rename",
          save: "Save",
          cancel: "Cancel",
          creatingCategory: "Creating…",
          createCategory: "Create category",
          ingredientsTitle: "Ingredients",
          ingredientsDescription:
            "Package sizes and prices are retained as an auditable history.",
          noIngredients: "No ingredients yet.",
          unknownCategory: "Category unavailable",
          uncategorized: "Uncategorized",
          packagePrice: "Package price",
          packageSize: "Package size",
          unitCost: "Cost per unit",
          effectiveAt: "Effective",
          effectiveAtField: "Effective date and time",
          noCurrentPrice: "No applicable price is available.",
          edit: "Edit details",
          addPrice: "Add price",
          archive: "Archive",
          restore: "Restore",
          archivedBadge: "Archived",
          showArchived: "Include archived ingredients",
          loadingCompatibleUnits: "Loading compatible units…",
          compatibleUnitsUnavailable:
            "Compatible units could not be loaded. Try again before saving.",
          editIngredientTitle: "Edit ingredient details",
          createIngredientTitle: "Create an ingredient",
          createIngredient: "Create ingredient",
          saving: "Saving…",
          purchaseUnit: "Purchase unit",
          packageQuantity: "Package quantity",
          totalPackagePrice: "Total package price",
          decimalHint: "Use a period as the decimal separator, e.g. 1.5.",
          source: "Source",
          note: "Note",
          priceEffectiveNow:
            "Leave the effective date empty to use now. Previous price entries remain unchanged.",
          initialPriceHint:
            "The initial package price is recorded in {{currency}}.",
          initialEffectiveAtHint:
            "Optional. Set a past effective date; the initial price cannot be future-dated.",
          addPriceTitle: "Record a new package price",
          addingPrice: "Recording…",
          savePrice: "Save price",
          hideHistory: "Hide price history",
          showHistory: "View price history",
          loadingHistory: "Loading price history…",
          noPriceHistory: "No price history is available.",
          historyUnavailable: "Price history could not be loaded. Try again.",
          name: "Ingredient name",
          category: "Ingredient category",
          code: "Code",
          brand: "Brand",
          descriptionField: "Description",
          errors: {
            loadApi: "The API could not load this catalog ({{status}}).",
            loadNetwork: "Could not reach the API to load this catalog.",
            createCategoryApi:
              "The API could not create the category ({{status}}).",
            createCategoryNetwork:
              "Could not reach the API to create the category.",
            renameCategoryApi:
              "The API could not rename the category ({{status}}).",
            renameCategoryNetwork:
              "Could not reach the API to rename the category.",
            saveIngredientApi:
              "The API could not save the ingredient ({{status}}).",
            saveIngredientNetwork:
              "Could not reach the API to save the ingredient.",
            addPriceApi: "The API could not record the price ({{status}}).",
            addPriceNetwork: "Could not reach the API to record the price.",
            compatibleUnitsApi:
              "The API could not load compatible units ({{status}}).",
            compatibleUnitsNetwork:
              "Could not reach the API to load compatible units.",
            archiveIngredientApi:
              "The API could not archive the ingredient ({{status}}).",
            archiveIngredientNetwork:
              "Could not reach the API to archive the ingredient.",
            restoreIngredientApi:
              "The API could not restore the ingredient ({{status}}).",
            restoreIngredientNetwork:
              "Could not reach the API to restore the ingredient.",
            historyApi:
              "The API could not load this ingredient's price history ({{status}}).",
            historyNetwork: "Could not reach the API to load price history.",
          },
        },
        energyRates: {
          eyebrow: "Business settings & utilities",
          title: "Energy rates & time zone",
          description:
            "Manage historical electricity (kWh) and gas (m³) tariffs evaluated in {{timeZone}}.",
          timeZoneTitle: "Business time zone",
          timeZoneField: "IANA time zone",
          saveTimeZone: "Update time zone",
          savingTimeZone: "Updating…",
          currentTitle: "Applicable rates",
          asOfField: "Evaluate as of",
          asOfHint:
            "Evaluated in {{timeZone}}. Leave empty for the current time; future rates are excluded.",
          applyAsOf: "Check date",
          resetAsOf: "Use now",
          electricityLabel: "Electricity (kWh)",
          gasLabel: "Gas (m³)",
          noRate: "No rate effective at this time.",
          provider: "Provider",
          effectiveAt: "Effective",
          note: "Note",
          createTitle: "Record an energy rate",
          energyTypeField: "Energy type",
          rateField: "Rate per unit ({{currency}})",
          decimalHint: "Use a period as the decimal separator, e.g. 142.50.",
          providerField: "Service / provider",
          effectiveAtField: "Effective date and time",
          effectiveAtHint:
            "Evaluated in {{timeZone}}. Leave empty to apply immediately.",
          noteField: "Note",
          saveRate: "Save energy rate",
          savingRate: "Saving…",
          historyTitle: "Rate history",
          filterField: "Filter by type",
          filterAll: "All energy types",
          noHistory: "No energy rates recorded yet.",
          loading: "Loading energy rates…",
          types: {
            ELECTRICITY: "Electricity (kWh)",
            GAS: "Gas (m³)",
          },
          errors: {
            loadApi: "The API could not load energy rates ({{status}}).",
            loadNetwork: "Could not reach the API to load energy rates.",
            createApi: "The API could not record the energy rate ({{status}}).",
            createNetwork: "Could not reach the API to record the energy rate.",
            timeZoneApi:
              "The API could not update the business time zone ({{status}}).",
            timeZoneNetwork:
              "Could not reach the API to update the business time zone.",
          },
        },
        recipes: {
          eyebrow: "Recipe workspace",
          title: "Recipes for {{name}}",
          description:
            "Create and update recipes, steps, and additional expenses. Amounts use {{currency}}.",
          newRecipe: "New recipe",
          loading: "Loading recipes…",
          empty: "No recipes have been created yet.",
          includeArchived: "Include archived recipes",
          createTitle: "Create a recipe",
          editTitle: "Edit recipe",
          name: "Recipe name",
          descriptionField: "Description",
          servingYield: "Serving yield",
          category: "Recipe category",
          uncategorized: "Uncategorized",
          notes: "Notes",
          ingredients: "Ingredients",
          ingredient: "Ingredient",
          chooseIngredient: "Choose an ingredient",
          quantity: "Usage quantity",
          unit: "Usage unit",
          remove: "Remove",
          addIngredient: "Add ingredient",
          steps: "Preparation steps",
          stepNumber: "Step {{number}}",
          addStep: "Add step",
          expenses: "Additional expenses ({{currency}})",
          expenseDescription: "Expense description",
          expenseAmount: "Amount ({{currency}})",
          addExpense: "Add expense",
          image: "Recipe image (JPEG, PNG, or WebP; up to 5 MiB)",
          imageAlt: "Recipe image for {{name}}",
          removeImage: "Remove image",
          save: "Save recipe",
          saving: "Saving…",
          cancelEdit: "Cancel editing",
          yieldSummary: "Yield: {{yield}}",
          ingredientCount: "{{count}} ingredients",
          archived: "Archived",
          edit: "Edit",
          archive: "Archive",
          errors: {
            loadApiError: "The API could not load recipes ({{status}}).",
            loadNetworkError: "Could not reach the API to load recipes.",
            saveApiError: "The API could not save the recipe ({{status}}).",
            saveNetworkError: "Could not reach the API to save the recipe.",
            archiveApiError:
              "The API could not archive the recipe ({{status}}).",
            archiveNetworkError:
              "Could not reach the API to archive the recipe.",
            imageApiError:
              "The API could not load or save the recipe image ({{status}}).",
            imageNetworkError:
              "Could not reach the API to load or save the recipe image.",
          },
        },
      },
    },
    es: {
      translation: {
        app: {
          name: "Costeo Gastronómico",
          eyebrow: "Costeo de recetas",
          welcome: "Conocé el costo detrás de cada plato.",
          description:
            "Organizá ingredientes, recetas y estimaciones de costos para tu negocio.",
          numberExample: "Ejemplo de formato argentino",
        },
        language: {
          label: "Idioma",
          english: "English",
          spanish: "Español",
        },
        auth: {
          eyebrow: "Tu cuenta",
          title: "Iniciá sesión para continuar",
          signIn: "Iniciar sesión",
          signOut: "Cerrar sesión",
          initializing: "Conectando con el proveedor de identidad…",
          checkingSession: "Verificando tu sesión…",
          signedInAs: "Sesión iniciada como",
          sessionApiError:
            "La API rechazó la solicitud de sesión ({{status}}).",
          sessionNetworkError:
            "No se pudo contactar a la API para verificar la sesión.",
          missingToken: "Esta sesión no tiene un token de acceso disponible.",
          identityProviderError:
            "Falló la solicitud al proveedor de identidad.",
        },
        businesses: {
          eyebrow: "Tu espacio de trabajo",
          title: "Tus negocios",
          description:
            "Creá un espacio de trabajo o consultá los negocios a los que pertenecés.",
          createTitle: "Crear un negocio",
          nameLabel: "Nombre del negocio",
          currencyLabel: "Código de moneda",
          currencyHint: "Ingresá un código ISO 4217 válido, como ARS o USD.",
          timeZoneLabel: "Zona horaria",
          timeZoneHint:
            "Zona horaria IANA opcional (por defecto America/Argentina/Buenos_Aires).",
          create: "Crear negocio",
          creating: "Creando…",
          listTitle: "Negocios a los que pertenecés",
          manageCatalog: "Administrar catálogo",
          manageRecipes: "Administrar recetas",
          loading: "Cargando negocios…",
          empty: "Todavía no pertenecés a ningún negocio.",
          loadApiError: "La API no pudo cargar los negocios ({{status}}).",
          loadNetworkError:
            "No se pudo contactar a la API para cargar negocios.",
          createApiError: "La API no pudo crear el negocio ({{status}}).",
          createNetworkError:
            "No se pudo contactar a la API para crear el negocio.",
          role: {
            ADMINISTRATOR: "Administrador",
            OPERATOR: "Operador",
            VIEWER: "Lector",
          },
        },
        catalog: {
          eyebrow: "Catálogo del negocio",
          title: "Catálogo de {{name}}",
          description:
            "Administrá categorías de ingredientes y recetas, ingredientes e historial de precios por paquete. Moneda: {{currency}}.",
          close: "Cerrar catálogo",
          loading: "Cargando catálogo…",
          categoriesTitle: "Categorías",
          categoriesDescription:
            "Organizá las categorías de ingredientes y recetas de este negocio.",
          categoryTypes: {
            INGREDIENT: "Categorías de ingredientes",
            RECIPE: "Categorías de recetas",
          },
          noCategories: "Todavía no hay categorías.",
          createCategoryTitle: "Crear una categoría",
          categoryName: "Nombre de la categoría",
          categoryType: "Tipo de categoría",
          rename: "Renombrar",
          save: "Guardar",
          cancel: "Cancelar",
          creatingCategory: "Creando…",
          createCategory: "Crear categoría",
          ingredientsTitle: "Ingredientes",
          ingredientsDescription:
            "Los tamaños y precios de los paquetes se conservan en un historial auditable.",
          noIngredients: "Todavía no hay ingredientes.",
          unknownCategory: "Categoría no disponible",
          uncategorized: "Sin categoría",
          packagePrice: "Precio del paquete",
          packageSize: "Tamaño del paquete",
          unitCost: "Costo por unidad",
          effectiveAt: "Vigente",
          effectiveAtField: "Fecha y hora de vigencia",
          noCurrentPrice: "No hay un precio aplicable disponible.",
          edit: "Editar datos",
          addPrice: "Agregar precio",
          archive: "Archivar",
          restore: "Restaurar",
          archivedBadge: "Archivado",
          showArchived: "Incluir ingredientes archivados",
          loadingCompatibleUnits: "Cargando unidades compatibles…",
          compatibleUnitsUnavailable:
            "No se pudieron cargar las unidades compatibles. Intentá nuevamente antes de guardar.",
          editIngredientTitle: "Editar datos del ingrediente",
          createIngredientTitle: "Crear un ingrediente",
          createIngredient: "Crear ingrediente",
          saving: "Guardando…",
          purchaseUnit: "Unidad de compra",
          packageQuantity: "Cantidad del paquete",
          totalPackagePrice: "Precio total del paquete",
          decimalHint: "Usá punto como separador decimal, por ejemplo 1.5.",
          source: "Origen",
          note: "Nota",
          priceEffectiveNow:
            "Dejá la fecha vacía para usar el momento actual. Los precios anteriores no se modifican.",
          initialPriceHint:
            "El precio inicial del paquete se registra en {{currency}}.",
          initialEffectiveAtHint:
            "Opcional. Indicá una fecha pasada; el precio inicial no puede tener vigencia futura.",
          addPriceTitle: "Registrar un nuevo precio del paquete",
          addingPrice: "Registrando…",
          savePrice: "Guardar precio",
          hideHistory: "Ocultar historial de precios",
          showHistory: "Ver historial de precios",
          loadingHistory: "Cargando historial de precios…",
          noPriceHistory: "No hay historial de precios disponible.",
          historyUnavailable:
            "No se pudo cargar el historial de precios. Intentá nuevamente.",
          name: "Nombre del ingrediente",
          category: "Categoría del ingrediente",
          code: "Código",
          brand: "Marca",
          descriptionField: "Descripción",
          errors: {
            loadApi: "La API no pudo cargar este catálogo ({{status}}).",
            loadNetwork:
              "No se pudo contactar a la API para cargar el catálogo.",
            createCategoryApi:
              "La API no pudo crear la categoría ({{status}}).",
            createCategoryNetwork:
              "No se pudo contactar a la API para crear la categoría.",
            renameCategoryApi:
              "La API no pudo renombrar la categoría ({{status}}).",
            renameCategoryNetwork:
              "No se pudo contactar a la API para renombrar la categoría.",
            saveIngredientApi:
              "La API no pudo guardar el ingrediente ({{status}}).",
            saveIngredientNetwork:
              "No se pudo contactar a la API para guardar el ingrediente.",
            addPriceApi: "La API no pudo registrar el precio ({{status}}).",
            addPriceNetwork:
              "No se pudo contactar a la API para registrar el precio.",
            compatibleUnitsApi:
              "La API no pudo cargar las unidades compatibles ({{status}}).",
            compatibleUnitsNetwork:
              "No se pudo contactar a la API para cargar las unidades compatibles.",
            archiveIngredientApi:
              "La API no pudo archivar el ingrediente ({{status}}).",
            archiveIngredientNetwork:
              "No se pudo contactar a la API para archivar el ingrediente.",
            restoreIngredientApi:
              "La API no pudo restaurar el ingrediente ({{status}}).",
            restoreIngredientNetwork:
              "No se pudo contactar a la API para restaurar el ingrediente.",
            historyApi:
              "La API no pudo cargar el historial de precios ({{status}}).",
            historyNetwork:
              "No se pudo contactar a la API para cargar el historial de precios.",
          },
        },
        energyRates: {
          eyebrow: "Configuración y servicios del negocio",
          title: "Tarifas de energía y zona horaria",
          description:
            "Administrá tarifas históricas de electricidad (kWh) y gas (m³) evaluadas en {{timeZone}}.",
          timeZoneTitle: "Zona horaria del negocio",
          timeZoneField: "Zona horaria IANA",
          saveTimeZone: "Actualizar zona horaria",
          savingTimeZone: "Actualizando…",
          currentTitle: "Tarifas vigentes",
          asOfField: "Evaluar al momento",
          asOfHint:
            "Evaluado en {{timeZone}}. Dejá vacío para usar el momento actual; no se aplican tarifas futuras.",
          applyAsOf: "Consultar fecha",
          resetAsOf: "Usar ahora",
          electricityLabel: "Electricidad (kWh)",
          gasLabel: "Gas (m³)",
          noRate: "No hay una tarifa vigente en este momento.",
          provider: "Proveedor",
          effectiveAt: "Vigente",
          note: "Nota",
          createTitle: "Registrar una tarifa de energía",
          energyTypeField: "Tipo de energía",
          rateField: "Tarifa por unidad ({{currency}})",
          decimalHint: "Usá punto como separador decimal, por ejemplo 142.50.",
          providerField: "Servicio / proveedor",
          effectiveAtField: "Fecha y hora de vigencia",
          effectiveAtHint:
            "Evaluado en {{timeZone}}. Dejá vacío para aplicar de inmediato.",
          noteField: "Nota",
          saveRate: "Guardar tarifa",
          savingRate: "Guardando…",
          historyTitle: "Historial de tarifas",
          filterField: "Filtrar por tipo",
          filterAll: "Todos los tipos",
          noHistory: "Todavía no hay tarifas de energía registradas.",
          loading: "Cargando tarifas de energía…",
          types: {
            ELECTRICITY: "Electricidad (kWh)",
            GAS: "Gas (m³)",
          },
          errors: {
            loadApi:
              "La API no pudo cargar las tarifas de energía ({{status}}).",
            loadNetwork:
              "No se pudo contactar a la API para cargar las tarifas de energía.",
            createApi:
              "La API no pudo registrar la tarifa de energía ({{status}}).",
            createNetwork:
              "No se pudo contactar a la API para registrar la tarifa de energía.",
            timeZoneApi:
              "La API no pudo actualizar la zona horaria del negocio ({{status}}).",
            timeZoneNetwork:
              "No se pudo contactar a la API para actualizar la zona horaria del negocio.",
          },
        },
        recipes: {
          eyebrow: "Recetas del negocio",
          title: "Recetas de {{name}}",
          description:
            "Creá y modificá recetas, pasos y gastos adicionales. Los montos usan {{currency}}.",
          newRecipe: "Nueva receta",
          loading: "Cargando recetas…",
          empty: "Todavía no se crearon recetas.",
          includeArchived: "Incluir recetas archivadas",
          createTitle: "Crear una receta",
          editTitle: "Editar receta",
          name: "Nombre de la receta",
          descriptionField: "Descripción",
          servingYield: "Rendimiento en porciones",
          category: "Categoría de receta",
          uncategorized: "Sin categoría",
          notes: "Notas",
          ingredients: "Ingredientes",
          ingredient: "Ingrediente",
          chooseIngredient: "Elegí un ingrediente",
          quantity: "Cantidad utilizada",
          unit: "Unidad de uso",
          remove: "Quitar",
          addIngredient: "Agregar ingrediente",
          steps: "Pasos de preparación",
          stepNumber: "Paso {{number}}",
          addStep: "Agregar paso",
          expenses: "Gastos adicionales ({{currency}})",
          expenseDescription: "Descripción del gasto",
          expenseAmount: "Monto ({{currency}})",
          addExpense: "Agregar gasto",
          image: "Imagen de receta (JPEG, PNG o WebP; hasta 5 MiB)",
          imageAlt: "Imagen de la receta {{name}}",
          removeImage: "Quitar imagen",
          save: "Guardar receta",
          saving: "Guardando…",
          cancelEdit: "Cancelar edición",
          yieldSummary: "Rinde: {{yield}}",
          ingredientCount: "{{count}} ingredientes",
          archived: "Archivada",
          edit: "Editar",
          archive: "Archivar",
          errors: {
            loadApiError: "La API no pudo cargar las recetas ({{status}}).",
            loadNetworkError:
              "No se pudo contactar a la API para cargar las recetas.",
            saveApiError: "La API no pudo guardar la receta ({{status}}).",
            saveNetworkError:
              "No se pudo contactar a la API para guardar la receta.",
            archiveApiError: "La API no pudo archivar la receta ({{status}}).",
            archiveNetworkError:
              "No se pudo contactar a la API para archivar la receta.",
            imageApiError:
              "La API no pudo cargar o guardar la imagen de la receta ({{status}}).",
            imageNetworkError:
              "No se pudo contactar a la API para cargar o guardar la imagen.",
          },
        },
      },
    },
  },
  lng: "en",
  fallbackLng: "en",
  interpolation: {
    escapeValue: false,
  },
  returnNull: false,
});

export default i18n;
