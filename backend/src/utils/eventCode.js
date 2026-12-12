const crypto = require('crypto');

/**
 * Generates an uppercase unique event code prefixed by category,
 * e.g. "EVT-CON-9F4A2B".
 */
function generateEventCode(category = 'EVT') {
  const prefix =
    String(category || 'EVT')
      .replace(/[^a-zA-Z0-9]/g, '')
      .slice(0, 3)
      .toUpperCase() || 'EVT';
  const suffix = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `EVT-${prefix}-${suffix}`;
}

module.exports = { generateEventCode };
