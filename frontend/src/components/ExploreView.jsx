import React, { useEffect, useMemo, useState } from "react";
import { apiRequest } from "../services/api.js";

const CATEGORIES = [
  { value: "destinations", label: "Destinations", endpoint: "/api/destinations" },
  { value: "tours", label: "Tours", endpoint: "/api/tours" },
  { value: "hotels", label: "Hotels", endpoint: "/api/hotels" },
];

function getRecords(category, response) {
  if (category === "destinations") {
    if (Array.isArray(response)) return response;
    throw new Error("The destinations response had an unexpected format.");
  }

  const records = response?.[category];
  if (Array.isArray(records)) return records;
  throw new Error(`The ${category} response had an unexpected format.`);
}

function getTitle(item, category) {
  return category === "tours" ? item.title : item.name;
}

function getLocation(item, category) {
  if (category === "destinations") {
    return [item.city, item.country].filter(Boolean).join(", ");
  }

  const destination = item.destination;
  if (!destination || typeof destination !== "object") return "Destination details unavailable";
  return [destination.city, destination.country].filter(Boolean).join(", ") ||
    destination.name ||
    "Destination details unavailable";
}

function formatAmount(value) {
  const amount = Number(value);
  if (!Number.isFinite(amount)) return null;
  return new Intl.NumberFormat(undefined, {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  }).format(amount);
}

function getCardDetails(item, category) {
  if (category === "tours") {
    const price = formatAmount(item.price);
    return [
      item.duration,
      price === null ? null : `Price ${price}`,
    ].filter(Boolean);
  }

  if (category === "hotels") {
    const price = formatAmount(item.pricePerNight);
    return [
      price === null ? null : `${price} per night`,
      Number.isFinite(Number(item.rating)) ? `${Number(item.rating).toFixed(1)} / 5 rating` : null,
    ].filter(Boolean);
  }

  return [];
}

function ExploreCard({
  item,
  category,
  savingWishlist,
  creatingBooking,
  onSaveToWishlist,
  onBookNow,
}) {
  const [imageFailed, setImageFailed] = useState(false);
  const title = getTitle(item, category) || "Untitled";
  const imageUrl = typeof item.imageUrl === "string" ? item.imageUrl.trim() : "";
  const details = getCardDetails(item, category);
  const amenities = category === "hotels" && Array.isArray(item.amenities)
    ? item.amenities.filter(Boolean).slice(0, 3)
    : [];

  return (
    <article className="explore-card">
      <div className="explore-card__image">
        {imageUrl && !imageFailed ? (
          <img
            src={imageUrl}
            alt={title}
            loading="lazy"
            onError={() => setImageFailed(true)}
          />
        ) : (
          <div className="explore-card__image-fallback" aria-label="No image available">
            <span aria-hidden="true">✦</span>
            <small>WAYFARER</small>
          </div>
        )}
        {item.isFeatured && <span className="explore-card__featured">Featured</span>}
      </div>

      <div className="explore-card__body">
        <p className="explore-card__location">{getLocation(item, category)}</p>
        <h3>{title}</h3>
        <p className="explore-card__description">
          {item.description || "Discover more about this place and plan your next journey."}
        </p>

        {(details.length > 0 || amenities.length > 0) && (
          <div className="explore-card__details">
            {details.map((detail) => <span key={detail}>{detail}</span>)}
            {amenities.map((amenity) => <span key={amenity}>{amenity}</span>)}
          </div>
        )}
      </div>

      <div className="explore-card__actions">
        <button
          className="explore-card__save"
          type="button"
          disabled={savingWishlist}
          onClick={() => onSaveToWishlist(item, category)}
        >
          {savingWishlist ? "Saving…" : "♡ Save to Wishlist"}
        </button>
        <button
          className="explore-card__book"
          type="button"
          disabled={creatingBooking}
          onClick={() => onBookNow(item, category)}
        >
          {creatingBooking ? "Booking…" : "Book Now"}
        </button>
      </div>
    </article>
  );
}

function ExploreSkeleton() {
  return (
    <div className="explore-grid" aria-label="Loading travel options" aria-busy="true">
      {Array.from({ length: 6 }, (_, index) => (
        <div className="explore-skeleton" key={index}>
          <div className="explore-skeleton__image" />
          <div className="explore-skeleton__line explore-skeleton__line--short" />
          <div className="explore-skeleton__line explore-skeleton__line--title" />
          <div className="explore-skeleton__line" />
          <div className="explore-skeleton__line explore-skeleton__line--actions" />
        </div>
      ))}
    </div>
  );
}

export default function ExploreView({
  savingWishlist,
  creatingBooking,
  onSaveToWishlist,
  onBookNow,
}) {
  const [activeCategory, setActiveCategory] = useState("destinations");
  const [search, setSearch] = useState("");
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);
  const category = CATEGORIES.find((item) => item.value === activeCategory);

  useEffect(() => {
    let cancelled = false;
    setLoading(true);
    setError("");

    apiRequest(category.endpoint)
      .then((response) => {
        const records = getRecords(activeCategory, response);
        if (!cancelled) {
          setItems(activeCategory === "destinations"
            ? records
            : records.filter((record) => record.isActive !== false));
        }
      })
      .catch((requestError) => {
        if (!cancelled) {
          setItems([]);
          setError(requestError.message || `Could not load ${category.label.toLowerCase()}.`);
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });

    return () => {
      cancelled = true;
    };
  }, [activeCategory, category.endpoint, category.label, retryCount]);

  const filteredItems = useMemo(() => {
    const query = search.trim().toLocaleLowerCase();
    if (!query) return items;

    return items.filter((item) => {
      const searchableText = [
        getTitle(item, activeCategory),
        getLocation(item, activeCategory),
      ].filter(Boolean).join(" ").toLocaleLowerCase();
      return searchableText.includes(query);
    });
  }, [activeCategory, items, search]);

  return (
    <section className="explore-view" aria-labelledby="explore-title">
      <header className="explore-heading">
        <span className="eyebrow">GO SOMEWHERE WONDERFUL</span>
        <h1 id="explore-title">Explore</h1>
        <p>Find a destination, a memorable tour, or a place to stay.</p>
      </header>

      <div className="explore-toolbar">
        <div className="explore-tabs" role="tablist" aria-label="Explore categories">
          {CATEGORIES.map((item) => (
            <button
              key={item.value}
              className={`explore-tab${activeCategory === item.value ? " is-active" : ""}`}
              id={`explore-tab-${item.value}`}
              type="button"
              role="tab"
              aria-selected={activeCategory === item.value}
              aria-controls="explore-results"
              onClick={() => setActiveCategory(item.value)}
            >
              {item.label}
            </button>
          ))}
        </div>

        <label className="explore-search">
          <span className="explore-search__icon" aria-hidden="true">⌕</span>
          <input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search name, city, or country"
            aria-label="Search by name, city, or country"
          />
        </label>
      </div>

      <div id="explore-results" role="tabpanel" aria-labelledby={`explore-tab-${activeCategory}`}>
        {loading && <ExploreSkeleton />}

        {!loading && error && (
          <div className="explore-feedback explore-feedback--error" role="alert">
            <p>{error}</p>
            <button type="button" onClick={() => setRetryCount((count) => count + 1)}>Try again</button>
          </div>
        )}

        {!loading && !error && items.length === 0 && (
          <div className="explore-feedback">
            <h2>No {category.label.toLowerCase()} to show yet</h2>
            <p>Travel options will appear here as soon as they are added.</p>
          </div>
        )}

        {!loading && !error && items.length > 0 && filteredItems.length === 0 && (
          <div className="explore-feedback">
            <h2>No matching {category.label.toLowerCase()}</h2>
            <p>Try a different name, city, or country.</p>
          </div>
        )}

        {!loading && !error && filteredItems.length > 0 && (
          <div className="explore-grid">
            {filteredItems.map((item, index) => (
              <ExploreCard
                key={item._id ?? `${activeCategory}-${index}`}
                item={item}
                category={activeCategory}
                savingWishlist={savingWishlist}
                creatingBooking={creatingBooking}
                onSaveToWishlist={onSaveToWishlist}
                onBookNow={onBookNow}
              />
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
