export function filterEvents(events, criteria = {}) {
  const { q, city } = criteria;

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

    return true;
  });
}