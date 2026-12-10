import React, { useState } from "react";
import { apiRequest } from "../services/api.js";

const CABIN_CLASSES = [
  { value: "economy", label: "Economy" },
  { value: "premium_economy", label: "Premium economy" },
  { value: "business", label: "Business" },
  { value: "first", label: "First class" },
];

function isValidCalendarDate(value) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const date = new Date(`${value}T00:00:00.000Z`);
  return !Number.isNaN(date.getTime()) && date.toISOString().slice(0, 10) === value;
}

function getFlightOffers(response) {
  const flights = response?.flights;
  const candidates = [
    flights,
    flights?.data,
    flights?.results,
    flights?.offers,
    flights?.flights,
    flights?.data?.flights,
    response?.data,
    response?.results,
    response?.offers,
  ];
  return candidates.find(Array.isArray) ?? [];
}

function getSegments(offer) {
  const itinerary = offer?.itineraries?.[0] ?? offer?.itinerary ?? offer;
  if (Array.isArray(itinerary?.segments)) return itinerary.segments;
  if (Array.isArray(offer?.segments)) return offer.segments;
  return [];
}

function airportCode(point) {
  return point?.iataCode ?? point?.airportCode ?? point?.code ?? "Airport unavailable";
}

function formatFlightTime(value) {
  if (typeof value !== "string") return "Time unavailable";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return value;
  return new Intl.DateTimeFormat(undefined, {
    hour: "numeric",
    minute: "2-digit",
  }).format(date);
}

function formatFlightDate(value) {
  if (typeof value !== "string") return "";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "";
  return new Intl.DateTimeFormat(undefined, {
    month: "short",
    day: "numeric",
    year: "numeric",
  }).format(date);
}

function formatDuration(value) {
  if (typeof value !== "string") return "Duration unavailable";
  const match = value.match(/^P(?:(\d+)D)?(?:T(?:(\d+)H)?(?:(\d+)M)?)?$/);
  if (!match) return value;

  const hours = Number(match[1] || 0) * 24 + Number(match[2] || 0);
  const minutes = Number(match[3] || 0);
  return [hours ? `${hours}h` : "", minutes ? `${minutes}m` : ""]
    .filter(Boolean)
    .join(" ") || "Less than a minute";
}

function getCabinClass(offer, segments) {
  const cabin =
    offer?.travelerPricings?.[0]?.fareDetailsBySegment?.[0]?.cabin ??
    segments[0]?.cabinClass ??
    offer?.cabin_class ??
    offer?.cabinClass;
  return typeof cabin === "string"
    ? cabin.replaceAll("_", " ").toLowerCase().replace(/\b\w/g, (letter) => letter.toUpperCase())
    : "Cabin unavailable";
}

function getCarrier(offer, segments) {
  return (
    offer?.airline?.name ??
    offer?.carrier?.name ??
    segments[0]?.carrierName ??
    offer?.validatingAirlineCodes?.[0] ??
    segments[0]?.carrierCode ??
    "Carrier unavailable"
  );
}

function formatPrice(offer) {
  const price = offer?.price;
  const amountValue =
    price?.grandTotal ??
    price?.total ??
    price?.amount ??
    offer?.total_price ??
    (typeof price === "number" || typeof price === "string" ? price : undefined);
  const currency = price?.currency ?? offer?.currency ?? offer?.currency_code;
  const amount = Number(amountValue);

  if (amountValue === undefined || !Number.isFinite(amount)) return "Price unavailable";
  if (!currency) return amount.toFixed(2);

  try {
    return new Intl.NumberFormat(undefined, {
      style: "currency",
      currency,
    }).format(amount);
  } catch {
    return `${currency} ${amount.toFixed(2)}`;
  }
}

function getBookingAmount(offer) {
  const price = offer?.price;
  const value =
    price?.grandTotal ??
    price?.total ??
    price?.amount ??
    offer?.total_price ??
    (typeof price === "number" || typeof price === "string" ? price : undefined);
  const amount = Number(value);
  if (value === undefined || !Number.isFinite(amount) || amount < 0) return null;

  return {
    amount,
    currency: price?.currency ?? offer?.currency ?? offer?.currency_code ?? "USD",
  };
}

function FlightCard({ offer, index, creatingBooking, onBookNow }) {
  const segments = getSegments(offer);
  const firstSegment = segments[0];
  const lastSegment = segments[segments.length - 1];
  const itinerary = offer?.itineraries?.[0] ?? offer?.itinerary ?? offer;
  const duration = itinerary?.duration ?? offer?.duration;
  const carrier = getCarrier(offer, segments);
  const cabinClass = getCabinClass(offer, segments);
  const stops = Math.max(segments.length - 1, 0);
  const fare = getBookingAmount(offer);
  const bookingTitle = `${carrier}: ${airportCode(firstSegment?.departure)} to ${airportCode(lastSegment?.arrival)}`;

  return (
    <article className="flight-result-card">
      <header className="flight-result-card__header">
        <div>
          <span className="flight-result-card__eyebrow">FLIGHT OPTION {index + 1}</span>
          <h3>{carrier}</h3>
        </div>
        <span className="flight-cabin-badge">{cabinClass}</span>
      </header>

      <div className="flight-route-summary">
        <div className="flight-endpoint">
          <span className="flight-endpoint__label">DEPARTURE</span>
          <strong>{firstSegment ? airportCode(firstSegment.departure) : "Route unavailable"}</strong>
          <span>{formatFlightTime(firstSegment?.departure?.at ?? firstSegment?.departureTime)}</span>
          <small>{formatFlightDate(firstSegment?.departure?.at ?? firstSegment?.departureTime)}</small>
        </div>
        <div className="flight-duration">
          <span>{formatDuration(duration)}</span>
          <span>{stops === 0 ? "Nonstop" : `${stops} stop${stops === 1 ? "" : "s"}`}</span>
          <span className="flight-duration__line" aria-hidden="true" />
        </div>
        <div className="flight-endpoint flight-endpoint--arrival">
          <span className="flight-endpoint__label">ARRIVAL</span>
          <strong>{lastSegment ? airportCode(lastSegment.arrival) : "Route unavailable"}</strong>
          <span>{formatFlightTime(lastSegment?.arrival?.at ?? lastSegment?.arrivalTime)}</span>
          <small>{formatFlightDate(lastSegment?.arrival?.at ?? lastSegment?.arrivalTime)}</small>
        </div>
      </div>

      {segments.length > 0 && (
        <ol className="flight-segments" aria-label="Flight segments">
          {segments.map((segment, segmentIndex) => (
            <li className="flight-segment" key={`${segment?.id ?? segmentIndex}`}>
              <span>
                {airportCode(segment?.departure)} <span aria-hidden="true">→</span> {airportCode(segment?.arrival)}
              </span>
              <span>
                {segment?.carrierCode ?? segment?.carrierName ?? carrier}
                {segment?.number ? ` ${segment.number}` : ""}
              </span>
            </li>
          ))}
        </ol>
      )}

      <footer className="flight-result-card__footer">
        <span>Price per traveler</span>
        <strong>{formatPrice(offer)}</strong>
        <button
          className="flight-book-button"
          type="button"
          disabled={creatingBooking || !fare}
          onClick={() => onBookNow({
            bookingType: "flight",
            title: bookingTitle,
            totalAmount: fare.amount,
            currency: fare.currency,
          })}
        >
          {!fare ? "Price unavailable" : creatingBooking ? "Booking…" : "Book Now"}
        </button>
      </footer>
    </article>
  );
}

export default function FlightSearch({ creatingBooking, onBookNow }) {
  const [origin, setOrigin] = useState("");
  const [destination, setDestination] = useState("");
  const [departureDate, setDepartureDate] = useState("");
  const [adults, setAdults] = useState("1");
  const [cabinClass, setCabinClass] = useState("economy");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [hasSearched, setHasSearched] = useState(false);
  const [results, setResults] = useState(null);

  async function handleSearch(event) {
    event.preventDefault();
    setError("");

    if (!/^[A-Z]{3}$/.test(origin)) {
      setError("Enter a valid three-letter origin airport code.");
      return;
    }

    if (!/^[A-Z]{3}$/.test(destination)) {
      setError("Enter a valid three-letter destination airport code.");
      return;
    }

    if (origin === destination) {
      setError("Origin and destination must be different airports.");
      return;
    }

    if (!isValidCalendarDate(departureDate)) {
      setError("Enter a valid departure date in YYYY-MM-DD format.");
      return;
    }

    const adultCount = Number(adults);
    if (!Number.isInteger(adultCount) || adultCount < 1) {
      setError("Adults must be a whole number greater than or equal to 1.");
      return;
    }

    setLoading(true);
    setHasSearched(true);
    setResults(null);

    try {
      const response = await apiRequest("/api/flights/search", {
        method: "POST",
        body: {
          origin,
          destination,
          departure_date: departureDate,
          adults: adultCount,
          cabin_class: cabinClass,
        },
      });
      setResults(getFlightOffers(response));
    } catch (requestError) {
      setError(requestError.message || "Flight search failed. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <section className="flight-search-page" aria-labelledby="flight-search-title">
      <header className="flight-search-heading">
        <span className="eyebrow">FIND YOUR NEXT JOURNEY</span>
        <h1 id="flight-search-title">Search flights</h1>
        <p>Compare available flight options for your next trip.</p>
      </header>

      <form className="flight-search-form" onSubmit={handleSearch} aria-busy={loading}>
        <label className="flight-form-field">
          <span>Origin</span>
          <input
            type="text"
            name="origin"
            value={origin}
            onChange={(event) => setOrigin(event.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3))}
            placeholder="LOS"
            maxLength={3}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck="false"
            aria-label="Origin airport IATA code"
          />
          <small>3-letter airport code</small>
        </label>

        <label className="flight-form-field">
          <span>Destination</span>
          <input
            type="text"
            name="destination"
            value={destination}
            onChange={(event) => setDestination(event.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 3))}
            placeholder="LHR"
            maxLength={3}
            autoCapitalize="characters"
            autoComplete="off"
            spellCheck="false"
            aria-label="Destination airport IATA code"
          />
          <small>3-letter airport code</small>
        </label>

        <label className="flight-form-field">
          <span>Departure date</span>
          <input
            type="date"
            name="departure_date"
            value={departureDate}
            onChange={(event) => setDepartureDate(event.target.value)}
          />
          <small>Format: YYYY-MM-DD</small>
        </label>

        <label className="flight-form-field">
          <span>Adults</span>
          <input
            type="number"
            name="adults"
            min="1"
            step="1"
            value={adults}
            onChange={(event) => setAdults(event.target.value)}
          />
          <small>At least 1 traveler</small>
        </label>

        <label className="flight-form-field">
          <span>Cabin class</span>
          <select name="cabin_class" value={cabinClass} onChange={(event) => setCabinClass(event.target.value)}>
            {CABIN_CLASSES.map((cabin) => (
              <option key={cabin.value} value={cabin.value}>{cabin.label}</option>
            ))}
          </select>
        </label>

        <button className="flight-search-submit" type="submit" disabled={loading}>
          {loading && <span className="flight-spinner" aria-hidden="true" />}
          {loading ? "Searching flights…" : "Search flights"}
        </button>
      </form>

      {error && <p className="flight-search-error" role="alert">{error}</p>}

      <div className="flight-results" aria-live="polite">
        {loading && (
          <div className="flight-loading-state">
            <span className="flight-spinner flight-spinner--large" aria-hidden="true" />
            <p>Searching available flights…</p>
          </div>
        )}

        {!hasSearched && !loading && (
          <div className="flight-empty-state">
            <span className="flight-empty-state__mark" aria-hidden="true">✈</span>
            <h2>Start with your route</h2>
            <p>Enter your origin, destination, travel date, and passenger details to see available flights.</p>
          </div>
        )}

        {!loading && results?.length === 0 && (
          <div className="flight-empty-state">
            <h2>No flights found</h2>
            <p>Try different airports or another departure date.</p>
          </div>
        )}

        {!loading && results?.length > 0 && (
          <>
            <div className="flight-results__heading">
              <h2>Available flights</h2>
              <span>{results.length} option{results.length === 1 ? "" : "s"}</span>
            </div>
            <div className="flight-results__list">
              {results.map((offer, index) => (
                <FlightCard
                  key={offer?.id ?? `${offer?.price?.total ?? "flight"}-${index}`}
                  offer={offer}
                  index={index}
                  creatingBooking={creatingBooking}
                  onBookNow={onBookNow}
                />
              ))}
            </div>
          </>
        )}
      </div>
    </section>
  );
}
