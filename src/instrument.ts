import { startReporting } from './lib/errorReporting';

declare const __CLIENT_DSN__: string;
export const reportError = __CLIENT_DSN__ ? startReporting(__CLIENT_DSN__) : undefined;
