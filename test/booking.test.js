import { test } from "node:test";
import assert from "node:assert/strict";
import {
  createStore, createEvent, addTier, seatsLeft,
  bookTickets, findBookingByReference, cancelBooking,
} from "../src/domain/inventory.js";

function setup(capacity = 5) {
  const store = createStore();
  const event = createEvent(store, {
    title: "Lagos Tech Meetup", city: "Lagos", venue: "Yaba Hub", date: "2027-06-01",
  });
  const tier = addTier(store, event.id, { name: "General", priceCents: 500000, capacity });
  return { store, event, tier };
}

const book = (s, extra = {}) =>
  bookTickets(s.store, {
    eventId: s.event.id, tierId: s.tier.id, quantity: 2, attendeeName: "Ada", ...extra,
  });

test("S06: a new booking is PENDING, with a reference and the right total", () => {
  const s = setup();
  const b = book(s);
  assert.equal(b.status, "PENDING");
  assert.equal(b.totalCents, 1000000);
  assert.ok(b.reference);
});

test("S06: a pending booking holds its seats", () => {
  const s = setup(5);
  book(s, { quantity: 2 });
  assert.equal(seatsLeft(s.store, s.event.id, s.tier.id), 3);
});

test("S03: asking for more seats than are left is rejected and nothing changes", () => {
  const s = setup(3);
  assert.throws(() => book(s, { quantity: 4 }), { code: "SOLD_OUT" });
  assert.equal(seatsLeft(s.store, s.event.id, s.tier.id), 3);
});

test("S03: booking exactly the seats left is allowed", () => {
  const s = setup(3);
  book(s, { quantity: 3 });
  assert.equal(seatsLeft(s.store, s.event.id, s.tier.id), 0);
});

test("S03: a missing name or a bad quantity is rejected with VALIDATION", () => {
  const s = setup();
  assert.throws(() => book(s, { attendeeName: "" }), { code: "VALIDATION" });
  assert.throws(() => book(s, { quantity: 0 }), { code: "VALIDATION" });
  assert.throws(() => book(s, { quantity: 1.5 }), { code: "VALIDATION" });
  assert.equal(seatsLeft(s.store, s.event.id, s.tier.id), 5);
});

test("S06: a booking can be found by reference, in any letter case", () => {
  const s = setup();
  const b = book(s);
  assert.equal(findBookingByReference(s.store, b.reference.toLowerCase()).id, b.id);
});

test("S06: an unknown reference is rejected with NOT_FOUND", () => {
  const s = setup();
  assert.throws(() => findBookingByReference(s.store, "NOPE"), { code: "NOT_FOUND" });
});

test("S06: cancelling releases the seats exactly once", () => {
  const s = setup(5);
  const b = book(s, { quantity: 2 });
  cancelBooking(s.store, b.reference);
  assert.equal(b.status, "CANCELLED");
  assert.equal(seatsLeft(s.store, s.event.id, s.tier.id), 5);
  assert.throws(() => cancelBooking(s.store, b.reference), { code: "ALREADY_CANCELLED" });
  assert.equal(seatsLeft(s.store, s.event.id, s.tier.id), 5);
});