/**
 * Coquille : thème Ant Design par jetons, clair et sombre, langue d'Ant Design et de dayjs, routes.
 * Patron SAGA App.tsx ; les couleurs viennent des paramètres de l'instance, jamais d'une constante.
 */
import React, { useCallback, useMemo, useState } from 'react';
import { BrowserRouter, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { ConfigProvider, Spin, theme as antTheme } from 'antd';
import frFR from 'antd/es/locale/fr_FR';
import nlNL from 'antd/es/locale/nl_NL';
import dayjs from 'dayjs';
import localizedFormat from 'dayjs/plugin/localizedFormat';
import 'dayjs/locale/fr';
import 'dayjs/locale/nl';
import utc from 'dayjs/plugin/utc';
import { AuthProvider, agentRoles, auditRoles, registerRoles, useAuth } from './contexts/AuthContext';
import { I18nProvider, useI18n } from './contexts/I18nContext';
import { SettingsProvider, type InstanceSettings } from './contexts/SettingsContext';
import AppLayout from './components/AppLayout';
import LoginPage from './pages/LoginPage';
import { loadSettings, applyThemeVariables, mix } from './settings';

const BannettesPage = React.lazy(() => import('./pages/BannettesPage'));
const RegisterPage = React.lazy(() => import('./pages/RegisterPage'));
const SearchPage = React.lazy(() => import('./pages/SearchPage'));
const DashboardPage = React.lazy(() => import('./pages/DashboardPage'));
const SubstitutionsPage = React.lazy(() => import('./pages/SubstitutionsPage'));
const OutgoingPage = React.lazy(() => import('./pages/OutgoingPage'));
const OutgoingBatchPage = React.lazy(() => import('./pages/OutgoingBatchPage'));
const TasksPage = React.lazy(() => import('./pages/TasksPage'));
const RegistrationPage = React.lazy(() => import('./pages/RegistrationPage'));
const InboxPage = React.lazy(() => import('./pages/InboxPage'));
const ConsultationsPage = React.lazy(() => import('./pages/ConsultationsPage'));
const GdprPage = React.lazy(() => import('./pages/GdprPage'));
const CircuitsPage = React.lazy(() => import('./pages/CircuitsPage'));
const ConnectorsPage = React.lazy(() => import('./pages/ConnectorsPage'));
const ImportPage = React.lazy(() => import('./pages/ImportPage'));
const CollegePage = React.lazy(() => import('./pages/CollegePage'));
const OAuthConsentPage = React.lazy(() => import('./pages/OAuthConsentPage'));
const StatsPage = React.lazy(() => import('./pages/StatsPage'));
const SettingsPage = React.lazy(() => import('./pages/SettingsPage'));
const ContactsPage = React.lazy(() => import('./pages/ContactsPage'));
const HomePage = React.lazy(() => import('./pages/HomePage'));
const EntitiesPage = React.lazy(() => import('./pages/EntitiesPage'));
const ServicesPage = React.lazy(() => import('./pages/ServicesPage'));
const TypesPage = React.lazy(() => import('./pages/TypesPage'));
const UsersPage = React.lazy(() => import('./pages/UsersPage'));
const TicketsPage = React.lazy(() => import('./pages/TicketsPage'));
const HelpPage = React.lazy(() => import('./pages/HelpPage'));
const AccessibilityPage = React.lazy(() => import('./pages/AccessibilityPage'));

dayjs.extend(localizedFormat);
dayjs.extend(utc);

const FONT = "'Inter', -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif";

export function buildTheme(s: InstanceSettings, dark: boolean) {
  const base = {
    token: { colorPrimary: s.theme.primary, borderRadius: 6, fontFamily: FONT },
    components: {
      // 0.11.0, kit de Renaud : barre latérale claire ; en sombre, les règles .app-nav de kit/kit.css remplacent ces couleurs.
      Menu: { groupTitleColor: '#595959', itemBg: 'transparent', subMenuItemBg: 'transparent', itemSelectedBg: mix(s.theme.primary, '#ffffff', 0.1), itemSelectedColor: s.theme.primary, itemBorderRadius: 0 },
      Card: { headerFontSize: 14 },
    },
  };
  if (dark) {
    return {
      algorithm: antTheme.darkAlgorithm,
      // 0.11.0 (contraste AA mesuré sur tous les écrans) : texte de description (titres de statistiques, textes secondaires, aides de champ,
      // listes vides) à 65 % au lieu de 45 % (4,4:1 mesuré).
      token: { ...base.token, colorLink: s.theme.primary_text_dark, colorBgLayout: '#141414', colorBgContainer: '#1f1f1f', colorTextDescription: 'rgba(255, 255, 255, 0.65)' },
      // Boutons de choix (Radio en boutons) : en sombre, la couleur principale employée comme texte est primary_text_dark,
      // la couleur de l'institution n'atteignant pas le contraste AA sur fond noir (défaut relevé en 0.2.0, présent depuis 0.1.0).
      // 0.11.7 (E124, fenêtres et tiroirs mesurés) : libellés des fiches (Descriptions) au gris des descriptions (4,4:1 mesuré à 45 %).
      components: { ...base.components, Table: { headerBg: '#262626', rowHoverBg: 'rgba(95,184,173,0.12)' }, Descriptions: { labelColor: 'rgba(255, 255, 255, 0.65)' }, Tabs: { itemSelectedColor: s.theme.primary_text_dark, inkBarColor: s.theme.primary_text_dark },
        Radio: { colorPrimary: s.theme.primary_text_dark, colorPrimaryHover: s.theme.primary_text_dark, colorPrimaryActive: s.theme.primary_text_dark } },
    };
  }
  return {
    // 0.11.0 (contraste AA mesuré sur tous les écrans) : texte de description au gris de --app-text-secondary (5,7:1 au lieu de 3,4:1) ;
    // rouge « danger » #cf1322 (5,6:1 au lieu de 3,3:1 pour #ff4d4f), boutons, messages d'erreur et alertes compris.
    token: { ...base.token, colorLink: s.theme.primary, colorText: '#444', colorTextSecondary: '#666', colorTextDescription: '#666', colorError: '#cf1322', colorBgLayout: '#f6f6f6', colorBgContainer: '#ffffff' },
    // 0.11.7 (E124) : libellés des fiches (Descriptions) au gris des descriptions, 5,7:1 au lieu de 3,4:1 (fiche d'un courrier, d'un ticket).
    components: { ...base.components, Table: { headerBg: '#fafafa', rowHoverBg: 'rgba(173,212,204,0.25)' }, Descriptions: { labelColor: '#666' } },
  };
}

function Loading() {
  return <div style={{ display: 'flex', justifyContent: 'center', alignItems: 'center', height: '100vh' }}><Spin size="large" /></div>;
}

/** Écran RGPD (0.6.7) : administrateur ou auditeur d'une entité ; le serveur recontrôle. */
function GdprOnly({ children }: { children: React.ReactElement }) {
  const { isAdmin, user } = useAuth();
  return isAdmin || auditRoles(user).length > 0 ? children : <Navigate to="/" replace />;
}

function AdminOnly({ children }: { children: React.ReactElement }) {
  const { isAdmin } = useAuth();
  return isAdmin ? children : <Navigate to="/" replace />;
}

/** Sans session : renvoi vers la connexion avec l'écran demandé, d'où part la connexion Microsoft sans clic (standard v3.3, section 8.6). */
function ToLogin() {
  const location = useLocation();
  return <Navigate to={`/login?next=${encodeURIComponent(location.pathname + location.search)}`} replace />;
}

/** Écran d'arrivée : les bannettes pour qui tient le registre ou traite le courrier d'un service, le journal pour l'auditeur, les entités et registres pour l'administrateur, l'accueil sinon. */
function Landing() {
  const { user, isAdmin } = useAuth();
  if (registerRoles(user).length > 0 || agentRoles(user).length > 0) return <Navigate to="/bannettes" replace />;
  if (auditRoles(user).length > 0) return <Navigate to="/consultations" replace />;
  return <Navigate to={isAdmin ? '/admin/registres' : '/accueil'} replace />;
}

function AppRoutes() {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  return (
    <React.Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/login" element={user ? <Navigate to="/" replace /> : <LoginPage />} />
        <Route path="/oauth/consent/:req" element={user ? <OAuthConsentPage /> : <ToLogin />} />
        <Route path="/" element={user ? <AppLayout /> : <ToLogin />}>
          <Route index element={<Landing />} />
          <Route path="accueil" element={<HomePage />} />
          <Route path="bannettes" element={<BannettesPage />} />
          <Route path="registre" element={<RegisterPage />} />
          <Route path="tableau-de-bord" element={<DashboardPage />} />
          <Route path="suppleances" element={<SubstitutionsPage />} />
          <Route path="sortant" element={<OutgoingPage />} />
          <Route path="sortant/serie" element={<OutgoingBatchPage />} />
          <Route path="recherche" element={<SearchPage />} />
          <Route path="taches" element={<TasksPage />} />
          <Route path="enregistrer" element={<RegistrationPage />} />
          <Route path="a-enregistrer" element={<InboxPage />} />
          <Route path="consultations" element={<ConsultationsPage />} />
          <Route path="contacts" element={<ContactsPage />} />
          <Route path="admin/utilisateurs" element={<AdminOnly><UsersPage /></AdminOnly>} />
          <Route path="admin/registres" element={<AdminOnly><EntitiesPage /></AdminOnly>} />
          <Route path="admin/services" element={<AdminOnly><ServicesPage /></AdminOnly>} />
          <Route path="admin/types" element={<TypesPage />} />
          <Route path="rgpd" element={<GdprOnly><GdprPage /></GdprOnly>} />
          <Route path="admin/circuits" element={<CircuitsPage />} />
          <Route path="admin/connecteurs" element={<AdminOnly><ConnectorsPage /></AdminOnly>} />
          <Route path="admin/import" element={<AdminOnly><ImportPage /></AdminOnly>} />
          <Route path="college" element={<CollegePage />} />
          <Route path="statistiques" element={<StatsPage />} />
          <Route path="admin/parametres" element={<AdminOnly><SettingsPage /></AdminOnly>} />
          <Route path="tickets" element={<TicketsPage />} />
          <Route path="help" element={<HelpPage />} />
          <Route path="accessibility" element={<AccessibilityPage />} />
        </Route>
        <Route path="*" element={user ? <Navigate to="/" replace /> : <ToLogin />} />
      </Routes>
    </React.Suspense>
  );
}

/** Applique thème et langue de la personne connectée (préférences en base). */
function Themed({ settings, children }: { settings: InstanceSettings; children: React.ReactNode }) {
  const { user } = useAuth();
  const { lang, setLang } = useI18n();
  const dark = user?.theme === 'sombre';
  React.useEffect(() => { if (user?.preferred_lang) setLang(user.preferred_lang); }, [user?.preferred_lang, setLang]);
  React.useEffect(() => { document.body.classList.toggle('app-dark', dark); }, [dark]);
  React.useEffect(() => { dayjs.locale(lang); }, [lang]);
  const theme = useMemo(() => buildTheme(settings, dark), [settings, dark]);
  return <ConfigProvider theme={theme} locale={lang === 'nl' ? nlNL : frFR}>{children}</ConfigProvider>;
}

export default function App({ initialSettings }: { initialSettings: InstanceSettings }) {
  const [settings, setSettings] = useState(initialSettings);
  const reload = useCallback(async () => {
    const s = await loadSettings();
    applyThemeVariables(s);
    setSettings(s);
  }, []);
  return (
    <SettingsProvider value={{ settings, reload }}>
      <BrowserRouter>
        <I18nProvider defaultLang={settings.app.default_lang}>
          <AuthProvider>
            <Themed settings={settings}>
              <AppRoutes />
            </Themed>
          </AuthProvider>
        </I18nProvider>
      </BrowserRouter>
    </SettingsProvider>
  );
}
