import enAuth from './locales/en/auth.json'
import enBoulders from './locales/en/boulders.json'
import enCommon from './locales/en/common.json'
import enCompetitions from './locales/en/competitions.json'
import enEditor from './locales/en/editor.json'
import enLanding from './locales/en/landing.json'
import enLogbook from './locales/en/logbook.json'
import enHoldMap from './locales/en/holdMap.json'
import enGyms from './locales/en/gyms.json'
import enTerms from './locales/en/terms.json'
import enUsers from './locales/en/users.json'
import enWalls from './locales/en/walls.json'
import esAuth from './locales/es/auth.json'
import esBoulders from './locales/es/boulders.json'
import esCommon from './locales/es/common.json'
import esCompetitions from './locales/es/competitions.json'
import esEditor from './locales/es/editor.json'
import esLanding from './locales/es/landing.json'
import esLogbook from './locales/es/logbook.json'
import esHoldMap from './locales/es/holdMap.json'
import esGyms from './locales/es/gyms.json'
import esTerms from './locales/es/terms.json'
import esUsers from './locales/es/users.json'
import esWalls from './locales/es/walls.json'

export const SUPPORTED_LANGUAGES = ['es', 'en'] as const
export type Language = (typeof SUPPORTED_LANGUAGES)[number]

export const defaultNS = 'common'

export const resources = {
  es: {
    common: esCommon,
    auth: esAuth,
    gyms: esGyms,
    walls: esWalls,
    users: esUsers,
    boulders: esBoulders,
    editor: esEditor,
    competitions: esCompetitions,
    holdMap: esHoldMap,
    logbook: esLogbook,
    landing: esLanding,
    terms: esTerms,
  },
  en: {
    common: enCommon,
    auth: enAuth,
    gyms: enGyms,
    walls: enWalls,
    users: enUsers,
    boulders: enBoulders,
    editor: enEditor,
    competitions: enCompetitions,
    holdMap: enHoldMap,
    logbook: enLogbook,
    landing: enLanding,
    terms: enTerms,
  },
} as const
