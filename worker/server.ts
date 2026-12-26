import { passwordService } from './lib/password';
import type { PasswordWork } from './lib/passwordWork';
import { catalogCache } from './lib/catalogCache';
import { createApp, type AppDeps } from './app';
import { authRoutes } from './routes/auth';
import { publicRoutes } from './routes/public';
import { adminProductRoutes } from './routes/adminProducts';
import { adminAnalyticsRoutes } from './routes/adminAnalytics';
import { adminSecurityRoutes } from './routes/adminSecurity';
import { webhookRoutes } from './routes/webhooks';
import { adminSiteTextRoutes, publicSiteTextRoutes } from './routes/siteText';
import { adminCollectionRoutes, publicCollectionRoutes } from './routes/collections';
import { adminSetupRoutes, publicSetupRoutes } from './routes/setups';
import { pageRoutes } from './routes/pages';
import { adminProductImportRoutes } from './routes/adminProductImports';
import { createSelectedProductImportProvider } from './lib/productImport/composition';

/** Builds the full API. Shared by the Worker entry point and the test harness. */
export function buildApp({ passwordWork, ...deps }: Omit<AppDeps, 'passwords'> & { passwordWork: () => PasswordWork }) {
  const app = createApp({
    ...deps,
    passwords: passwordService(passwordWork, deps.config.recoveryPepper),
    productImporter: deps.productImporter ?? createSelectedProductImportProvider(),
  });
  for (const path of ['/api/products', '/api/collections', '/api/setups', '/api/site-text']) app.use(path, catalogCache);
  app.route('/', publicRoutes);
  app.route('/', pageRoutes);
  app.route('/api/auth', authRoutes);
  app.route('/api/admin/products', adminProductRoutes);
  app.route('/api/admin/product-imports', adminProductImportRoutes);
  app.route('/api/admin/analytics', adminAnalyticsRoutes);
  app.route('/api/admin/site-text', adminSiteTextRoutes);
  app.route('/api/site-text', publicSiteTextRoutes);
  app.route('/api/admin/collections', adminCollectionRoutes);
  app.route('/api/collections', publicCollectionRoutes);
  app.route('/api/admin/setups', adminSetupRoutes);
  app.route('/api/setups', publicSetupRoutes);
  app.route('/api/admin', adminSecurityRoutes);
  app.route('/api/webhooks', webhookRoutes);
  return app;
}
