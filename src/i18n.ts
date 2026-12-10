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
