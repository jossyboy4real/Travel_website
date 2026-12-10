import React, { useEffect, useState } from "react";
import { apiRequest } from "../services/api.js";

const BOOKING_TYPES = {
  flight: "Flight",
  hotel: "Hotel",
  tour: "Tour",
};

const BOOKING_STATUSES = new Set(["pending", "confirmed", "cancelled"]);

function formatBookingTotal(amount, currency) {
  const numericAmount = Number(amount);
  if (!Number.isFinite(numericAmount)) return "Amount unavailable";

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency: currency || "USD",
    }).format(numericAmount);
  } catch {
    return `${currency || "USD"} ${numericAmount.toFixed(2)}`;
  }
}

function formatBookingDate(value) {
  if (typeof value !== "string") return "Date unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Date unavailable";

  return new Intl.DateTimeFormat(undefined, {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function BookingCard({ booking }) {
  const bookingType = BOOKING_TYPES[booking.bookingType] || "Booking";
  const status = BOOKING_STATUSES.has(booking.status) ? booking.status : "pending";

  return (
    <article className="booking-card">
      <div className="booking-card__main">
        <div className="booking-card__badges">
          <span className={`booking-type-badge booking-type-badge--${booking.bookingType}`}>
            {bookingType}
          </span>
          <span className={`booking-status-badge booking-status-badge--${status}`}>
            {status}
          </span>
        </div>
        <h2>{booking.title}</h2>
        <p>Created {formatBookingDate(booking.createdAt)}</p>
      </div>
      <div className="booking-card__total">
        <span>Total</span>
        <strong>{formatBookingTotal(booking.totalAmount, booking.currency)}</strong>
      </div>
    </article>
  );
}

export default function BookingsView({ token, refreshKey, onNavigate }) {
  const [bookings, setBookings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [retryCount, setRetryCount] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");

    apiRequest("/api/bookings/me", { token })
      .then((response) => {
        if (!Array.isArray(response?.bookings)) {
          throw new Error("The bookings response had an unexpected format.");
        }
        if (active) setBookings(response.bookings);
      })
      .catch((requestError) => {
        if (active) {
          setBookings([]);
          setError(requestError.message || "Could not load your bookings.");
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [token, refreshKey, retryCount]);

  return (
    <section className="bookings-view" aria-labelledby="bookings-title">
      <header className="bookings-heading">
        <span className="eyebrow">YOUR TRAVEL PLANS</span>
        <h1 id="bookings-title">Bookings</h1>
        <p>Keep track of your saved travel reservations in one place.</p>
      </header>

      {loading && (
        <div className="bookings-state" aria-live="polite" aria-busy="true">
          <span className="flight-spinner flight-spinner--large" aria-hidden="true" />
          <p>Loading your bookings…</p>
        </div>
      )}

      {!loading && error && (
        <div className="bookings-state bookings-state--error" role="alert">
          <h2>Bookings couldn’t be loaded</h2>
          <p>{error}</p>
          <button type="button" onClick={() => setRetryCount((count) => count + 1)}>
            Try again
          </button>
        </div>
      )}

      {!loading && !error && bookings.length === 0 && (
        <div className="bookings-state">
          <span className="bookings-empty-mark" aria-hidden="true">✈</span>
          <h2>No bookings yet</h2>
          <p>Explore places to stay and tours, or search for a flight to start planning.</p>
          <div className="bookings-empty-actions">
            <button type="button" onClick={() => onNavigate("/explore")}>Explore stays &amp; tours</button>
            <button type="button" onClick={() => onNavigate("/flights")}>Search flights</button>
          </div>
        </div>
      )}

      {!loading && !error && bookings.length > 0 && (
        <div className="bookings-list">
          {bookings.map((booking, index) => (
            <BookingCard key={booking._id ?? `booking-${index}`} booking={booking} />
          ))}
        </div>
      )}
    </section>
  );
}
