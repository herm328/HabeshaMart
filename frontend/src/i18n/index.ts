import i18n from 'i18next'
import { initReactI18next } from 'react-i18next'
import am from './locales/am.json'
import ar from './locales/ar.json'
import de from './locales/de.json'
import en from './locales/en.json'
import fr from './locales/fr.json'
import es from './locales/es.json'
import hi from './locales/hi.json'
import it from './locales/it.json'
import ja from './locales/ja.json'
import pt from './locales/pt.json'
import ru from './locales/ru.json'
import tr from './locales/tr.json'
import zh from './locales/zh.json'

export const supportedLanguages = [
  'en',
  'ar',
  'am',
  'de',
  'fr',
  'es',
  'hi',
  'pt',
  'zh',
  'ru',
  'it',
  'tr',
  'ja',
] as const
export type SupportedLanguage = (typeof supportedLanguages)[number]

const languageStorageKey = 'habeshamart.language'
const resources = {
  en: { translation: en },
  ar: { translation: ar },
  am: { translation: am },
  de: { translation: de },
  fr: { translation: fr },
  es: { translation: es },
  hi: { translation: hi },
  pt: { translation: pt },
  zh: { translation: zh },
  ru: { translation: ru },
  it: { translation: it },
  tr: { translation: tr },
  ja: { translation: ja },
}

function isSupportedLanguage(
  language: string | null,
): language is SupportedLanguage {
  return supportedLanguages.some((supportedLanguage) => supportedLanguage === language)
}

function updateDocumentLanguage(language: string) {
  const activeLanguage = isSupportedLanguage(language) ? language : 'en'
  document.documentElement.lang = activeLanguage
  document.documentElement.dir = activeLanguage === 'ar' ? 'rtl' : 'ltr'
}

function getSavedLanguage(): SupportedLanguage {
  try {
    const savedLanguage = window.localStorage.getItem(languageStorageKey)
    return isSupportedLanguage(savedLanguage) ? savedLanguage : 'en'
  } catch (error) {
    console.error('Could not read the saved language preference.', error)
    return 'en'
  }
}

void i18n.use(initReactI18next).init({
  resources,
  lng: getSavedLanguage(),
  fallbackLng: 'en',
  interpolation: {
    escapeValue: false,
  },
  returnNull: false,
})

i18n.on('languageChanged', (language) => {
  updateDocumentLanguage(language)
  try {
    window.localStorage.setItem(languageStorageKey, language)
  } catch (error) {
    console.error('Could not save the language preference.', error)
  }
})

updateDocumentLanguage(i18n.resolvedLanguage ?? i18n.language)

export default i18n
