import { DomainError, ErrorCodes } from "./errors.js";
import { mergeSort } from "./sorting.js";

const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function startOf(value) {
  return new Date(DATE_ONLY.test(value) ? `${value}T00:00:00` : value);
}

function endOf(value) {
  return new Date(DATE_ONLY.test(value) ? `${value}T23:59:59.999` : value);
}

function validateCriteria({ from, to, maxPriceCents }) {
  for (const [field, value] of [["from", from], ["to", to]]) {
    if (value !== undefined && (typeof value !== "string" || Number.isNaN(startOf(value).getTime()))) {
      throw new DomainError(ErrorCodes.VALIDATION, `${field} must be a valid date`);
    }
  }
  if (maxPriceCents !== undefined && !(Number.isInteger(maxPriceCents) && maxPriceCents >= 0)) {
    throw new DomainError(ErrorCodes.VALIDATION, "maxPriceCents must be a whole number of 0 or more");
  }
}

export function filterEvents(events, criteria = {}) {
const { q, city, maxPriceCents, from, to, onlyAvailable } = criteria;
  validateCriteria(criteria);


  return events.filter((event) => {
    if (city !== undefined && event.city.toLowerCase() !== city.toLowerCase()) {
      return false;
    }

    if (q !== undefined) {
      const needle = q.toLowerCase();
      const inTitle = event.title.toLowerCase().includes(needle);
      const inVenue = event.venue.toLowerCase().includes(needle);
      if (!inTitle && !inVenue) return false;
    }

        if (maxPriceCents !== undefined) {
      if (event.cheapestPriceCents === null) return false;
      if (event.cheapestPriceCents > maxPriceCents) return false;
    }
        const when = new Date(event.date);
    if (from !== undefined && when < startOf(from)) return false;
    if (to !== undefined && when > endOf(to)) return false;
    
        if (onlyAvailable && event.seatsLeft <= 0) return false;

    return true;
  });
}
const SORT_OPTIONS = ["date", "price", "availability"];

function compareText(a, b) {
  return a < b ? -1 : a > b ? 1 : 0;
}

function tieBreak(a, b) {
  return compareText(a.title.toLowerCase(), b.title.toLowerCase()) || compareText(a.id, b.id);
}

const comparators = {
  date: (a, b) => new Date(a.date) - new Date(b.date) || tieBreak(a, b),
  price: (a, b) => {
    const pa = a.cheapestPriceCents;
    const pb = b.cheapestPriceCents;
    if (pa === null && pb === null) return tieBreak(a, b);
    if (pa === null) return 1;
    if (pb === null) return -1;
    return pa - pb || tieBreak(a, b);
  },
  availability: (a, b) => b.seatsLeft - a.seatsLeft || tieBreak(a, b),
};

export function sortEvents(events, sortBy) {
  if (!SORT_OPTIONS.includes(sortBy)) {
    throw new DomainError(ErrorCodes.VALIDATION, `sortBy must be one of: ${SORT_OPTIONS.join(", ")}`);
  }
  return mergeSort(events, comparators[sortBy]);
}

export function searchEvents(events, criteria = {}, sortBy = "date") {
  return sortEvents(filterEvents(events, criteria), sortBy);
}