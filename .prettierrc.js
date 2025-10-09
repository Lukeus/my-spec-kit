module.exports = {
  // Print width - try to keep lines under 100 characters
  printWidth: 100,
  
  // Tab width - use 2 spaces for indentation
  tabWidth: 2,
  
  // Use spaces instead of tabs
  useTabs: false,
  
  // Add semicolons at the end of statements
  semi: true,
  
  // Use single quotes instead of double quotes
  singleQuote: true,
  
  // Quote properties in objects only when needed
  quoteProps: 'as-needed',
  
  // Use single quotes in JSX
  jsxSingleQuote: true,
  
  // Print trailing commas where valid in ES5 (objects, arrays, etc.)
  trailingComma: 'es5',
  
  // Print spaces between brackets in object literals
  bracketSpacing: true,
  
  // Put the > of a multi-line HTML (or JSX) element at the end of the last line
  bracketSameLine: false,
  
  // Include parentheses around a sole arrow function parameter
  arrowParens: 'always',
  
  // Format only a segment of a file
  rangeStart: 0,
  rangeEnd: Infinity,
  
  // Specify the file name to use to infer which parser to use
  filepath: undefined,
  
  // Require a pragma to format markdown files
  requirePragma: false,
  
  // Insert a pragma at the top of formatted files
  insertPragma: false,
  
  // Prose wrap
  proseWrap: 'preserve',
  
  // HTML whitespace sensitivity
  htmlWhitespaceSensitivity: 'css',
  
  // Line ending style
  endOfLine: 'lf',
  
  // Embedded language formatting
  embeddedLanguageFormatting: 'auto',
  
  // Single attribute per line in HTML, Vue and JSX
  singleAttributePerLine: false,
};