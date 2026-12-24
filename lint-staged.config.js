export default {
  '*.{ts,tsx,js}': ['prettier --write', 'eslint --fix'],
  '*.{json,css,md,yml,html}': ['prettier --write'],
};
