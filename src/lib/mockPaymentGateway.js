export class MockPaymentGateway {
  async charge({ amountCents, paymentToken }) {
    if (!Number.isSafeInteger(amountCents) || amountCents <= 0) {
      throw Object.assign(new Error('Invalid payment amount'), {
        code: 'VALIDATION_ERROR'
      });
    }

    if (paymentToken === 'tok_declined') {
      return {
        successful: false,
        reason: 'Payment declined'
      };
    }

    if (typeof paymentToken !== 'string' || !paymentToken.trim()) {
      throw Object.assign(new Error('Payment token is required'), {
        code: 'VALIDATION_ERROR'
      });
    }

    return {
      successful: true,
      transactionId: `mock_${crypto.randomUUID()}`,
      amountCents,
      paidAt: new Date().toISOString()
    };
  }
}
