# Activity 2 — Learning Guide
## Live Character Counter · ng-model · Two-Way Binding · ng-class · Filters

---

## 1. Goal

### Problem Being Solved

Activity 1 showed you static expressions — values that never change after render. The real power of AngularJS is **reactivity**: when a user types, the UI responds immediately without any manual DOM manipulation. This activity builds a character counter that proves that point — every keystroke simultaneously updates three things: the live preview, the character count, and the CSS class on the input.

### Why AngularJS Provides These Features

Before frameworks like AngularJS existed, this behavior required:
```javascript
input.addEventListener('keyup', function() {
  previewEl.textContent = this.value;
  countEl.textContent   = this.value.length;
  if (this.value.length > 20) input.classList.add('over-limit');
  else input.classList.remove('over-limit');
});
```

AngularJS replaces all of that with declarative HTML. The synchronization between model and view is automatic — this is **two-way data binding**.

---

## 2. Concepts Learned

### `ng-model` (Directive)

**Definition:** `ng-model` creates a **two-way binding** between a form input element and a property on `$scope`. Changes in the input update the scope; changes to the scope update the input.

**Why it exists:** Without `ng-model`, connecting form inputs to JavaScript data requires manual event listeners and DOM queries — tedious, error-prone code that does not scale.

**Internal working:**

`ng-model` does three things simultaneously:
1. **Reads** the element's value and writes it to `$scope.propertyName`
2. **Watches** `$scope.propertyName` and updates the element if the value changes programmatically
3. **Registers** itself as a **form control** (participating in Angular's form validation system)

Internally, AngularJS adds an event listener to the element (`input`, `change`, `keydown`, `paste` etc.) and on every event it calls `$scope.$apply()` which triggers a digest cycle.

```javascript
// What ng-model does behind the scenes (simplified):
element.addEventListener('input', function() {
  $scope.$apply(function() {
    $scope['message'] = element.value;
  });
});
$scope.$watch('message', function(newVal) {
  if (element.value !== newVal) element.value = newVal;
});
```

**The `$scope.$apply()` bridge:**
Angular's digest cycle only runs inside Angular's execution context. When a native browser event fires (like `oninput`), Angular is not aware of it. `$scope.$apply()` is the bridge — it tells Angular "something external happened, please run a digest cycle now."

**Real-world use:**
```html
<input ng-model="user.email" type="email" />
<input ng-model="user.password" type="password" />
<p>Logged in as: {{ user.email }}</p>
```

**Common mistakes:**

1. **Primitive vs. Object scope issue** — The most critical `ng-model` gotcha:

```javascript
// ❌ BROKEN — when used inside ng-if/ng-repeat:
$scope.name = '';  // primitive on parent scope

// ng-if creates a child scope. Assigning to primitive breaks binding:
// Child scope creates its own 'name' hiding the parent
```

```javascript
// ✅ CORRECT — always use object properties with ng-model:
$scope.form = { name: '' };
// ng-model="form.name" — the object reference is inherited correctly
```

This is the single most common AngularJS bug. Always use dot notation in `ng-model`.

2. **Forgetting that `ng-model` needs a controller** — Without a controller, `ng-model` writes to the root scope, which works but is bad practice.

**Best practices:**
- Always use object notation: `ng-model="form.field"` not `ng-model="field"`
- Pair with `ng-model-options` for debouncing: `ng-model-options="{ debounce: 300 }"`

**Interview explanation:**
> "`ng-model` implements two-way data binding. It listens to DOM events on form inputs and calls `$scope.$apply()` to sync the new value to the scope. It also watches the scope property and syncs back to the DOM if changed programmatically. This is powered by Angular's `$parse` and `$watch` services under the hood."

**Mental model:** `ng-model` is a live wire connecting your JavaScript object to your HTML input. Pull either end — both sides move.

---

### Two-Way Data Binding

**Definition:** A synchronization mechanism where the View and Model are always in sync. Changing the model updates the view; changing the view (via user input) updates the model.

**AngularJS specifics:**
```
Model ($scope.message)  ←→  View (input element)
     ↑                           ↑
  $watch                    Event Listener
```

**The binding triangle:**
```
$scope.message = "Hello"
        ↓ (ng-model writes to scope)
input.value = "Hello"
        ↓ (user types "World")
ng-model reads input → $scope.$apply → $scope.message = "World"
        ↓ ($watch detects change)
{{ message }} in DOM → updates to "World"
```

**Comparison with one-way binding (AngularJS 1.3+):**
```html
<!-- One-way — scope updates DOM but not reverse -->
<p>{{ ::message }}</p>   <!-- :: prefix = one-time binding -->

<!-- Two-way — DOM and scope stay synchronized -->
<input ng-model="message" />
```

**Why one-way is sometimes better:** One-time bindings (`::`) register no watcher after the first render — better performance for static display data.

---

### `ng-class` (Directive)

**Definition:** `ng-class` conditionally applies CSS classes to an element based on an expression or object.

**Syntax variations:**
```html
<!-- Object syntax — most common -->
<div ng-class="{ 'active': isActive, 'error': hasError }"></div>

<!-- Expression syntax -->
<div ng-class="isActive ? 'active' : 'inactive'"></div>

<!-- Array syntax -->
<div ng-class="['base-class', dynamicClass]"></div>
```

**Why it exists:** Manually toggling classes requires DOM manipulation: `element.classList.add/remove()`. `ng-class` makes class toggling declarative — driven by model state, not imperative code.

**Internal working:**
`ng-class` registers a `$watch` on its expression. On every digest cycle, it evaluates the object/expression and computes which classes should be present, then reconciles against the element's current `classList`.

**Real-world use:**
```html
<!-- Form validation feedback -->
<input ng-class="{ 'is-valid': form.email.$valid, 'is-invalid': form.email.$invalid }" />

<!-- Active navigation -->
<li ng-class="{ 'nav-active': currentRoute === '/dashboard' }">Dashboard</li>

<!-- Status indicators -->
<div ng-class="{ 'status-online': user.isOnline, 'status-offline': !user.isOnline }"></div>
```

**Common mistakes:**
- Using `ng-class` and `class` on the same element incorrectly — they merge, which is fine, but beginners get confused
- Putting logic in the template: `ng-class="someComplexFunction()"` on every element in a 1000-item list creates performance issues

**Interview explanation:**
> "`ng-class` watches an expression and conditionally applies/removes CSS classes. When using object syntax, each key is a class name and each value is a boolean expression. Angular evaluates this on every digest cycle and uses `classList.add/remove` to reconcile the actual DOM class list."

**Mental model:** `ng-class` is a style remote control — the condition on your scope flips classes on and off.

---

### Filters — `uppercase`

**Definition:** Filters in AngularJS transform data for display without mutating the underlying model.

**Syntax:**
```html
{{ value | filterName }}
{{ value | filterName:argument }}
{{ value | filter1 | filter2 }}  <!-- Chained filters -->
```

**The `uppercase` filter:**
```html
{{ 'hello world' | uppercase }}  → "HELLO WORLD"
```

Internally: `angular.uppercase()` is the implementation — essentially `String.prototype.toUpperCase()`.

**Why filters exist:**
You want to display data differently from how it is stored. The stored value stays lowercase; the display is uppercase. Filters are a presentation layer — they never modify `$scope`.

**Built-in filters:**

| Filter | Usage | Output |
|--------|-------|--------|
| `uppercase` | `{{ 'hello' | uppercase }}` | `HELLO` |
| `lowercase` | `{{ 'HELLO' | lowercase }}` | `hello` |
| `currency` | `{{ 1500 | currency:'₹' }}` | `₹1,500.00` |
| `number` | `{{ 1234567 | number }}` | `1,234,567` |
| `date` | `{{ date | date:'dd/MM/yyyy' }}` | `15/07/2026` |
| `filter` | `{{ list | filter:query }}` | Filtered array |
| `orderBy` | `{{ list | orderBy:'name' }}` | Sorted array |
| `limitTo` | `{{ list | limitTo:5 }}` | First 5 items |
| `json` | `{{ obj | json }}` | Pretty JSON string |

**Common mistakes:**
- Applying `uppercase` inside a controller with `$filter('uppercase')(value)` unnecessarily — just use the filter in the template
- Chaining many expensive filters on large arrays — filters re-run every digest cycle

**Interview explanation:**
> "Filters are pure functions registered with Angular's `$filter` service. They take an input and optional arguments and return transformed output for display. They never mutate the original data. In expressions, `|` is the pipe operator that passes data through the filter."

---

### `$scope` Functions (Controller Methods)

**Definition:** When you assign a function to a `$scope` property, it becomes callable from the template.

```javascript
$scope.isOverLimit = function () {
  return $scope.message.length > $scope.CHARACTER_LIMIT;
};
```

```html
<div ng-class="{ 'over-limit': isOverLimit() }">
```

**Why use functions instead of expressions?**

Option A — Inline expression:
```html
<div ng-class="{ 'over-limit': message.length > 20 }">
```

Option B — Controller function:
```html
<div ng-class="{ 'over-limit': isOverLimit() }">
```

Option B wins when:
- The logic is used in multiple places (DRY — Don't Repeat Yourself)
- The logic is complex enough to need testing
- The threshold (20) is a constant that should be centralized

In our implementation, `CHARACTER_LIMIT` is set on `$scope` so the template can also display it without duplicating the magic number `20`.

**Performance note:** Every call to a function in a template creates a new watcher that calls that function on every digest cycle. For complex computations, consider caching the result.

---

## 3. Code Walkthrough

### `app.js`

```javascript
angular
  .module('characterCounterApp', [])
  .controller('CounterCtrl', ['$scope', function ($scope) {
```

This chained syntax is deliberate — `angular.module()` returns the module object, and `.controller()` is called on it. This avoids the need to store the module in a variable.

The `['$scope', function($scope) {}]` pattern is called **array annotation** for dependency injection. Without it, minification breaks Angular (because minifiers rename `$scope` to `a`). Array annotation tells Angular: "the first function parameter should receive `$scope`."

```javascript
$scope.CHARACTER_LIMIT = 20;
```
Uppercase constant by convention (JavaScript community standard for constants). Stored on `$scope` so the template can reference it: `{{ CHARACTER_LIMIT }}`. Avoids the magic number `20` appearing in both JS and HTML.

```javascript
$scope.isOverLimit = function () {
  return $scope.message.length > $scope.CHARACTER_LIMIT;
};
```

Returns a boolean. Used in two places:
- `ng-class="{ 'over-limit': isOverLimit() }"` on the textarea
- `ng-show="isOverLimit()"` on the warning badge

DRY principle: one function, multiple consumers.

```javascript
$scope.remainingChars = function () {
  return $scope.CHARACTER_LIMIT - $scope.message.length;
};
```

Could compute this in the template: `{{ CHARACTER_LIMIT - message.length }}`. Extracting to a function communicates intent more clearly and centralizes the formula.

### `index.html` — Key Sections

**The textarea with conditional class:**
```html
<textarea
  ng-model="message"
  ng-class="{ 'over-limit': isOverLimit() }">
```

`ng-model="message"` — binds this textarea's value to `$scope.message`.
`ng-class` — evaluates `isOverLimit()` on every digest cycle. If true, adds the CSS class `over-limit` which changes border color to red and adds a red glow.

**The progress bar:**
```html
<div
  class="progress-fill"
  ng-class="{ 'over-limit': isOverLimit() }"
  style="width: {{ [message.length / CHARACTER_LIMIT * 100, 100] | limitTo: 1 }}%">
```

This is a clever use of `limitTo` — `[A, B] | limitTo: 1` returns `[A]`, which when interpolated gives just the first value. This caps the width at 100% without exceeding it. An alternative would be `Math.min()` — but Angular sandboxes `Math`. The array approach is Angular-idiomatic.

**The live preview with ternary:**
```html
{{ message.length > 0 ? '"' + message + '"' : 'Nothing typed yet…' }}
```

AngularJS supports ternary operators inside expressions. This switches between a live preview and a placeholder, avoiding an ugly empty string.

**The uppercase filter section:**
```html
<div ng-if="secondaryMessage.length > 0">{{ secondaryMessage | uppercase }}</div>
<div ng-if="secondaryMessage.length === 0">Output appears here…</div>
```

Two mutually exclusive elements using `ng-if`. When message is empty, show placeholder. When not, show filtered output. Note: `ng-if` removes elements from the DOM; `ng-show` hides them with `display:none`. Here `ng-if` is preferred because neither element needs to remember state — they can be fully recreated.

---

## 4. Flow Diagram

```
User opens page
       │
       ▼
AngularJS bootstraps: creates CounterCtrl scope
   $scope.message = ''
   $scope.CHARACTER_LIMIT = 20
       │
       ▼
Angular compiles HTML
   Registers ng-model watcher on textarea → $scope.message
   Registers ng-class watcher: { 'over-limit': isOverLimit() }
   Registers interpolation watcher: {{ message.length }}
   Registers watcher: {{ message.length > 0 ? ... }}
       │
       ▼
User types "Hello" in textarea
       │
       ▼
Browser fires 'input' event on textarea
       │
       ▼
ng-model's event handler runs
   reads textarea.value → "Hello"
   calls $scope.$apply(fn)
       │
       ▼
$scope.$apply triggers $digest cycle
       │
       ├─ Watcher: message.length
       │     Old: 0  →  New: 5  → DIRTY → DOM updates to "5"
       │
       ├─ Watcher: isOverLimit()
       │     5 > 20 = false  → CLEAN → no class change
       │
       ├─ Watcher: progress width
       │     5/20*100 = 25%  → DIRTY → style.width = "25%"
       │
       └─ Watcher: live preview
             Old: 'Nothing typed yet…'
             New: '"Hello"'  → DIRTY → DOM updated
       │
       ▼
User types 21+ characters
       │
       ▼
$scope.$apply → $digest runs again
   isOverLimit() = true → class 'over-limit' added to textarea
   ng-show on warning badge evaluates true → badge becomes visible
   progress-fill color changes to red
       │
       ▼
User sees red border, warning badge, red progress bar
```

---

## 5. Engineering Decisions

### Why is `CHARACTER_LIMIT` on `$scope` instead of a local variable?

If `CHARACTER_LIMIT` were a local `var` in the controller:
```javascript
var CHARACTER_LIMIT = 20;
```
The template could not reference it. It would have to hard-code `20` in the HTML:
```html
{{ message.length }} / 20
```

Now the number appears in two places — a maintenance problem. By putting it on `$scope`, the template uses `{{ CHARACTER_LIMIT }}` and there's a single source of truth.

### Why separate `isOverLimit()` and `remainingChars()` as functions?

Both could be inline expressions. They're extracted because:
- `isOverLimit()` is used in **three** places: textarea's `ng-class`, progress bar's `ng-class`, and the warning `ng-show`
- Functions communicate **intent** — the name documents what the condition means
- Unit testable: `expect($scope.isOverLimit()).toBe(true)` after setting `$scope.message` to 21+ chars

### Why use `ng-if` for the uppercase output instead of `ng-show`?

`ng-show` keeps the element in the DOM and toggles `display:none`. `ng-if` removes the element entirely.

For the uppercase output, `ng-if` is correct because:
- There's nothing to "hide" — an empty output section has no state worth preserving
- Two `ng-if` blocks for mutually exclusive states is cleaner than one `ng-show`
- No animation or transition is needed on this element — the key benefit of `ng-show` (CSS transitions work on display change) doesn't apply here

---

## 6. Deep Dive — `ng-model` Internals

### The NgModelController

`ng-model` is a directive that creates an instance of `NgModelController`. This controller is the brains of form binding and provides:

```
NgModelController
    ├── $viewValue    — the raw value as seen in the view (what the user typed)
    ├── $modelValue   — the value after parsing/validation (what's on $scope)
    ├── $parsers[]    — pipeline: view → model transformations
    ├── $formatters[] — pipeline: model → view transformations
    ├── $validators   — validation functions
    ├── $dirty        — true if the user has interacted
    ├── $pristine     — true if untouched
    ├── $valid        — true if all validators pass
    └── $invalid      — opposite of $valid
```

**The data flow:**

```
User types in input
        ↓
$viewValue updated (raw string)
        ↓
$parsers pipeline runs (e.g., convert string to number for type="number")
        ↓
$validators run (check if value is valid)
        ↓
If valid: $modelValue updated → $scope.property updated
If invalid: $modelValue = undefined → $scope.property = undefined
```

**The reverse flow (programmatic model change):**
```
$scope.message = 'hello'  (set in controller)
        ↓
ng-model's $watch detects change
        ↓
$formatters pipeline runs (e.g., format number for display)
        ↓
$viewValue updated
        ↓
element.value = $viewValue
```

### Why `$scope.$apply()` exists

Native browser events (click, keyup, etc.) execute outside Angular's context. Angular's digest cycle does not run automatically when they fire.

`$scope.$apply()` is the bridge:
```javascript
// Inside Angular's context (e.g., ng-click): automatic
// Outside Angular's context (e.g., setTimeout): need $apply

setTimeout(function() {
  // ❌ BAD — scope updated but UI won't reflect it
  $scope.message = 'updated';

  // ✅ GOOD — tells Angular to run digest cycle
  $scope.$apply(function() {
    $scope.message = 'updated';
  });
}, 1000);
```

`ng-model` handles `$scope.$apply()` automatically for DOM events — this is why typing in an `ng-model` input "just works."

---

## 7. Vocabulary

| Term | Definition |
|------|-----------|
| **ng-model** | Directive creating two-way binding between input and $scope |
| **Two-Way Binding** | Automatic synchronization between model and view in both directions |
| **NgModelController** | The JavaScript object managing a single form control's state |
| **$viewValue** | The raw value as the user sees it in the DOM |
| **$modelValue** | The parsed/validated value stored on $scope |
| **$parsers** | Pipeline of functions converting view value to model value |
| **$formatters** | Pipeline of functions converting model value to view value |
| **$apply** | Method that triggers a digest cycle from outside Angular's context |
| **ng-class** | Directive that conditionally applies CSS classes based on expressions |
| **Filter** | A pure function that transforms data for display without mutating it |
| **Uppercase Filter** | Built-in filter that converts strings to uppercase |
| **ng-if** | Directive that adds/removes elements from the DOM based on a condition |
| **ng-show** | Directive that toggles display:none based on a condition |
| **Watcher** | An entry in Angular's watch list that triggers listener when value changes |
| **Dirty Checking** | Comparing new value to last known value to detect changes |
| **$dirty** | NgModelController property: true if user has interacted with the field |
| **$pristine** | NgModelController property: true if field has never been touched |
| **Debounce** | Delaying model update until user stops typing — via ng-model-options |
| **Magic Number** | A raw number in code with no explanation — bad practice, use named constants |

---

## 8. Interview Section

### 10 Interview Questions

1. **What is the difference between `ng-model` and `ng-bind`?**
   > `ng-bind` is one-way: scope → view only. `ng-model` is two-way: scope ↔ view. `ng-bind` cannot read user input; `ng-model` can. `ng-bind` is like `{{ }}` but without the flash of uncompiled content.

2. **What is the "dot rule" in ng-model?**
   > Always use object properties (`ng-model="form.name"`) instead of primitives (`ng-model="name"`). Child scopes (created by `ng-if`, `ng-repeat`) inherit via prototype chain. Assigning to a primitive on a child scope creates a new property hiding the parent's — two-way binding breaks. Using an object reference avoids this because JavaScript object references are shared, not copied.

3. **How does `ng-model` know when to trigger a digest cycle?**
   > `ng-model`'s link function attaches event listeners to the DOM element. For text inputs, it listens to `input`, `change`, `paste`. When any fires, it reads the new value and calls `$scope.$apply()` to trigger a digest cycle.

4. **What is `ng-class` and how does its object syntax work?**
   > `ng-class` accepts an object where keys are CSS class names and values are boolean expressions. On each digest cycle, Angular evaluates all values and adds the class if true, removes if false. Multiple classes can be toggled independently.

5. **What is the difference between `ng-if` and `ng-show`?**
   > `ng-if` physically removes/re-adds the element from the DOM. `ng-show` toggles `display:none`. `ng-if` is cheaper when elements have complex child watchers (no watchers on removed elements). `ng-show` is better when you need CSS transitions or fast toggle (no DOM insertion cost).

6. **Can you explain how Angular filters work internally?**
   > Filters are registered with the `$filter` service as pure functions. When `{{ value | uppercase }}` is compiled, `$parse` detects the `|` operator and wraps the expression: `$filter('uppercase')(value)`. The filter function runs on every digest cycle when the expression is re-evaluated.

7. **What is `'use strict'` and why is it in the JS file?**
   > `'use strict'` is an ES5 directive that enables strict mode. It throws errors for undeclared variables, prevents `this` from being `window` in functions, and catches other silent bugs. It is mandatory in professional code and in any Angular codebase going through code review.

8. **Why use array annotation `['$scope', function($scope){}]` instead of `function($scope){}`?**
   > Minifiers rename function parameters to single characters. Angular's DI system uses parameter names to resolve dependencies — after minification, `$scope` becomes `a`, which Angular cannot resolve. Array annotation is minification-safe because it uses strings, not parameter names.

9. **What happens to `ng-model` binding when the user types faster than a digest cycle can run?**
   > Angular coalesces multiple rapid digest triggers. When `$scope.$apply()` is called while a digest is already running, Angular queues it and processes after the current cycle. The binding always reflects the final state — intermediate states may be skipped visually, which is actually desirable for performance.

10. **What is the performance cost of a watcher?**
    > Each watcher runs on every digest cycle. The cost is: function call overhead × number of watchers. A typical app has 2,000-3,000 watchers before performance degrades noticeably. Each `ng-model` adds ~3 watchers; each `{{ }}` adds 1; each `ng-class` with N classes adds N. Profiling watchers with `angular-performance-monitor` or Batarang is standard practice.

### 10 Viva Questions

1. What does "two-way binding" mean in AngularJS?
2. What event does ng-model listen to on text inputs?
3. Why is `ng-class` better than manually calling `classList.add()` in a controller?
4. How do you apply two different classes conditionally with `ng-class`?
5. Name three built-in AngularJS filters.
6. What is a pure function? Are filters pure functions?
7. What is `NgModelController` and what does `$dirty` mean?
8. Why must you call `$scope.$apply()` when updating scope from a `setTimeout`?
9. What is the difference between `ng-if` and `ng-show`?
10. What does the `::` prefix do in `{{ ::value }}`?

### 5 Practical Questions

1. Make the progress bar **animate smoothly** when characters are typed — which CSS property controls this?
2. Add a second `CHARACTER_LIMIT` of 50 and show a second counter with a different color warning at 80% capacity.
3. Use `ng-model-options="{ debounce: 500 }"` on the textarea — what changes in behavior?
4. Remove the array annotation from the controller — break it with minification by renaming `$scope` to `s` manually. What happens?
5. Add a filter that shows the text reversed (you'll need a custom filter — research `angular.module().filter()`).

### 5 Debugging Scenarios

**Scenario 1:** Typing in the textarea doesn't update `{{ message }}`.
> **Cause:** `ng-model` is on a different element than what has the `ng-controller` directive, or they are in different scope trees.
> **Fix:** Ensure `ng-controller` wraps the textarea element.

**Scenario 2:** `ng-class` adds the class but the CSS doesn't apply.
> **Cause:** The CSS class name in the JS object key and the CSS rule selector don't match exactly.
> **Fix:** `{ 'over-limit': isOverLimit() }` must have a CSS rule `.over-limit { ... }` with exact spelling.

**Scenario 3:** `{{ message | uppercase }}` shows the raw `message` without uppercase.
> **Cause:** Typo in filter name (`| Uppercase` or `| upper_case`) — filter names are case-sensitive.
> **Fix:** Use exactly `| uppercase` (all lowercase).

**Scenario 4:** After setting `$scope.message = ''` in a button click, the textarea doesn't clear.
> **Cause:** Rarely — if the button is inside a child scope (e.g., inside `ng-if`) and `message` is a primitive, the child scope's `message` was written, not the parent's.
> **Fix:** Use `$scope.form.message = ''` with object notation.

**Scenario 5:** `ng-show` flickers when the condition changes rapidly.
> **Cause:** No CSS transition on the element — show/hide is instant (display:none toggle).
> **Fix:** Add `transition: opacity 0.2s` and use `opacity: 0/1` instead of relying solely on `ng-show`. Or use Angular's built-in animation module `ngAnimate`.

---

## 9. Common Mistakes

| Mistake | Consequence | Fix |
|---------|-------------|-----|
| `ng-model="name"` (primitive) in child scope | Binding breaks in ng-if/ng-repeat | Use `ng-model="form.name"` always |
| Forgetting array annotation | App breaks after minification | Always use `['$scope', fn]` syntax |
| `ng-class="myClass"` (string instead of expression) | Literally applies class named "myClass" | Use object: `ng-class="{ 'myClass': condition }"` |
| Mutating data inside a filter | Side effects on every digest | Filters must be pure — never mutate input |
| Heavy computation in `ng-class` expression | Performance degradation | Extract to a function; cache result if possible |

---

## 10. Real Project Usage

| Feature | Real-World Application |
|---------|----------------------|
| `ng-model` | Login forms, search bars, profile editors in every AngularJS app |
| Two-way binding | Any form that auto-saves (Google Docs style), live preview editors |
| `ng-class` | Form validation states in banking UIs, status indicators in dashboards |
| Character counter | Twitter-style comment boxes, SMS character limits, form validation |
| Uppercase filter | Display formatting in reports — financial symbols, contract text |

**Industry example:** LinkedIn's early mobile web app used AngularJS with `ng-model` for their connection request messages — the character counter pattern is still used on modern social platforms today.

---

## 11. Assignment Mapping

| Requirement | Implementation |
|------------|----------------|
| Text box using ng-model | `index.html` line: `ng-model="message"` on textarea |
| Show live text with `{{ }}` | `index.html`: live-preview span with `{{ message }}` |
| Display character count `{{ message.length }}` | `index.html`: char-count span `{{ message.length }} / {{ CHARACTER_LIMIT }}` |
| Style counter red when length > 20 | `app.js`: `isOverLimit()` + `index.html`: `ng-class="{ 'over-limit': isOverLimit() }"` |
| Bonus: ALL CAPS with uppercase filter | `index.html`: `{{ secondaryMessage | uppercase }}` in the uppercase panel |

---

## 12. Revision Notes

### One-Page Summary
```
ng-model       → Two-way binding: input ↔ $scope
$scope.$apply  → Bridge: native events → digest cycle
ng-class       → { 'class': boolExpr } — adds/removes CSS classes
ng-if          → Removes element from DOM when false
ng-show        → Hides element with display:none when false
filter (pipe)  → {{ value | uppercase }} — transforms display, not data
Array DI       → ['$scope', fn] — safe after minification
'use strict'   → ES5 strict mode — catches common bugs
Dot rule       → Always ng-model="obj.prop" not ng-model="prop"
```

### Memory Tricks
- **ng-model** = "nail in the wall both ways" — changes go both directions
- **Dot rule** = "no dot, no binding" (in child scopes)
- **ng-if vs ng-show** = "if = gone, show = hidden"

### Key Takeaways
1. `ng-model` creates **two-way binding** — the model and view stay synchronized automatically.
2. The **dot rule** is the #1 AngularJS gotcha — always use `form.field` not just `field`.
3. `ng-class` takes an object: `{ 'className': condition }` — cleanest way to conditionally style elements.
4. Filters are pure display transformations — they never change the underlying `$scope` data.
5. **Array annotation** (`['$scope', fn]`) is non-negotiable for production code that will be minified.
