'use strict';

const crypto = require('crypto');

// No I, O, 0 or 1 to keep codes easy to read and dictate.
const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

function generateRegistrationCode() {
  let code = 'HDR-';
  for (let i = 0; i < 6; i += 1) {
    code += ALPHABET[crypto.randomInt(ALPHABET.length)];
  }
  return code;
}

module.exports = { generateRegistrationCode };
