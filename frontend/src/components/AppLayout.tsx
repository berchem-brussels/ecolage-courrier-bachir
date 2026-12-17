/**
 * Mise en page (patron SAGA AppLayout.tsx, standard v3.2 section 12.3) :
 * menu latéral clair de 230 px replié à 80 px (kit de Renaud, 0.11.0), tiroir de 260 px sous 768 px, en-tête blanc de 56 px collant,
 * bascule Simple ou Complet, langue, thème, menu de l'utilisateur, lien d'évitement, chatbot. En-tête adaptatif (0.11.0, kit/header.ts) :
 * selon sa largeur utile, des éléments passent dans le menu de la personne ou gardent leur seule icône, sans défilement horizontal.
 */
import { useEffect, useMemo, useState } from 'react';
import { Avatar, Button, Drawer, Dropdown, Grid, Input, Layout, Popover, Segmented, Select, Tag, Tooltip } from 'antd';
import type { MenuProps } from 'antd';
import SubstitutionBanner from './SubstitutionBanner';
import {
  QuestionCircleOutlined, MenuFoldOutlined, MenuUnfoldOutlined, LogoutOutlined, LockOutlined, SunOutlined, MoonOutlined,
  RobotOutlined, NotificationOutlined, FlagOutlined, CompassOutlined, MailOutlined, CheckOutlined, SearchOutlined,
} from '@ant-design/icons';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import SideMenu from '../kit/SideMenu';
import { capsOf } from '../kit/menu';
import { headerFit, headerRoom } from '../kit/header';
import { useI18n } from '../contexts/I18nContext';
import { useSettings } from '../contexts/SettingsContext';
import AppMark from './AppMark';
import Chatbot from './Chatbot';
import PasswordModal from './PasswordModal';
import NotifyEmailModal from './NotifyEmailModal';
import GrantsModal from './GrantsModal';
import ReleaseNotes from './ReleaseNotes';
import ReportTicketModal from './ReportTicketModal';
import HelpButton from '../help/HelpButton';
import NotificationBell from './NotificationBell';
import HeaderEntity from './HeaderEntity';
import Shortcuts from './Shortcuts';
import GuidedTour from './GuidedTour';

const { Header, Sider, Content } = Layout;

export default function AppLayout() {
  const screens = Grid.useBreakpoint();
  // Grid.useBreakpoint() est vide au premier rendu : on attend la vraie valeur (piège SAGA 84)
  const isMobile = screens.md === false;
  const [collapsed, setCollapsed] = useState(false);
  // 0.11.0 : largeur de la fenêtre suivie pour l'en-tête adaptatif (kit/header.ts) ; jusqu'à la 0.10.2, seul le seuil de 992 px comptait.
  const [viewport, setViewport] = useState(() => (typeof window === 'undefined' ? 1440 : window.innerWidth));
  useEffect(() => {
    const onResize = () => setViewport(window.innerWidth);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);
  const [searchOpen, setSearchOpen] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [pwdOpen, setPwdOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);
  const [grantsOpen, setGrantsOpen] = useState(false);
  const [releaseOpen, setReleaseOpen] = useState(false);
  const [reportOpen, setReportOpen] = useState(false);
  const { user, isAdmin, logout, savePreferences } = useAuth();
  const { t, lang, setLang } = useI18n();
  const { settings } = useSettings();
  // Étiquette d'environnement (acceptance, test) : jamais en production, où sa place revient aux autres éléments de l'en-tête.
  const envTag = !!settings.environment && settings.environment !== 'production';
  const fit = headerFit(headerRoom(viewport, isMobile, collapsed), envTag);
  const navigate = useNavigate();
  const location = useLocation();
  const dark = user?.theme === 'sombre';

  // Menus de confort : le serveur recontrôle chaque appel (standard v3.2, section 8.4). Depuis la 0.11.0, la définition du menu
  // (entrées, groupes par thèmes et par parcours, mots de la recherche) est dans kit/menu.tsx, partagée avec le mode d'emploi.
  const caps = useMemo(() => capsOf(user, isAdmin), [user, isAdmin]);
  const treats = caps.treats;
  const go = (key: string) => { navigate(key); setDrawerOpen(false); };
  const changeLang = (l: 'fr' | 'nl') => { setLang(l); savePreferences({ preferred_lang: l }); };

  // 0.11.0, kit de Renaud : barre latérale claire, menu à groupes repliables, « Trouver un écran », Par thèmes ou Par parcours.
  const sidebar = (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%' }}>
      <div className="app-sider-head" style={{ height: 64, flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: collapsed && !isMobile ? 'center' : 'flex-start', padding: collapsed && !isMobile ? '0 8px' : '0 16px' }}>
        <AppMark collapsed={collapsed && !isMobile} />
      </div>
      <nav aria-label={t('layout.nav')} style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
        <SideMenu caps={caps} t={t} pathname={location.pathname} collapsed={collapsed && !isMobile} onNavigate={go}
          initialView={user?.ui_menu_view} onViewChange={(v) => savePreferences({ ui_menu_view: v })} />
      </nav>
      {!(collapsed && !isMobile) && (
        <div className="app-sider-version" style={{ padding: '8px 0 12px', textAlign: 'center', fontSize: 10, letterSpacing: 1, flexShrink: 0 }}>
          v{settings.version}
        </div>
      )}
    </div>
  );

  const mode = user?.ui_mode || 'simple';
  // 0.11.1 : coche cachée aux technologies d'assistance (son nom anglais « check » précédait le libellé) ; le choix actif est dit en
  // texte, « (choix actuel) », pour le lecteur d'écran seulement.
  const mark = (on: boolean) => (on ? <CheckOutlined aria-hidden /> : <span aria-hidden style={{ display: 'inline-block', width: 14 }} />);
  const choice = (label: string, on: boolean) => <span>{label}{on ? ' ' : ''}{on && <span className="sr-only">({t('layout.current')})</span>}</span>;
  const userMenu: MenuProps = {
    items: [
      // Éléments de l'en-tête repliés dans ce menu quand la place manque (kit/header.ts).
      ...(!fit.modeLang ? [
        { type: 'group' as const, key: 'g-mode', label: t('layout.mode'), children: (['simple', 'complet'] as const).map((m) => ({ key: `mode:${m}`, icon: mark(mode === m), label: choice(t(`layout.mode.${m}`), mode === m) })) },
        { type: 'group' as const, key: 'g-lang', label: t('layout.lang'), children: [{ key: 'lang:fr', icon: mark(lang === 'fr'), label: choice('FR · Français', lang === 'fr') }, { key: 'lang:nl', icon: mark(lang === 'nl'), label: choice('NL · Nederlands', lang === 'nl') }] },
        { type: 'divider' as const },
      ] : []),
      ...(!fit.theme ? [{ key: 'theme', icon: dark ? <SunOutlined aria-hidden /> : <MoonOutlined aria-hidden />, label: dark ? t('layout.theme.light') : t('layout.theme.dark') }] : []),
      { key: 'tour', icon: <CompassOutlined aria-hidden />, label: t('tour.replay') },
      { key: 'shortcuts', icon: <QuestionCircleOutlined aria-hidden />, label: t('shortcut.title') },
      { key: 'notifmail', icon: <MailOutlined aria-hidden />, label: t('notifmail.title') },
      { key: 'grants', icon: <RobotOutlined aria-hidden />, label: t('grant.title') },
      { key: 'release', icon: <NotificationOutlined aria-hidden />, label: t('release.menu') },
      { key: 'password', icon: <LockOutlined aria-hidden />, label: t('layout.password') },
      { key: 'logout', icon: <LogoutOutlined aria-hidden />, label: t('layout.logout') },
    ],
    onClick: ({ key }) => {
      if (key === 'mode:simple' || key === 'mode:complet') savePreferences({ ui_mode: key.slice(5) as 'simple' | 'complet' });
      else if (key === 'lang:fr' || key === 'lang:nl') changeLang(key.slice(5) as 'fr' | 'nl');
      else if (key === 'theme') savePreferences({ theme: dark ? 'clair' : 'sombre' });
      else if (key === 'tour') window.dispatchEvent(new Event('courrier:tour'));
      else if (key === 'shortcuts') window.dispatchEvent(new Event('courrier:shortcuts'));
      else if (key === 'password') setPwdOpen(true);
      else if (key === 'notifmail') setNotifOpen(true);
      else if (key === 'grants') setGrantsOpen(true);
      else if (key === 'release') setReleaseOpen(true);
      else logout();
    },
  };

  const globalSearch = (inPopover: boolean) => (
    <Input.Search size="small" allowClear name="q-global" aria-label={t('search.global')} placeholder={t('search.global.placeholder')} style={{ width: inPopover ? 240 : 210 }} autoFocus={inPopover}
      onSearch={(v) => { const q = v.trim(); if (q) { setSearchOpen(false); navigate(`/recherche?q=${encodeURIComponent(q)}`); } }} />
  );

  const width = collapsed ? 80 : 230;
  return (
    <Layout style={{ minHeight: '100vh' }}>
      <a className="skip-link" href="#main-content">{t('layout.skip')}</a>
      <ReportTicketModal open={reportOpen} onClose={() => setReportOpen(false)} />
      <NotifyEmailModal open={notifOpen} onClose={() => setNotifOpen(false)} />
      <GrantsModal open={grantsOpen} onClose={() => setGrantsOpen(false)} />
      <ReleaseNotes open={releaseOpen} onClose={() => setReleaseOpen(false)} />
      <PasswordModal open={pwdOpen || user?.must_change_password === 1} forced={user?.must_change_password === 1} onClose={() => setPwdOpen(false)} />
      {!isMobile && (
        <Sider trigger={null} collapsible collapsed={collapsed} width={230} className="app-sider"
          style={{ position: 'fixed', left: 0, top: 0, bottom: 0, zIndex: 10, overflow: 'auto' }}>
          {sidebar}
        </Sider>
      )}
      {isMobile && (
        <Drawer placement="left" open={drawerOpen} onClose={() => setDrawerOpen(false)} width={260}
          styles={{ body: { padding: 0, background: 'var(--app-bg-container)' }, header: { display: 'none' } }}>
          {sidebar}
        </Drawer>
      )}
      <Layout style={{ marginLeft: isMobile ? 0 : width, transition: 'margin-left 0.2s' }}>
        <Header style={{ padding: '0 16px', background: 'var(--app-bg-container)', display: 'flex', alignItems: 'center', justifyContent: 'space-between', borderBottom: '1px solid var(--app-border)', position: 'sticky', top: 0, zIndex: 9, boxShadow: '0 1px 4px rgba(0,0,0,0.04)', height: 56 }}>
          <Button type="text" aria-label={t('layout.menu')}
            icon={isMobile || collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
            onClick={() => (isMobile ? setDrawerOpen(true) : setCollapsed(!collapsed))} />
          <div style={{ display: 'flex', alignItems: 'center', gap: fit.labels ? 12 : 4, minWidth: 0 }}>
            {envTag && fit.tag && <Tag color="orange">{t(`env.${settings.environment}`)}</Tag>}
            {treats && (fit.searchBox ? globalSearch(false) : (
              <Popover trigger="click" placement="bottomRight" open={searchOpen} onOpenChange={setSearchOpen} content={globalSearch(true)}>
                <Button size="small" aria-label={t('search.global')} icon={<SearchOutlined />} />
              </Popover>
            ))}
            <HeaderEntity compact={!fit.labels} />
            <HelpButton compact={!fit.labels} />
            <Button size="small" aria-label={t('tickets.report')} icon={<FlagOutlined />} onClick={() => setReportOpen(true)}>{fit.labels ? t('tickets.report') : null}</Button>
            {fit.modeLang && <Segmented size="small" aria-label={t('layout.mode')} value={mode}
              onChange={(v) => savePreferences({ ui_mode: v as 'simple' | 'complet' })}
              options={[{ label: t('layout.mode.simple'), value: 'simple' }, { label: t('layout.mode.complet'), value: 'complet' }]} />}
            {treats && <NotificationBell compact={isMobile} />}
            {fit.modeLang && <Select size="small" aria-label={t('layout.lang')} value={lang} onChange={changeLang} style={{ width: 64 }}
              options={[{ value: 'fr', label: 'FR' }, { value: 'nl', label: 'NL' }]} />}
            {fit.theme && <Tooltip title={dark ? t('layout.theme.light') : t('layout.theme.dark')}>
              <Button type="text" aria-label={dark ? t('layout.theme.light') : t('layout.theme.dark')}
                icon={dark ? <SunOutlined /> : <MoonOutlined />} onClick={() => savePreferences({ theme: dark ? 'clair' : 'sombre' })} />
            </Tooltip>}
            <Dropdown menu={userMenu} trigger={['click']}>
              <Button type="text" aria-label={`${user?.first_name || ''} ${user?.last_name || ''}`} style={{ display: 'flex', alignItems: 'center', gap: 6, height: 44, padding: isMobile ? '0 4px' : undefined }}>
                <Avatar size={30} style={{ background: 'var(--app-primary)', flexShrink: 0 }}>{user?.first_name?.[0]}{user?.last_name?.[0]}</Avatar>
                {fit.name && <span style={{ fontSize: 12, fontWeight: 500, maxWidth: 160, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.first_name} {user?.last_name}</span>}
              </Button>
            </Dropdown>
          </div>
        </Header>
        <Content id="main-content" role="main" aria-label={t('layout.main')} style={{ padding: isMobile ? 12 : 24, background: 'var(--app-bg-page)', minHeight: 'calc(100vh - 56px)' }}>
          <SubstitutionBanner />
          <Outlet />
          <Chatbot />
          <Shortcuts />
          <GuidedTour />
        </Content>
      </Layout>
    </Layout>
  );
}
