import React, { createContext, useContext, useState, useEffect, useCallback, useMemo } from 'react';

interface RouterContextType {
  path: string;
  searchParams: URLSearchParams;
  query: Record<string, string>;
  navigate: (to: string, options?: { replace?: boolean }) => void;
}

const RouterContext = createContext<RouterContextType | null>(null);

export const RouterProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [currentUrl, setCurrentUrl] = useState(() => {
    if (typeof window !== 'undefined') {
      return window.location.pathname + window.location.search;
    }
    return '/';
  });

  useEffect(() => {
    const handlePopState = () => {
      setCurrentUrl(window.location.pathname + window.location.search);
    };

    window.addEventListener('popstate', handlePopState);
    return () => window.removeEventListener('popstate', handlePopState);
  }, []);

  // Ensure any route transition scrolls to the top of the new page
  useEffect(() => {
    if (typeof window !== 'undefined' && !window.location.hash) {
      window.scrollTo(0, 0);
    }
  }, [currentUrl]);

  const navigate = useCallback((to: string, options?: { replace?: boolean }) => {
    if (typeof window === 'undefined') return;

    if (options?.replace) {
      window.history.replaceState({}, '', to);
    } else {
      window.history.pushState({}, '', to);
    }

    setCurrentUrl(to);

    // Scroll to top on navigation unless hash is present
    if (!to.includes('#')) {
      window.scrollTo(0, 0);
    }
  }, []);

  const path = useMemo(() => {
    const qIndex = currentUrl.indexOf('?');
    return qIndex === -1 ? currentUrl : currentUrl.slice(0, qIndex);
  }, [currentUrl]);

  const searchParams = useMemo(() => {
    const qIndex = currentUrl.indexOf('?');
    return new URLSearchParams(qIndex === -1 ? '' : currentUrl.slice(qIndex + 1));
  }, [currentUrl]);

  const query = useMemo(() => {
    const result: Record<string, string> = {};
    searchParams.forEach((val, key) => {
      result[key] = val;
    });
    return result;
  }, [searchParams]);

  const value = useMemo(
    () => ({
      path,
      searchParams,
      query,
      navigate,
    }),
    [path, searchParams, query, navigate]
  );

  return <RouterContext.Provider value={value}>{children}</RouterContext.Provider>;
};

export function useRouter(): RouterContextType {
  const context = useContext(RouterContext);
  if (!context) {
    throw new Error('useRouter must be used within a RouterProvider');
  }
  return context;
}

interface LinkProps extends React.AnchorHTMLAttributes<HTMLAnchorElement> {
  href: string;
  className?: string;
  children: React.ReactNode;
  replace?: boolean;
}

export const Link: React.FC<LinkProps> = ({ href, className = '', children, replace = false, onClick, ...props }) => {
  const { navigate } = useRouter();

  const handleClick = (e: React.MouseEvent<HTMLAnchorElement>) => {
    if (onClick) {
      onClick(e);
    }

    // Allow default browser behavior for cmd/ctrl/middle click
    if (
      e.defaultPrevented ||
      e.button !== 0 ||
      e.metaKey ||
      e.ctrlKey ||
      e.altKey ||
      e.shiftKey ||
      href.startsWith('http://') ||
      href.startsWith('https://') ||
      href.startsWith('mailto:')
    ) {
      return;
    }

    e.preventDefault();
    navigate(href, { replace });
  };

  return (
    <a href={href} onClick={handleClick} className={className} {...props}>
      {children}
    </a>
  );
};
