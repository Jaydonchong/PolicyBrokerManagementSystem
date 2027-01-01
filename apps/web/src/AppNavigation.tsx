import { useEffect, useRef, useState, type MouseEvent, type ReactNode } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { entityKinds, entityLabels } from './data/model';
import {
  dashboardSectionFromParams,
  dashboardSections,
  isSettingsSection,
  pathForDashboardSection,
  pathForPage,
  settingsSections,
  type Page,
} from './navigation';
import { useMediaQuery } from './useMediaQuery';

export function AppNavigation({
  page,
  userName,
  onPageLinkClick,
  onReset,
  onLogOut,
  children,
}: {
  page: Page | null;
  userName: string;
  onPageLinkClick: (event: MouseEvent<HTMLAnchorElement>) => void;
  onReset: () => void;
  onLogOut: () => void;
  children: ReactNode;
}) {
  const narrow = useMediaQuery('(max-width: 800px)');
  const location = useLocation();
  const dashboardSection = dashboardSectionFromParams(new URLSearchParams(location.search));
  const [navigation, setNavigation] = useState<{ narrow: boolean; open: boolean } | null>(null);
  const open = navigation?.narrow === narrow ? navigation.open : false;
  const menuButton = useRef<HTMLButtonElement>(null);
  const sidebar = useRef<HTMLElement>(null);

  function closeNavigation() {
    setNavigation({ narrow, open: false });
    menuButton.current?.focus();
  }

  function handlePageLinkClick(event: MouseEvent<HTMLAnchorElement>) {
    onPageLinkClick(event);
    const isCurrentTab =
      event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey;
    if (narrow && isCurrentTab) closeNavigation();
  }

  useEffect(() => {
    if (!narrow || !open) return;
    sidebar.current?.querySelector<HTMLAnchorElement>('a')?.focus();
    function handleNavigationKey(event: KeyboardEvent) {
      if (event.key === 'Escape') {
        setNavigation({ narrow: true, open: false });
        menuButton.current?.focus();
      }
      if (event.key === 'Tab') {
        const links = sidebar.current?.querySelectorAll<HTMLElement>('a, button');
        const first = links?.[0];
        const last = links?.[links.length - 1];
        if (event.shiftKey && document.activeElement === menuButton.current) {
          event.preventDefault();
          last?.focus();
        } else if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          menuButton.current?.focus();
        } else if (!event.shiftKey && document.activeElement === menuButton.current) {
          event.preventDefault();
          first?.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          menuButton.current?.focus();
        }
      }
    }
    document.addEventListener('keydown', handleNavigationKey);
    return () => document.removeEventListener('keydown', handleNavigationKey);
  }, [narrow, open]);

  return (
    <div className="app-shell">
      <header className="app-header">
        <button
          ref={menuButton}
          className="navigation-toggle"
          type="button"
          aria-label={open ? 'Close navigation' : 'Open navigation'}
          aria-expanded={open}
          aria-controls="app-navigation"
          onClick={() => (open ? closeNavigation() : setNavigation({ narrow, open: true }))}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true">
            <path d="M3 6h18M3 12h18M3 18h18" />
          </svg>
        </button>
        <Link
          className="brand"
          aria-label="Dashboard"
          to={pathForPage('dashboard')}
          onClick={handlePageLinkClick}
        >
          <img src={`${import.meta.env.BASE_URL}ims-logo.svg`} alt="" width="120" height="24" />
        </Link>
        <nav className="desktop-main-nav" aria-label="Main navigation">
          <div className="nav-group" role="group" aria-label="Records">
            {entityKinds
              .filter(
                (kind) =>
                  !isSettingsSection(kind) && kind !== 'customers' && kind !== 'endorsements',
              )
              .map((kind) => (
                <NavLink
                  caseSensitive
                  key={kind}
                  to={pathForPage(kind)}
                  onClick={handlePageLinkClick}
                >
                  {entityLabels[kind].plural}
                </NavLink>
              ))}
          </div>
          <div className="nav-group nav-actions" role="group" aria-label="Configuration">
            <NavLink caseSensitive to={pathForPage('customers')} onClick={handlePageLinkClick}>
              Customers
            </NavLink>
            <Link
              to={pathForPage('companies')}
              aria-current={isSettingsSection(page) ? 'page' : undefined}
              onClick={handlePageLinkClick}
            >
              Settings
            </Link>
            <button className="reset-button" type="button" onClick={onReset}>
              Reset sample data
            </button>
          </div>
        </nav>
        <details
          className="nav-user"
          onBlur={(event) => {
            if (!event.currentTarget.contains(event.relatedTarget))
              event.currentTarget.open = false;
          }}
          onKeyDown={(event) => {
            if (event.key === 'Escape') {
              event.currentTarget.open = false;
              event.currentTarget.querySelector('summary')?.focus();
            }
          }}
        >
          <summary>
            <span>Logged in as</span>
            <strong>{userName}</strong>
          </summary>
          <div className="nav-user-dropdown">
            <button type="button" onClick={onLogOut}>
              Log out
            </button>
          </div>
        </details>
      </header>
      <button
        className="navigation-scrim"
        type="button"
        aria-label="Close navigation"
        tabIndex={-1}
        data-open={open && narrow}
        onClick={closeNavigation}
      />
      <div className="app-body">
        <aside
          ref={sidebar}
          id="app-navigation"
          className="app-navigation"
          data-open={open}
          inert={!narrow || !open}
          aria-hidden={!narrow || !open}
        >
          <nav aria-label="Main navigation">
            <div className="nav-group">
              <NavLink to={pathForPage('dashboard')} onClick={handlePageLinkClick}>
                Dashboard
              </NavLink>
            </div>
            <div className="nav-group" role="group" aria-label="Records">
              {entityKinds
                .filter((kind) => !isSettingsSection(kind) && kind !== 'customers')
                .map((kind) => (
                  <NavLink
                    caseSensitive
                    key={kind}
                    to={pathForPage(kind)}
                    onClick={handlePageLinkClick}
                  >
                    {entityLabels[kind].plural}
                  </NavLink>
                ))}
            </div>
            <div className="nav-group" role="group" aria-label="Configuration">
              <NavLink caseSensitive to={pathForPage('customers')} onClick={handlePageLinkClick}>
                Customers
              </NavLink>
              <Link
                to={pathForPage('companies')}
                aria-current={isSettingsSection(page) ? 'page' : undefined}
                onClick={handlePageLinkClick}
              >
                Settings
              </Link>
            </div>
            {page === 'dashboard' && (
              <nav className="settings-nav dashboard-navigation" aria-label="Dashboards">
                <span className="eyebrow">Dashboards</span>
                {dashboardSections.map(([section, label]) => (
                  <Link
                    key={section}
                    to={pathForDashboardSection(section)}
                    aria-current={dashboardSection === section ? 'page' : undefined}
                    onClick={handlePageLinkClick}
                  >
                    {label}
                  </Link>
                ))}
              </nav>
            )}
            {isSettingsSection(page) && (
              <nav className="settings-nav" aria-label="Setting Groups">
                <span className="eyebrow">Setting Groups</span>
                {settingsSections.map((section) => (
                  <NavLink
                    caseSensitive
                    key={section}
                    to={pathForPage(section)}
                    onClick={handlePageLinkClick}
                  >
                    {section === 'options' ? 'Option values' : entityLabels[section].plural}
                  </NavLink>
                ))}
              </nav>
            )}
            <div className="navigation-tools">
              <button
                className="reset-button"
                type="button"
                onClick={() => {
                  if (narrow) closeNavigation();
                  onReset();
                }}
              >
                Reset sample data
              </button>
            </div>
          </nav>
        </aside>
        {children}
      </div>
    </div>
  );
}
