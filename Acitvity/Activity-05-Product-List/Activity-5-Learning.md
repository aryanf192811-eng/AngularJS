# Activity 5 — Learning Guide
## Product List · Filters · currency · uppercase · orderBy · Sortable Columns

---

## 1. Goal

### Problem Being Solved

Data rarely arrives in the format you want to display it. Prices are stored as raw numbers, names as lowercase strings, lists in insertion order. This activity demonstrates how AngularJS's filter system transforms raw data purely for presentation — without ever changing the underlying model.

Additionally, this activity introduces **multi-level data transformation pipelines** (chaining filters) and **dynamic sorting** — features present in every real product catalog, data table, or admin dashboard.

---

## 2. Concepts Learned

### The `currency` Filter

**Definition:** Formats a number as a currency string with symbol, thousands separators, and decimal places.

**Syntax:**
```html
{{ 1500 | currency }}               → $1,500.00  (default locale)
{{ 1500 | currency:'₹ ' }}          → ₹ 1,500.00
{{ 1500 | currency:'₹':0 }}         → ₹ 1,500  (0 decimal places)
{{ 1500 | currency:'€':2 }}         → €1,500.00
```

**Arguments:**
```
currency: symbol : fractionSize
```

**Internal working:**
`currency` uses Angular's `$locale` service to determine default symbol and formatting rules. When you provide a custom symbol, it overrides the locale default. The number is formatted using `$filter('number')` internally.

**Why it exists:**
Presenting raw numbers as currency requires:
- Thousands separator (1000 → 1,000)
- Decimal precision (1500 → 1500.00)
- Currency symbol (₹, $, €)
- Locale-specific formatting (US: 1,500.00 vs. Germany: 1.500,00)

Doing this manually: `'₹ ' + (1500).toLocaleString()` — works but varies across browsers and doesn't integrate with Angular's filter pipeline.

**Common mistakes:**
- Using `currency` on a string: `{{ '1500' | currency }}` — works (Angular coerces) but pass numbers to be explicit
- Forgetting that currency adds trailing `.00` by default — use `:0` for whole numbers in your locale

**Interview explanation:**
> "The `currency` filter is a pure function registered with `$filter`. It takes a number and optional symbol and fractionSize arguments and returns a formatted string. It uses Angular's `$locale` service for number grouping and decimal separator conventions."

---

### The `orderBy` Filter

**Definition:** Sorts an array by a property name (or function) in ascending or descending order.

**Syntax:**
```html
<!-- Sort by property ascending -->
{{ products | orderBy:'name' }}

<!-- Sort by property descending (- prefix) -->
{{ products | orderBy:'-price' }}

<!-- Sort by expression (descending) with explicit flag -->
{{ products | orderBy:'price':true }}

<!-- Multi-level sort -->
{{ products | orderBy:['category', 'name'] }}

<!-- Sort by function -->
{{ products | orderBy:customSortFn }}
```

**Combining with other filters:**
```html
ng-repeat="p in products | filter:search | orderBy:sortField:sortDesc"
```

Filters chain left to right. `filter:search` narrows the array, then `orderBy` sorts the result.

**Internal working:**
`orderBy` creates a new sorted array (does not mutate the original). It uses a stable comparison algorithm — items with equal sort values maintain their original relative order.

**Dynamic sorting (our implementation):**
```javascript
$scope.sortField = 'name';
$scope.sortDesc  = false;

$scope.setSort = function (field) {
  if ($scope.sortField === field) {
    $scope.sortDesc = !$scope.sortDesc;  // toggle direction
    return;
  }
  $scope.sortField = field;
  $scope.sortDesc  = false;             // new field → reset to ascending
};
```

```html
| orderBy:sortField:sortDesc
```

This pattern makes column headers interactive sort controls — clicking the same column toggles asc/desc; clicking a different column sorts ascending.

**Common mistakes:**
- Sorting an array reference directly in the controller with `contacts.sort()` — mutates the original array; Angular detects the change but the sort is not reversible without keeping the original
- Forgetting the second argument is `reverse: boolean` not another property

---

### Chaining Filters

```html
ng-repeat="product in products | filter:search | orderBy:sortField:sortDesc track by $index"
```

**Filter pipeline execution:**
1. `filter:search` → returns subset of matching products
2. `orderBy:sortField:sortDesc` → returns sorted subset
3. `ng-repeat` iterates the final sorted, filtered result

Each filter returns a new array — the original `$scope.products` is never mutated.

**Performance consideration:**
Both `filter` and `orderBy` are O(n) + O(n log n) operations that run on every digest cycle. For 8 products, invisible. For 10,000 products, noticeable lag on every keystroke. Production solutions:
- Server-side filtering and sorting via API
- Debounce search input: `ng-model-options="{ debounce: 300 }"`
- Virtual scrolling libraries (only render visible rows)

---

### Custom Sort with Indicator

**The `sortIndicator` function:**
```javascript
$scope.sortIndicator = function (field) {
  if ($scope.sortField !== field) return '';
  return $scope.sortDesc ? ' ↓' : ' ↑';
};
```

```html
<th ng-click="setSort('name')">Name{{ sortIndicator('name') }}</th>
```

This appends `↑` or `↓` to the column header text when that column is the active sort. Returns empty string for inactive columns.

**Why this instead of ng-show for separate arrows?**

Option A — separate arrow elements:
```html
<th>
  Name
  <span ng-show="sortField === 'name' && !sortDesc">↑</span>
  <span ng-show="sortField === 'name' && sortDesc">↓</span>
</th>
```

Option B — string concatenation (our approach):
```html
<th>Name{{ sortIndicator('name') }}</th>
```

Option B is cleaner for this specific case — the indicator is part of the label text, not a separate visual element. Option A would be preferred if you needed to style the arrow separately.

---

### `ng-class` with Active Column

```html
<th ng-class="{ active: sortField === 'name' }">
```

When `sortField === 'name'`, the `active` class is applied — used to color the header text in accent color, signaling which column is sorted.

This demonstrates using `ng-class` with a **direct inline boolean expression** rather than a function. Appropriate here because the condition is simple enough to read in the template.

---

## 3. Code Walkthrough

### `app.js`

**The `setSort` function design:**

```javascript
$scope.setSort = function (field) {
  if ($scope.sortField === field) {
    $scope.sortDesc = !$scope.sortDesc;
    return;
  }
  $scope.sortField = field;
  $scope.sortDesc  = false;
};
```

Pattern: early return after handling the "same field" case, then fall-through for the "new field" case. This avoids nested `if/else`:

```javascript
// ❌ Nested if/else — harder to read
if ($scope.sortField === field) {
  $scope.sortDesc = !$scope.sortDesc;
} else {
  $scope.sortField = field;
  $scope.sortDesc  = false;
}
```

Both are correct, but the guard + return pattern is more senior-readable.

### `index.html` — The Table Headers

```html
<th ng-click="setSort('name')"
    ng-class="{ active: sortField === 'name' }">
  Name{{ sortIndicator('name') }}
</th>
```

Clicking any column header calls `setSort` with the field name. `ng-class` highlights the active column. `sortIndicator` appends direction arrow.

**The ng-repeat with chained filters:**
```html
ng-repeat="product in products | filter:search | orderBy:sortField:sortDesc track by $index"
```

`sortField` and `sortDesc` are `$scope` properties — watchers on these will cause re-evaluation of the `orderBy` pipe when either changes, updating the sort order immediately.

**The currency filter with rupee symbol:**
```html
{{ product.price | currency:'₹ ' }}
```

The space after `₹` (`'₹ '`) creates visual separation between symbol and number. Without it: `₹8,499.00`. With it: `₹ 8,499.00`.

---

## 4. Flow Diagram

```
App bootstraps
   $scope.products = [8 product objects]
   $scope.sortField = 'name'
   $scope.sortDesc  = false
         │
         ▼
ng-repeat: products | filter:'' | orderBy:'name':false
   filter('') → all 8 products
   orderBy('name') → alphabetically sorted
   8 table rows rendered
         │
User clicks "Price" column header
         │
         ▼
ng-click: setSort('price')
   sortField !== 'price' → new field
   sortField = 'price', sortDesc = false
         │
         ▼
$digest:
   orderBy:'price':false → sorted ascending by price (1,299 first)
   ng-class "active" moves to Price column header
   sortIndicator('price') returns ' ↑'
   All 8 rows reordered in DOM
         │
User clicks "Price" again
         │
         ▼
ng-click: setSort('price')
   sortField === 'price' → toggle: sortDesc = true
         │
         ▼
$digest:
   orderBy:'price':true → sorted descending (34,999 first)
   sortIndicator('price') returns ' ↓'
   Rows reordered in DOM
         │
User types "key" in search box
         │
         ▼
ng-model: search = 'key'
$digest:
   filter:'key' → matches 'Mechanical Keyboard' only
   orderBy:'price':true → single item, order unchanged
   Only 1 row visible
   Count: "1 of 8 products"
```

---

## 5. Engineering Decisions

### Why price data is stored as a raw number, not a formatted string

```javascript
{ name: 'Mechanical Keyboard', price: 8499 }
// NOT: { price: '₹ 8,499.00' }
```

Rules for data design:
1. Store data in its most primitive, computation-friendly form
2. Format only for display, using filters

If `price` were stored as `'₹ 8,499.00'`:
- Sorting would be alphabetical string sort (₹ 18,500 < ₹ 2,299 in string comparison)
- Arithmetic would require parsing back to number
- Changing currency symbol requires changing every data object

Storing as `8499` (number) → `currency` filter handles display, `orderBy` sorts numerically correctly.

### Why the `filter` pipe is placed before `orderBy`

```html
<!-- Correct order: filter first, then sort -->
| filter:search | orderBy:sortField:sortDesc

<!-- Possible alternative: sort first, then filter -->
| orderBy:sortField:sortDesc | filter:search
```

Both produce correct results, but **filter first is more efficient**: sorting a filtered subset of N items is faster than sorting all N items and then filtering. For 8 products the difference is zero — for 10,000 it matters.

---

## 6. Deep Dive — How Filters Are Implemented

### The $filter Service

All Angular filters are registered with the `$filter` service:

```javascript
// Registering a custom filter
angular.module('myApp').filter('reverse', function() {
  return function(input) {
    return (input || '').split('').reverse().join('');
  };
});

// Using it in a template
{{ 'hello' | reverse }}  → 'olleh'

// Using it in a controller
angular.module('myApp').controller('Ctrl', ['$scope', '$filter', function($scope, $filter) {
  var reverseFilter = $filter('reverse');
  $scope.result = reverseFilter('hello');
}]);
```

### Built-in filter source (simplified)

```javascript
// How currency filter works internally (simplified):
currencyFilter.$inject = ['$locale'];
function currencyFilter($locale) {
  return function(amount, currencySymbol, fractionSize) {
    if (isUndefined(currencySymbol)) currencySymbol = $locale.NUMBER_FORMATS.CURRENCY_SYM;
    if (isUndefined(fractionSize)) fractionSize = $locale.NUMBER_FORMATS.PATTERNS[1].maxFrac;
    
    return formatNumber(amount, $locale.NUMBER_FORMATS.PATTERNS[1],
                        $locale.NUMBER_FORMATS.GROUP_SEP,
                        $locale.NUMBER_FORMATS.DECIMAL_SEP, fractionSize)
           .replace(/\u00A4/g, currencySymbol);
  };
}
```

Key insight: filters return functions. The outer function sets up configuration (injects locale). The inner function is the actual transform applied to data.

### Filter Performance and Stateless Requirement

Filters **must be pure functions** — same input, same output, no side effects. Angular calls filters on every digest cycle. If a filter has side effects or external dependencies, behavior becomes unpredictable.

```javascript
// ❌ Impure filter — reads external state
angular.filter('withTimestamp', function() {
  return function(input) {
    return input + ' — ' + Date.now();  // Changes every call!
  };
});

// ✅ Pure filter
angular.filter('uppercase', function() {
  return function(input) {
    return (input || '').toUpperCase();  // Same input, same output always
  };
});
```

---

## 7. Vocabulary

| Term | Definition |
|------|-----------|
| **currency filter** | Built-in filter formatting numbers as currency strings with symbol and precision |
| **orderBy filter** | Built-in filter that sorts arrays by a property or expression |
| **filter filter** | Built-in filter that returns array subset matching a query |
| **uppercase filter** | Built-in filter converting strings to uppercase |
| **Filter Pipeline** | Chaining multiple filters: `value | f1 | f2 | f3` |
| **$filter service** | Angular service that retrieves registered filter functions |
| **$locale service** | Angular service providing locale-specific formatting data |
| **Pure function** | Function with no side effects — same input always produces same output |
| **Stable sort** | Sort that preserves original order of equal elements |
| **Multi-level sort** | Sorting by multiple properties: `orderBy:['category', 'name']` |
| **Guard + return** | Early return pattern for the first condition, fall-through for remaining |
| **Fractionsize** | Number of decimal places — second argument to the currency filter |
| **ng-class active** | Common pattern: highlight currently active item in a list |
| **Thousands separator** | Character separating groups of 3 digits: 1,000,000 vs. 1.000.000 |
| **Decimal separator** | Character before decimal digits: 1,500.00 vs. 1.500,00 (locale-specific) |

---

## 8. Interview Section

### 10 Interview Questions

1. **How does the `orderBy` filter work with `true`/`false` as the second argument?**
   > The second argument is the `reverse` flag. `orderBy:'name':false` (default) sorts ascending. `orderBy:'name':true` sorts descending. This is equivalent to `orderBy:'-name'` (minus prefix for descending).

2. **What is the performance complexity of the `filter` and `orderBy` filters?**
   > `filter` is O(n) — checks each element. `orderBy` is O(n log n) — uses comparison sort. Both run on every digest cycle. For large datasets (>1,000 items), performance degrades. Solutions: debounce with `ng-model-options`, paginate, or move to server-side.

3. **Why must filters be pure functions?**
   > Angular calls filters on every digest cycle. If a filter has side effects or returns different values for the same input (like including `Date.now()`), the digest loop will never stabilize — Angular thinks something is always changing. This leads to the "10 $digest() iterations reached" error.

4. **How do you use a built-in filter inside a controller (not a template)?**
   > Inject the `$filter` service: `['$scope', '$filter', function($scope, $filter) { var upper = $filter('uppercase'); $scope.result = upper('hello'); }]`

5. **What is the difference between `orderBy:'-price'` and `orderBy:'price':true`?**
   > Both produce descending sort by price. `'-price'` is the string shorthand (minus prefix). `'price':true` uses the explicit boolean flag. The explicit flag is preferred when the sort direction is dynamic (stored in a scope variable).

6. **Can you chain multiple sorts in orderBy?**
   > Yes: `orderBy:['category', 'name']` sorts by category first, then by name within the same category. This is multi-level sorting.

7. **How does the `currency` filter handle non-numeric input?**
   > It returns an empty string for `null`/`undefined`, and coerces strings using `parseFloat`. `{{ 'abc' | currency }}` returns `''`.

8. **What is the `$locale` service?**
   > `$locale` provides locale-specific formatting for numbers, dates, and currencies. It includes properties like `NUMBER_FORMATS.DECIMAL_SEP` (`.` in en-US, `,` in German) and `CURRENCY_SYM` (`$` for en-US). You can load locale-specific AngularJS files to change the default locale.

9. **How do you create a custom filter in AngularJS?**
   > `angular.module('app').filter('filterName', function() { return function(input, arg1) { return transformedInput; }; });` The outer function is the factory (injectable), the inner function is the transform.

10. **In our implementation, why does `sortIndicator` return a string appended to the header text rather than being a separate element?**
    > For small, simple indicators that are part of the text content, string concatenation in interpolation is cleaner than adding DOM elements. If the indicator needed independent styling, animation, or accessibility attributes, a separate `<span>` with `ng-show` would be appropriate.

### 10 Viva Questions

1. What does `| filter:search` return when `search` is an empty string?
2. What is the default currency symbol when no argument is given to `currency`?
3. Name two ways to sort `orderBy` in descending order.
4. What does the `$filter` service do?
5. What is a pure function?
6. In what order are chained filters applied?
7. What is `$locale` in AngularJS?
8. Does `orderBy` mutate the original array?
9. What CSS `cursor` value makes column headers look clickable?
10. What is O(n log n)?

### 5 Practical Questions

1. Add a `| limitTo:5` filter after `orderBy` — what does this do? What happens to the count display?
2. Create a custom filter `minPrice` that filters products above a minimum price from a number input.
3. Add a "Category" filter dropdown using `ng-options` and filter by `product.category` using `| filter:{ category: selectedCategory }`.
4. Make `sortField` default to `'price'` ascending. Explain how `setSort` initializes and what the UI shows on page load.
5. Add a `| number:0` filter to a copy of the price to show it without decimals. What's the difference from `currency:'₹':0`?

### 5 Debugging Scenarios

**Scenario 1:** `{{ 1500 | currency }}` shows `$1,500.00` instead of `₹ 1,500.00`.
> **Cause:** Currency symbol not provided — defaults to `$locale` which is USD for `en-US`.
> **Fix:** `{{ 1500 | currency:'₹ ' }}`

**Scenario 2:** Sorting by price puts `₹ 18,500` before `₹ 2,299` (alphabetical sort).
> **Cause:** Price stored as formatted string `'₹ 18,500'` — string comparison: `'₹ 1' < '₹ 2'` → `18,500` sorts before `2,299`.
> **Fix:** Store price as number `18500`; format with `currency` filter at display time.

**Scenario 3:** Clicking a column header sorts once but second click doesn't reverse.
> **Cause:** `setSort` logic not toggling `sortDesc` correctly — missing `return` after toggle.
> **Fix:** Ensure the early return after `$scope.sortDesc = !$scope.sortDesc` so the field is not reset.

**Scenario 4:** Count display shows total products, not filtered count.
> **Cause:** Using `products.length` instead of `(products | filter:search).length`.
> **Fix:** Apply same filter pipe in the count expression.

**Scenario 5:** Custom filter causes "10 $digest iterations reached" error.
> **Cause:** Filter returns a new array reference on every call, even with same input.
> **Fix:** Cache the result — or ensure the filter returns the same reference when input hasn't changed (memoization).

---

## 9. Common Mistakes

| Mistake | Consequence | Fix |
|---------|-------------|-----|
| Storing price as formatted string | Alphabetical sort, no arithmetic possible | Store as number, format with currency filter |
| Impure filter with side effects | Infinite digest loop | Filters must be deterministic pure functions |
| Forgetting `fractionSize` argument | Shows `.00` when whole numbers needed | `currency:'₹':0` for no decimal places |
| `orderBy` then `filter` in pipeline | Less efficient but still correct | Filter first, then orderBy |
| Using `sort()` in controller | Mutates source array, cannot easily reverse | Use `orderBy` filter in template |

---

## 10. Real Project Usage

| Feature | Application |
|---------|------------|
| `currency` | E-commerce product listings, invoice totals, financial dashboards |
| `orderBy` | Data tables in admin panels, sortable grids in ERP, leaderboards |
| `filter` + `orderBy` pipeline | Product catalog search, employee directory, asset management |
| Dynamic sortField | Any data table with sortable columns — HR systems, inventory |
| Custom filters | Relative timestamps ("2 hours ago"), file size formatting, truncation |

**Industry example:** Salesforce's Lightning platform (which started as AngularJS internally) uses sortable column headers with the exact `sortField`/`sortDesc` + `orderBy` pattern for CRM data tables. The implementation is architecturally identical to what we built.

---

## 11. Assignment Mapping

| Requirement | Implementation |
|------------|----------------|
| Render product list with ng-repeat | `index.html` — table with `ng-repeat="product in products | filter:search | orderBy:sortField:sortDesc"` |
| Format price with currency filter | `index.html` — `{{ product.price | currency:'₹ ' }}` |
| Show names in uppercase | `index.html` — `{{ product.name | uppercase }}` |
| Sort alphabetically with orderBy | `app.js` — `$scope.sortField = 'name'`; `index.html` — `orderBy:sortField:sortDesc` |
| Bonus: Live filter input | `index.html` — search input `ng-model="search"` + `filter:search` in ng-repeat |

---

## 12. Revision Notes

### One-Page Summary
```
currency    → {{ n | currency:'₹ ' }} — formats number as money
uppercase   → {{ s | uppercase }} — converts to ALL CAPS
orderBy     → | orderBy:'field':isDesc — sorts array
filter      → | filter:search — narrows array by query
Chaining    → value | f1 | f2 — applied left to right
$filter     → service to use filters in controllers
Pure fn     → same input → same output, no side effects
setSort()   → toggles asc/desc if same field; resets to asc for new field
Filter first → filter before orderBy for performance
```

### Memory Tricks
- **currency** = "₹ filter" — add symbol + formatting in one shot
- **orderBy true/false** = "true = descending (reversed)" — counterintuitive but consistent
- **Filter pipeline** = "narrow → sort → render" — always in this order
- **Pure function** = "calculator — given same inputs, always same answer"

### Key Takeaways
1. Store data in raw form (numbers, lowercase strings); format with filters at display time.
2. Filter pipelines run left to right — `filter` before `orderBy` for efficiency.
3. Filters are pure functions — no side effects, no external state — called on every digest.
4. `orderBy:field:true` = descending; `orderBy:field:false` (default) = ascending.
5. Dynamic sorting with `sortField`/`sortDesc` + `setSort()` is the standard table-sort pattern in AngularJS.
