export default {
  '*.{ts,tsx,js}': ['prettier --write', 'eslint --fix'],
  '*.{json,css,scss,md,yml,html}': ['prettier --write'],
};
