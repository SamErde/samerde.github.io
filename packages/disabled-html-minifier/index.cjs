// Docusaurus uses SWC for production HTML and skips minification in development.
// Reject any future use of the legacy minifier rather than processing HTML here.
exports.minify = function minify() {
  throw new Error('The legacy HTML minifier is disabled. Use the Docusaurus SWC HTML minimizer.');
};
