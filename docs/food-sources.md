# Food sources and lookup

## Local catalog

IronCalc ships 12,827 records derived from the US Department of Agriculture’s [FoodData Central downloads](https://fdc.nal.usda.gov/download-datasets/). The source data are public domain under [CC0](https://fdc.nal.usda.gov/faq/). IronCalc credits the USDA and retains the FDC number on each food for comparison with its source.

- [Survey foods, October 2024](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_survey_food_csv_2024-10-31.zip) use energy, protein, carbohydrate and total fat identifiers 208, 203, 205 and 204.
- [SR Legacy, April 2018](https://fdc.nal.usda.gov/fdc-datasets/FoodData_Central_sr_legacy_food_csv_2018-04.zip) uses identifiers 1008, 1003, 1005 and 1004.

The catalog joins descriptions, nutrient amounts and household portions by FDC ID. Each row of `src/data/foods.json` holds the ID, name, four values per 100 g in kcal and grams, and up to five named measures in grams. The conversion uses the reported weight for one unit or divides a reported portion weight by its quantity. The subset retains foods with all four values and omits selected infant and young-child items. The app adds common search names such as phulka, chana and dahi and prioritizes a selection of Indian and international foods. Matches can be US preparations. Check the description, cooking state, added fat and serving size. Use the recipe builder for a particular home preparation.

## Optional lookup service

Local search works without the service. **Search online** submits only a name or barcode to the same origin. Scanning an unfamiliar barcode also requests a lookup. Camera frames stay on the device. Online requests can expose a query and ordinary connection metadata to the host and provider. The service keeps no diary or query database. A hosting provider or proxy may still log URLs. Disable query logging when operating a service.

- Name search uses the [USDA FoodData Central API](https://fdc.nal.usda.gov/api-guide/). Set `FDC_API_KEY` in the server environment for normal use. The fallback demonstration key has a shared, limited quota.
- Barcode results are credited to [Open Food Facts contributors](https://world.openfoodfacts.org/) under the [Open Database License](https://world.openfoodfacts.org/data). These results are looked up separately from the bundled USDA catalog. Check the [API documentation](https://openfoodfacts.github.io/documentation/docs/Product-Opener/api/) and applicable attribution and sharing terms before redistributing provider data. Set `IRONCALC_CONTACT` to an operator contact for the request user agent. Confirm the label, quantity and g or ml basis. The product data can be incomplete or erroneous.
- The server accepts GET requests with one `q` or `code` parameter. It uses a 6.5 second upstream timeout, allows 30 requests per minute across the local process and marks responses private and non-cacheable. Upstream limits also apply. Unavailable or unusable results can be entered manually. Saving a portion from an online result stores a local copy.

The development and production preview commands already serve the endpoint. For an independent static host, run `npm run foods` from the project on a Node 24 server. Reverse proxy the app’s `/api/foods` path to `http://127.0.0.1:4174/api/foods` on that machine. The service binds to loopback and accepts a `PORT` override. Set provider credentials in the server process only. Never put a real key into a client variable, URL in documentation or static build. Configure TLS, rate limits and access controls for the intended audience before exposing the service. A static-only installation still supports the diary, local search, recipes, plans, cached products and reviews.

## Calculation notes

Guided mode starts with a [Mifflin–St Jeor resting estimate](https://pubmed.ncbi.nlm.nih.gov/2305711/) and the selected activity multiplier, which includes training. The goal offsets, macro defaults, four-week coverage rule, variability checks and 100 kcal proposal limit are editable assumptions or product rules. They do not establish individual energy needs. See the [review and file formats](nutrition-exchange.md), [NIDDK planner](https://www.niddk.nih.gov/bwp), [ISSN protein position stand](https://doi.org/10.1186/s12970-017-0177-8) and [NIH exercise supplement guidance](https://ods.od.nih.gov/factsheets/ExerciseAndAthleticPerformance-HealthProfessional/).
