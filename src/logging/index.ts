/**
 * Public entry point of the logging framework.
 * Import from `src/logging` rather than reaching into individual files.
 */
export type { LogLevelName, LogRecord, LogTransport } from './types';
export type { InteractionListener } from './logger';
export {
  getLogger,
  addTransport,
  removeTransport,
  getTransportNames,
  setGlobalLevel,
  logInteraction,
  logPageView,
  onInteraction,
  PAGE_VIEW_ACTION,
  buildRecord,
} from './logger';
export { ConsoleTransport } from './transports/consoleTransport';
export { LocalStorageTransport } from './transports/localStorageTransport';
export { IndexedDbTransport } from './transports/indexedDbTransport';
