# Activity 1 — Learning Guide
## Environment Setup · AngularJS Bootstrapping · Expressions

---

## 1. Goal

### Problem Being Solved

Before you can write a single line of AngularJS, the browser needs to know that AngularJS exists and that it is responsible for controlling a portion of your HTML. This activity solves the "cold start" problem — getting AngularJS running from zero with no build tools, no terminal commands, no configuration files.

### Why AngularJS Provides This

AngularJS was designed in 2010 when the ecosystem had no `npm`, no `webpack`, no bundlers. The framework was built to be loaded as a single CDN script and immediately take over any HTML page. This meant teams inside Google could embed interactive functionality directly into server-rendered pages without changing infrastructure.

The CDN approach remains the fastest way to prototype and learn, and it is still used in legacy enterprise applications worldwide.

---

## 2. Concepts Learned

### `ng-app` (Directive)

**Definition:** `ng-app` is an AngularJS directive placed on an HTML element that designates that element as the root of an AngularJS application. AngularJS will compile and manage everything inside this element.

**Why it exists:** AngularJS needs a boundary. It cannot compile the entire document automatically because that would conflict with non-Angular content or multiple apps on the same page.

**Internal working:**
When the browser finishes loading, AngularJS executes its `angular.bootstrap` routine. It finds the DOM element with `ng-app`, instantiates the `$injector`, creates the root `$rootScope`, and begins the **compilation phase** — walking every DOM node inside the boundary and processing directives.

**Real-world use:**
```html
<!-- Bootstraps the entire SPA -->
<html ng-app="myApp">

<!-- Only this section is Angular-managed -->
<div ng-app="widgetApp">...</div>
```

**Common mistakes:**
- Placing `ng-app` on `<body>` but having multiple controllers outside the body — they won't work
- Defining `ng-app` without a module name when one is needed
- Having two `ng-app` directives on the same page — only the first one bootstraps

**Best practices:**
- On `<html>` for SPAs
- On a specific container `<div>` when embedding Angular into an existing page

**Interview explanation:**
> "`ng-app` is the entry point of an AngularJS application. When Angular's script loads, it searches for the first element with `ng-app`. That element becomes the root scope boundary. Angular compiles all child nodes, replacing directives with live behavior. Without it, Angular loads into memory but does nothing."

**Comparison with Vanilla JS:**
```javascript
// Vanilla — you manually select and act on the DOM
document.addEventListener('DOMContentLoaded', () => { ... });

// AngularJS — you declare intent; Angular handles initialization
<body ng-app>
```

**Mental model:** `ng-app` is the "ON switch." Flipping it tells Angular "this region is yours — take control."

---

### Expressions `{{ }}`

**Definition:** AngularJS expressions are snippets of JavaScript-like code placed inside double curly braces `{{ }}` in HTML. Angular evaluates them and replaces them with the result.

**Why they exist:** They allow you to embed live, dynamic data directly inside your HTML without writing DOM manipulation code. This replaces `element.textContent = value` patterns entirely.

**Internal working:**
During the compilation phase, Angular's `$compile` service walks the DOM and finds text nodes containing `{{ }}`. It creates a **watcher** for each expression. When the **digest cycle** runs, Angular evaluates the expression against the current scope, compares it to the previous value, and updates the DOM only if it changed.

**Syntax rules:**
```html
{{ 5 * 5 }}               → 25
{{ 'Hello ' + 'Class' }}  → Hello Class
{{ 10 > 5 }}              → true
{{ 'Angular'.length }}    → 7
{{ undefined }}           → (empty — Angular is forgiving)
```

**What expressions cannot do (key difference from JS):**
- No `if/else` (use ternary `? :` instead)
- No loops
- No function declarations
- No `window`, `document`, `console` access — Angular sandboxes the scope

**Real-world use:**
```html
<h1>Welcome, {{ user.firstName }} {{ user.lastName }}</h1>
<p>You have {{ notifications.length }} notifications.</p>
```

**Common mistakes:**
- Writing `{{ if (x > 5) { ... } }}` — expressions are NOT statements
- Expecting `{{ console.log() }}` to work — the sandbox blocks it
- Forgetting that expressions run against `$scope`, not global JS scope

**Interview explanation:**
> "AngularJS expressions are evaluated in the context of `$scope`. They are safer than `eval()` because Angular uses its own expression parser (`$parse` service) that disables access to the global `window` object. Each expression registers a watcher, and when the digest cycle runs, Angular checks if the value changed and updates the DOM accordingly."

**Comparison with Vanilla JS:**
```javascript
// Vanilla
document.getElementById('result').textContent = 5 * 5;

// AngularJS — declarative
<span>{{ 5 * 5 }}</span>
```

**Mental model:** `{{ }}` is a live slot in your HTML. Whatever goes in front of the slot's formula changes, the slot updates automatically.

---

### CDN (Content Delivery Network)

**Definition:** A CDN hosts files on globally distributed servers. Linking to `ajax.googleapis.com/angularjs/1.8.3/angular.min.js` fetches AngularJS from Google's infrastructure — not your server.

**Why it matters:**
- Zero configuration — no `npm install`, no bundler
- Cached across sites — if another site used the same CDN URL, it's already in the browser cache
- Reliable uptime from Google's infrastructure

**When to avoid CDN:**
- Production applications where you need version pinning and offline capability
- Corporate environments with network restrictions
- Applications requiring CSP (Content Security Policy) that blocks external scripts

---

### AngularJS Compilation Pipeline (Deep Dive)

Understanding what happens the moment Angular's `<script>` tag loads:

```
Browser parses HTML
       ↓
Encounters <script src="angular.min.js">
       ↓
Angular registers itself as a global: window.angular = {...}
       ↓
Browser finishes parsing → DOMContentLoaded fires
       ↓
Angular's JQLite listens for DOMContentLoaded
       ↓
Angular calls angular.bootstrap(document)
       ↓
Finds the element with ng-app
       ↓
Creates the $injector (dependency injection container)
       ↓
Creates $rootScope (the top-level scope object)
       ↓
Calls $compile(element)($rootScope)
       ↓
$compile walks every DOM node inside ng-app
       ↓
Finds directives, text nodes with {{ }}, attributes
       ↓
Registers watchers for every expression found
       ↓
First $digest cycle runs → DOM populated with values
       ↓
Application is live
```

---

## 3. Code Walkthrough

### Line: `<html lang="en" ng-app>`

This is the minimal bootstrap. No module name is provided — this creates an unnamed ("anonymous") module that cannot have controllers or services. Perfect for Activity 1 because we only need expressions.

```html
<!-- Production equivalent (named module) -->
<html ng-app="myApp">

<!-- Activity 1 — intentional: no module needed for pure expressions -->
<html ng-app>
```

The `lang="en"` attribute is standard HTML best practice for screen readers and SEO — a senior engineer always includes it.

### Line: `<script src="https://ajax.googleapis.com/.../angular.min.js">`

Key points:
- `.min.js` = minified version. Smaller file, faster load. Always use in any real scenario.
- AngularJS 1.8.3 is the **final stable release** of AngularJS 1.x. Choosing this over older versions gives you security patches and bug fixes.
- The script loads synchronously before closing `</head>` so Angular is ready before the body is parsed. Some engineers move scripts to before `</body>` for performance — with Angular you typically keep it in `<head>`.

### Expression Cards (the `{{ }}` blocks)

```html
<div class="expr-result">{{ 5 * 5 }}</div>
```

Angular evaluates `5 * 5`, gets `25`, sets the text content of this element to `25`. This happens before the user sees anything.

```html
<div class="string-result">{{ 'Hello ' + 'Class' }}</div>
```

String concatenation inside an expression. Angular's `$parse` service evaluates this as JavaScript — the `+` operator on two string literals concatenates them.

The "Expressions Sampler" card demonstrates the range:
- Arithmetic: `{{ 100 / 4 }}` → `25`
- Comparison: `{{ 7 > 3 }}` → `true`
- Property access: `{{ 'Angular'.length }}` → `7`

---

## 4. Flow Diagram

```
Browser loads index.html
         │
         ▼
<script> tag fetches angular.min.js from CDN
         │
         ▼
angular object registered on window
         │
         ▼
HTML body is parsed by browser
         │
         ▼
DOMContentLoaded event fires
         │
         ▼
AngularJS auto-bootstrap finds ng-app on <html>
         │
         ▼
$injector created → $rootScope created
         │
         ▼
$compile walks DOM
   │
   ├─ Finds {{ 5 * 5 }}
   │     └─ Creates watcher: fn() { return 5 * 5; }
   │
   ├─ Finds {{ 'Hello ' + 'Class' }}
   │     └─ Creates watcher: fn() { return 'Hello ' + 'Class'; }
   │
   └─ (repeats for all expressions)
         │
         ▼
First $digest cycle runs
   │
   ├─ Evaluates each watcher
   ├─ 5 * 5 = 25 → textContent of element set to "25"
   └─ 'Hello ' + 'Class' = "Hello Class" → textContent updated
         │
         ▼
User sees rendered page
         │
         ▼
(No further events — static expressions never change)
```

**Why does the first digest cycle run?**
AngularJS does not trust that the initial DOM reflects the current scope state. It always does one dirty-check pass at bootstrap to ensure everything is synchronized.

---

## 5. Engineering Decisions

### Why no controller in Activity 1?

A senior engineer understands the minimal footprint principle. If a problem can be solved without a controller, avoid adding one. Activity 1 only needs to evaluate static expressions — no state, no behavior. Adding a controller would:
- Introduce unnecessary module boilerplate
- Suggest that a controller is required for expressions (it isn't)
- Violate separation of concerns — controllers are for behavior, not static display

### Why use `ng-app` on `<html>` instead of `<body>`?

Placing `ng-app` on `<html>` makes Angular responsible for the entire document including `<head>` content (useful for meta-tag directives). On `<body>`, Angular misses the head. For simple activities, both work. In real apps, `<html>` is the standard.

### Why AngularJS 1.8.3 specifically?

- **1.8.3** is the last release of the 1.x branch (maintenance mode as of January 2022)
- All 1.x security patches are included
- The API is stable — no breaking changes will occur
- Older versions (1.2.x, 1.5.x) have known XSS vulnerabilities — never use them

---

## 6. Deep Dive — The Digest Cycle

The digest cycle is the most important concept in AngularJS. Everything in the framework depends on it.

### What is dirty checking?

Angular maintains a list of **watchers**. Each watcher is an object with:
- `watchFn` — a function that returns the current value
- `lastValue` — the value from the previous digest
- `listenerFn` — the function to call if the value changed

On every digest cycle:
1. Angular calls every `watchFn`
2. Compares the result to `lastValue`
3. If different (dirty), calls `listenerFn` and updates `lastValue`
4. If any watcher was dirty, Angular loops again (because one change can trigger another)
5. Maximum 10 loops — if still dirty after 10 iterations, Angular throws: `$digest: 10 $digest() iterations reached`

### Why expressions create watchers

When `$compile` processes `{{ 5 * 5 }}`, internally:
```javascript
// Simplified AngularJS source behavior
$scope.$watch(
  function() { return 5 * 5; },      // watchFn
  function(newVal) {                   // listenerFn
    textNode.textContent = newVal;
  }
);
```

For static expressions like `5 * 5`, the watcher runs every digest cycle but never triggers the listener (because `25 === 25`). This is a minor performance cost — static values create unnecessary watchers. In Activity 1 this is fine. In a list of 1,000 items it matters.

### The performance implication

Every `{{ }}` in your HTML is a watcher. 100 expressions = 100 watchers that run on every digest cycle. This is why:
- AngularJS apps can slow down with large lists
- The `track by` optimization in `ng-repeat` exists
- Angular 2+ moved to a fundamentally different change detection model

---

## 7. Vocabulary

| Term | Definition |
|------|-----------|
| **Directive** | A custom HTML attribute or element that AngularJS processes. `ng-app`, `ng-model`, `ng-repeat` are all directives |
| **Bootstrapping** | The process of AngularJS initializing itself, finding `ng-app`, and starting the application |
| **Expression** | JavaScript-like code placed in `{{ }}` that Angular evaluates against `$scope` |
| **$scope** | The JavaScript object that is the model — the data glue between controller and view |
| **$rootScope** | The top-level scope. All other scopes inherit from it |
| **$compile** | The AngularJS service that walks the DOM and processes directives |
| **Digest Cycle** | The loop where Angular checks all watchers and updates the DOM |
| **Watcher** | An object tracking a value; triggers a listener when the value changes |
| **Dirty Checking** | Angular's mechanism to detect changes by comparing new values to old ones |
| **CDN** | Content Delivery Network — remote hosting of static files |
| **JQLite** | AngularJS's built-in minimal jQuery-like DOM library |
| **$injector** | The dependency injection container that manages service instances |
| **MVC** | Model-View-Controller — the architectural pattern AngularJS is based on |
| **Interpolation** | The process of replacing `{{ expression }}` with its evaluated value |

---

## 8. Interview Section

### 10 Interview Questions

1. **What is `ng-app` and why is it required?**
   > `ng-app` designates the root boundary for AngularJS. Without it, Angular loads into memory but never bootstraps — no compilation, no binding, no directives work.

2. **What is the difference between `ng-app` with and without a module name?**
   > Without a name (`ng-app`), Angular creates an anonymous default module — no controllers or services can be registered. With a name (`ng-app="myApp"`), you explicitly define a module where controllers, services, and configuration are registered.

3. **Can you have two `ng-app` directives on the same page?**
   > Only the first one in the DOM is auto-bootstrapped. The second must be manually bootstrapped using `angular.bootstrap()`.

4. **What is the AngularJS expression sandbox?**
   > Angular's `$parse` service evaluates expressions in a restricted context. You cannot access `window`, `document`, `eval`, or other globals — only properties available on `$scope`. This prevents XSS through expressions.

5. **What is the difference between an expression and a JavaScript statement?**
   > Expressions return a value. Statements execute imperative logic (if/else, loops, assignments). AngularJS expressions support only value-producing constructs: arithmetic, comparisons, ternary, property access, filter pipes.

6. **What happens if an expression throws an error?**
   > By default, AngularJS silently swallows expression errors (logs to console). You can configure error handling with `$exceptionHandler`.

7. **Why does `{{ undefined }}` render as empty string instead of "undefined"?**
   > Angular's interpolation converts `undefined` and `null` to empty string by design — it avoids showing "undefined" to users in templates.

8. **What does the `.min.js` suffix indicate?**
   > The file has been minified — whitespace removed, variable names shortened. Smaller file size means faster download. Never edit `.min.js` files; always edit the source and minify.

9. **What is `DOMContentLoaded` and how does AngularJS use it?**
   > `DOMContentLoaded` fires when the HTML is fully parsed (but images may not be loaded). AngularJS listens to this event to start its auto-bootstrap process.

10. **Why would you use CDN in development but not production?**
    > CDN is convenient for development — no installation. Production requires: deterministic versions, offline availability, CSP compatibility, and bundling with your own code for tree-shaking.

### 10 Viva Questions

1. What is bootstrapping in AngularJS?
2. Where does Angular look for `ng-app` when the page loads?
3. Can AngularJS expressions access global variables like `Math.max()`?
4. What AngularJS version was used and why?
5. What is the role of the `$injector`?
6. What is `$rootScope`?
7. What is the maximum number of digest iterations?
8. What does `$compile` do?
9. Can expressions declare variables using `var`?
10. What is JQLite?

### 5 Practical Questions

1. Add a third expression that shows the result of `{{ 2 ** 10 }}` (power). Does it work?
2. Try `{{ console.log('hello') }}` in the template. What happens and why?
3. Change `ng-app` to `ng-app="myModule"` without creating a module — what error appears?
4. Remove the `ng-app` directive. What happens to the expressions?
5. Add `{{ Date.now() }}` — does it work? Why or why not?

### 5 Debugging Scenarios

**Scenario 1:** `{{ 5 * 5 }}` displays literally as text "{{ 5 * 5 }}" in the browser.
> **Cause:** `ng-app` is missing or the Angular CDN script failed to load.
> **Fix:** Check network tab for CDN 404; verify `ng-app` is on the correct element.

**Scenario 2:** `ng-app="myApp"` is used but no module `myApp` is defined.
> **Error:** `[$injector:modulerr] Failed to instantiate module myApp`
> **Fix:** Create the module: `angular.module('myApp', [])` before the app bootstraps.

**Scenario 3:** Two `ng-app` directives — second one's content is not compiled.
> **Cause:** Only the first `ng-app` auto-bootstraps.
> **Fix:** Use `angular.bootstrap(element, ['moduleName'])` for the second one.

**Scenario 4:** Expression shows `NaN` — `{{ 'hello' * 5 }}`.
> **Cause:** Multiplying a non-numeric string returns NaN.
> **Fix:** Use numeric values or `parseInt()` — but note: calling `parseInt` directly doesn't work (not in scope). Use controller to prepare data.

**Scenario 5:** Angular version mismatch — using CDN 1.3.x with features from 1.5.x docs.
> **Symptom:** `ng-component` or other 1.5+ directives silently don't work.
> **Fix:** Always pin to AngularJS 1.8.3 for modern feature compatibility.

---

## 9. Common Mistakes

| Mistake | What Beginners Do | Professional Approach |
|---------|------------------|----------------------|
| Forgetting `ng-app` | Expressions render as raw text | Always verify `ng-app` is on the correct element first |
| Naming module but not creating it | `modulerr` error crashes the app | Always `angular.module('name', [])` before using it |
| Using JS statements in expressions | `{{ if (x) {} }}` throws parser error | Use ternary: `{{ x ? 'yes' : 'no' }}` |
| `.min.js` for development | Hard to debug minified source | Use `angular.js` (unminified) in development |
| Accessing globals in expressions | `{{ window.location }}` silently returns undefined | Expose data through `$scope` from a controller |

---

## 10. Real Project Usage

### Where Companies Use This
| Industry | Use Case |
|----------|---------|
| **Enterprise ERP** | AngularJS powers internal dashboards at Fortune 500 companies — many still on 1.x due to migration cost |
| **Legacy Banking Apps** | Core banking portals built in 2012-2016 are still running AngularJS 1.x in production |
| **Admin Panels** | CMS admin interfaces, content dashboards — simple expression binding handles most display logic |
| **Government Portals** | Many government-facing apps in India/US built on AngularJS 1.x remain in maintenance |
| **Internal Tools** | HR portals, expense management tools, inventory systems |

---

## 11. Assignment Mapping

| Requirement | Implementation |
|------------|----------------|
| Create project folder | `Activity-01-Environment-Setup/` |
| Add `index.html` | `index.html` — line 1 |
| Link AngularJS via CDN | `index.html` — line 8 (script tag with googleapis CDN) |
| Add `ng-app` to element | `index.html` — line 2 (`<html ng-app>`) |
| `{{ 5 * 5 }}` renders 25 | `index.html` — line 113 (expr-result div) |
| Bonus: `{{ 'Hello ' + 'Class' }}` | `index.html` — line 119 (string-result div) |

---

## 12. Revision Notes

### One-Page Summary
```
ng-app     → Bootstraps Angular on an element
{{ }}      → Evaluates expressions, updates DOM
CDN        → Load Angular without npm/build tools
Expressions→ JS-like, against $scope, sandboxed
$compile   → Walks DOM, processes directives
$digest    → Checks watchers, updates DOM
Watchers   → Created for every {{ }} in HTML
```

### Memory Tricks
- **ng-app** = "Turn Angular on here"
- **{{ }}** = "Magic display box — put an expression, get the result"
- **CDN** = "Get Angular from Google's fridge instead of buying ingredients"
- **Digest cycle** = "Angular's heartbeat — pumps data through the UI"

### Key Takeaways
1. `ng-app` is mandatory. Without it, Angular is a loaded library that does nothing.
2. Expressions are sandboxed — they cannot access globals.
3. Every `{{ }}` creates a watcher — keep expression count reasonable.
4. `ng-app` without a module name = anonymous module = no services/controllers.
5. CDN is for prototyping; production needs a bundled, version-pinned local copy.
