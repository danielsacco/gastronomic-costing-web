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
