# EU Salaries

[Compare take-home pay across Europe](https://pocroianu.net/eu-salaries-gross-to-net/)

Choose a monthly gross salary from EUR 2,000 to 5,000. Explore the map, filter and sort the rankings, or compare two countries. The 2025 dataset covers 28 countries. Ireland and Finland are shown without estimates. The EU average weights each of the 25 EU countries with data equally.

The figures describe a single 30-year-old with no children living in the capital. The app preserves observed net salaries at EUR 2,000, 3,500 and 5,000 and interpolates between adjacent observations. Each breakdown links to its source. Interpolation may miss tax thresholds. Some exchange rates date from January 2024.

## Architecture

- Blood computes the interpolation numerator in integer cents. The browser divides by the interval and converts to euros, preserving fractional cents until display.
- Native HTML and JavaScript handle events and update the DOM. [Pocroianu UI](https://github.com/pocroianu/ui) supplies the styles and the framework-free tab, theme, segment, tooltip, breakdown and meter behavior. Blood UI supplies input snapping, the EU filter switch and proportional bar scaling.
- D3 and TopoJSON project the country outlines once. Changing salary updates labels and colors in place.
- Vite bundles static assets. The committed blood/core.js runs under the site's script policy without WebAssembly compilation in the browser.

## Development

Use Node 22.12 or newer and run `npm ci`, then `npm run dev`. Run `npm test` to check the original observations and all 84,028 observations and interpolations at whole-euro steps. Run `npm run build` followed by `npm run test:ui` with Chrome installed to exercise the production output.

After editing [main.blood](blood/main.blood), use Blood 0.0.26 and uvx on PATH or set BLOOD to the compiler executable. Run `npm run build:blood` to run Blood tests, extract the pure function from LLVM IR, and rebuild core.wasm and core.js with Zig and Binaryen. Commit both generated files. Normal builds use the committed outputs.

## Performance checks

Run `npm run benchmark` after building, or `npm run benchmark -- path/to/previous/dist dist` for a comparison. Use production builds on the same machine. The script runs Chrome with local file responses and blocks external requests, including fonts. It reports separately gzipped first-party assets. The map timing starts at navigation and ends after the outlines and 30 markers are present and layout has been requested. Each slider sample averages 60 synthetic inputs with a microtask checkpoint and forced layout after 10 warmups. The script alternates builds and reports medians over 11 measured rounds after one warm-up round. Times exclude paint and do not represent network performance.

## License

MIT
