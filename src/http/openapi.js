export const openApiDocument = {
  openapi: '3.1.0',
  info: {
    title: 'Event Booking System API',
    version: '1.0.0',
    description: 'In-memory event ticketing and booking API'
  },
  servers: [{ url: 'http://localhost:3000' }],
  paths: {
    '/health': {
      get: { summary: 'Health check', responses: { '200': { description: 'Server healthy' } } }
    },
    '/api/events': {
      post: {
        summary: 'Create an event',
        responses: { '201': { description: 'Event created' }, '400': { description: 'Invalid input' } }
      },
      get: {
        summary: 'Search, filter and sort published events',
        parameters: [
          { name: 'q', in: 'query', schema: { type: 'string' } },
          { name: 'city', in: 'query', schema: { type: 'string' } },
          { name: 'sortBy', in: 'query', schema: { type: 'string', enum: ['date', 'price', 'availability'] } }
        ],
        responses: { '200': { description: 'Events returned' } }
      }
    },
    '/api/events/{id}/tiers': {
      post: {
        summary: 'Add a ticket tier',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '201': { description: 'Tier created' } }
      }
    },
    '/api/events/{id}/publish': {
      post: {
        summary: 'Publish an event',
        parameters: [{ name: 'id', in: 'path', required: true, schema: { type: 'string' } }],
        responses: { '200': { description: 'Event published' } }
      }
    },
    '/api/bookings': {
      post: {
        summary: 'Create a booking',
        parameters: [{ name: 'x-user-id', in: 'header', required: true, schema: { type: 'string' } }],
        responses: { '201': { description: 'Booking created' } }
      }
    },
    '/api/bookings/{reference}/pay': {
      post: {
        summary: 'Pay for a booking',
        parameters: [
          { name: 'reference', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'x-user-id', in: 'header', required: true, schema: { type: 'string' } }
        ],
        responses: { '200': { description: 'Payment processed' }, '403': { description: 'Not booking owner' } }
      }
    },
    '/api/bookings/{reference}/cancel': {
      post: {
        summary: 'Cancel a booking',
        parameters: [
          { name: 'reference', in: 'path', required: true, schema: { type: 'string' } },
          { name: 'x-user-id', in: 'header', required: true, schema: { type: 'string' } }
        ],
        responses: { '200': { description: 'Booking cancelled' } }
      }
    }
  }
};
