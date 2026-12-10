export function filterEvents(events, criteria = {}) {
  const { city } = criteria;

  return events.filter((event) => {
    if (city !== undefined && event.city.toLowerCase() !== city.toLowerCase()) {
      return false;
    }
    return true;
  });
}
