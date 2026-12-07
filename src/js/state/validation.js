/**
 * Validate standard email syntax.
 * @param {string} email
 * @returns {boolean}
 */
export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

/**
 * Validate a phone number containing 10 to 15 digits.
 * @param {string} phone
 * @returns {boolean}
 */
export function isValidPhone(phone) {
  const digits = String(phone || '').replace(/\D/g, '');
  return digits.length >= 10 && digits.length <= 15;
}

/**
 * Perform Luhn checksum validation on a card number string.
 * @param {string} rawCardNumber
 * @returns {boolean}
 */
export function isValidCardNumber(rawCardNumber) {
  const digits = String(rawCardNumber || '').replace(/\D/g, '');
  if (digits.length < 13 || digits.length > 19) return false;

  let sum = 0;
  let shouldDouble = false;
  for (let i = digits.length - 1; i >= 0; i -= 1) {
    let digit = Number.parseInt(digits[i], 10);
    if (shouldDouble) {
      digit *= 2;
      if (digit > 9) digit -= 9;
    }
    sum += digit;
    shouldDouble = !shouldDouble;
  }

  return sum % 10 === 0;
}

/**
 * Validate MM/YY expiration date against the current month and year.
 * @param {string} expiry
 * @param {Date} [referenceDate=new Date()]
 * @returns {boolean}
 */
export function isValidExpiry(expiry, referenceDate = new Date()) {
  const match = /^(\d{2})\/(\d{2})$/.exec(String(expiry || '').trim());
  if (!match) return false;

  const month = Number.parseInt(match[1], 10);
  const yearTwoDigits = Number.parseInt(match[2], 10);
  if (month < 1 || month > 12) return false;

  const fullYear = 2000 + yearTwoDigits;
  const currentYear = referenceDate.getFullYear();
  const currentMonth = referenceDate.getMonth() + 1;

  if (fullYear < currentYear) return false;
  if (fullYear === currentYear && month < currentMonth) return false;
  return true;
}

/**
 * Validate all checkout form fields and return field-level error messages.
 * @param {Record<string, string>} data
 * @param {Date} [referenceDate=new Date()]
 * @returns {{ valid: boolean, errors: Record<string, string> }}
 */
export function validateCheckoutData(data, referenceDate = new Date()) {
  const errors = {};
  const trim = (key) => String(data[key] || '').trim();

  if (trim('fullName').length < 2) {
    errors.fullName = 'Please enter your full name (at least 2 characters).';
  }
  if (!isValidEmail(trim('email'))) {
    errors.email = 'Please enter a valid email address.';
  }
  if (!isValidPhone(trim('phone'))) {
    errors.phone = 'Please enter a valid phone number (10-15 digits).';
  }
  if (trim('address').length < 5) {
    errors.address = 'Please enter a complete street address.';
  }
  if (trim('city').length < 2) {
    errors.city = 'Please enter your city.';
  }
  if (trim('state').length < 2) {
    errors.state = 'Please enter your state or province.';
  }
  if (!/^[A-Za-z0-9\s-]{4,10}$/.test(trim('postalCode'))) {
    errors.postalCode = 'Please enter a valid postal or ZIP code (4-10 characters).';
  }
  if (trim('country').length < 2) {
    errors.country = 'Please select a country.';
  }

  const paymentMethod = trim('paymentMethod') || 'card';
  if (paymentMethod === 'card') {
    if (trim('cardName').length < 2) {
      errors.cardName = 'Please enter the name on the card.';
    }
    if (!isValidCardNumber(trim('cardNumber'))) {
      errors.cardNumber = 'Please enter a valid 13-19 digit card number.';
    }
    if (!isValidExpiry(trim('cardExpiry'), referenceDate)) {
      errors.cardExpiry = 'Enter a valid future expiry date in MM/YY format.';
    }
    if (!/^\d{3,4}$/.test(trim('cardCvv'))) {
      errors.cardCvv = 'Enter a valid 3 or 4 digit CVV.';
    }
  } else if (paymentMethod !== 'cod') {
    errors.paymentMethod = 'Please select a valid payment method.';
  }

  return {
    valid: Object.keys(errors).length === 0,
    errors,
  };
}
