import React from "react";

const navigationItems = [
  { label: "Explore", view: "explore", href: "/explore" },
  { label: "Flights", view: "flights", href: "/flights" },
  { label: "Bookings", view: "bookings", href: "/bookings" },
  { label: "Wishlist", view: "wishlist", href: "/wishlist" },
];

export default function Navbar({ activeView, onNavigate, onSignOut }) {
  const navigateTo = (event, path) => {
    event.preventDefault();
    onNavigate(path);
  };

  return (
    <header className="workspace-navbar">
      <div className="workspace-navbar__inner">
        <a
          className="workspace-brand"
          href="/explore"
          onClick={(event) => navigateTo(event, "/explore")}
        >
          <span className="workspace-brand__mark" aria-hidden="true">
            <svg viewBox="0 0 32 32" fill="none">
              <path d="m28 4-8.2 24-4.6-10.8L4 12.6 28 4Z" fill="currentColor" />
              <path d="m15.2 17.2 6.1-6.1" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" />
            </svg>
          </span>
          <span>wayfarer<span className="workspace-brand__period">.</span></span>
        </a>

        <div className="workspace-navbar__controls">
          <nav className="workspace-nav" aria-label="Main navigation">
            {navigationItems.map((item) => (
              <a
                key={item.view}
                className={`workspace-nav__link${activeView === item.view ? " is-active" : ""}`}
                href={item.href}
                aria-current={activeView === item.view ? "page" : undefined}
                onClick={(event) => navigateTo(event, item.href)}
              >
                {item.label}
              </a>
            ))}
          </nav>

          <div className="workspace-navbar__account">
            <a
              className={`workspace-nav__link${activeView === "account" ? " is-active" : ""}`}
              href="/account"
              aria-current={activeView === "account" ? "page" : undefined}
              onClick={(event) => navigateTo(event, "/account")}
            >
              Account
            </a>
            <button className="workspace-signout" type="button" onClick={onSignOut}>
              Sign out
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
