const DATE_ONLY = /^\d{4}-\d{2}-\d{2}$/;

function startOf(value) {
  return new Date(DATE_ONLY.test(value) ? `${value}T00:00:00` : value);
}

function endOf(value) {
  return new Date(DATE_ONLY.test(value) ? `${value}T23:59:59.999` : value);
}

export function filterEvents(events, criteria = {}) {
const { q, city, maxPriceCents, from, to } = criteria;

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
    return true;
  });
}