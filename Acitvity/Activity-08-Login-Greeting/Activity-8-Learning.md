# Activity 8 — Learning Guide
## Login Greeting · Controllers · $scope · ng-show · Scope Inheritance · Nested Controllers

---

## 1. Goal

### Problem Being Solved

Activity 7 showed AngularJS without a controller. This activity shows what controllers *add*: a named JavaScript context with testable functions, proper encapsulation, and the ability to nest controllers creating a **scope hierarchy**.

The login greeting app introduces the most important AngularJS concept after binding: **scope inheritance**. Understanding how parent and child scopes relate through JavaScript's prototype chain is essential for building any non-trivial AngularJS application.

---

## 2. Concepts Learned

### Controllers and `$scope`

**Definition:** A controller is a JavaScript constructor function attached to a DOM element via `ng-controller`. Angular instantiates it and passes a `$scope` object — the model — that mediates between the controller and the view.

**Syntax:**
```javascript
angular.module('loginApp', [])
  .controller('LoginCtrl', ['$scope', function ($scope) {
    $scope.name    = '';
    $scope.subject = '';

    $scope.isReady = function () {
      return $scope.name.trim().length > 0 && $scope.subject.trim().length > 0;
    };
  }]);
```

```html
<div ng-controller="LoginCtrl">
  <input ng-model="name" />
  <p ng-show="isReady()">Hello, {{ name }}!</p>
</div>
```

**What the controller does:**
1. Declares initial model values (`name`, `subject`)
2. Defines behavior (functions) available to the view
3. Does NOT touch the DOM directly — all DOM interaction goes through `$scope` bindings

**What a controller should NOT do:**
- Select DOM elements: `document.querySelector(...)` — use directives instead
- Make direct HTTP calls without a service — use `$http` or a custom service
- Contain presentation logic better expressed in the template (toggle classes, show/hide elements)

**The $scope object:**

`$scope` is not AngularJS magic — it's a plain JavaScript object that Angular creates and passes to your controller. Any property you add to it becomes accessible in the template:

```javascript
$scope.greeting = 'Hello';    // accessible as {{ greeting }}
$scope.doSomething = fn;      // accessible as ng-click="doSomething()"
```

**Interview explanation:**
> "A controller in AngularJS is a constructor function that receives a `$scope` object — the model — as a dependency. You attach data and functions to `$scope`; the template binds to them. The controller acts as the presenter in AngularJS's MVW (Model-View-Whatever) architecture — it doesn't know about the DOM and doesn't manipulate it directly."

---

### `ng-show` (Directive)

**Definition:** Shows or hides an element by toggling `display:none` based on a boolean expression.

**Syntax:**
```html
<div ng-show="isReady()">Shown when isReady() returns true</div>
<div ng-show="user.loggedIn">Profile panel</div>
<div ng-show="!isLoading">Content (hidden while loading)</div>
```

**Internal working:**
`ng-show` registers a `$watch` on its expression. On each digest:
- If truthy → removes `display: none` (CSS class `ng-hide` is removed)
- If falsy → adds `display: none` (class `ng-hide` is added)

Angular uses a CSS class `ng-hide: { display: none !important; }` rather than inline styles — this preserves other display values (flex, grid) when the element becomes visible.

**ng-show vs ng-if (full comparison):**

| Aspect | ng-show | ng-if |
|--------|---------|-------|
| DOM | Element stays in DOM | Element removed/re-added |
| Watchers | Watchers remain active | Watchers destroyed on hide |
| Performance | Worse if element has many watchers | Better for rarely-shown elements |
| CSS transitions | Works with ngAnimate | Works with ngAnimate |
| Form state | Input values preserved | Input values reset |
| First render | Element in DOM immediately | Element not in DOM until condition true |
| Use case | Frequent toggle, animated visibility | Conditional rendering, one-time display |

**Our choice for the greeting:**
```html
<div class="greeting-card" ng-show="isReady()">
```

`ng-show` is appropriate here because:
- The greeting has an entrance animation (fadein) — needs element in DOM
- The greeting toggles as user types — frequent toggle
- We don't need to destroy/recreate the element

**The `isReady()` function:**
```javascript
$scope.isReady = function () {
  return $scope.name.trim().length > 0 && $scope.subject.trim().length > 0;
};
```

Both conditions must be true (AND logic). `.trim()` ensures whitespace-only doesn't count as "filled."

Why extract to a function rather than inline `ng-show="name.trim().length > 0 && subject.trim().length > 0"`?

The function:
- Has a clear name communicating intent
- Is testable: `expect($scope.isReady()).toBe(false)` on empty inputs
- Is reusable — if a button also needs to be disabled: `ng-disabled="!isReady()"`
- Keeps the template clean

---

### Scope Inheritance — The Core Concept

**The prototype chain in JavaScript:**
```javascript
var parent = { x: 10 };
var child  = Object.create(parent);
// child inherits x from parent:
console.log(child.x);    // 10
// child can add own properties:
child.y = 20;
console.log(parent.y);   // undefined — parent doesn't see child's properties
```

**AngularJS scope inheritance works identically:**
```javascript
var parentScope = $rootScope.$new();
parentScope.name = 'Aryan';

var childScope  = parentScope.$new();
// Child inherits name from parent:
console.log(childScope.name);    // 'Aryan'
// Parent does not see child's own properties:
childScope.badge = 'Admin';
console.log(parentScope.badge);  // undefined
```

**In our application:**
```
$rootScope
    └── LoginCtrl scope (parent)
          ├── name = ''
          ├── subject = ''
          ├── isReady()
          └── BadgeCtrl scope (child)
                ├── badgeColor()
                └── (inherits name, subject, isReady from parent)
```

When `BadgeCtrl`'s template reads `{{ name }}`:
1. Angular checks `BadgeCtrl`'s own scope — not found
2. Walks up prototype chain to `LoginCtrl`'s scope — found: `'Aryan'`
3. Uses that value

**The dot rule (revisited):**
Reading from parent: always works (prototype chain lookup).
Writing to parent primitive: creates a shadow on the child:
```javascript
// In BadgeCtrl:
$scope.name = 'New Name';  // Creates OWN property on child scope
// loginCtrl's $scope.name is unchanged!
```

Writing to parent object property: works correctly:
```javascript
// In BadgeCtrl:
$scope.form.name = 'New Name';  // $scope.form is found on parent scope
// form.name IS updated on parent because form object reference is shared
```

**This is the dot rule:**
> Always use object properties in ng-model when sharing state between parent and child scopes.

---

### Nested Controllers (`BadgeCtrl`)

```html
<div ng-controller="LoginCtrl">
  ...
  <div ng-controller="BadgeCtrl">
    <!-- BadgeCtrl's scope inherits from LoginCtrl's scope -->
    {{ name }}  <!-- reads from parent scope -->
  </div>
</div>
```

**Why nest controllers?**

Option A — Single controller:
```javascript
.controller('LoginCtrl', ['$scope', function($scope) {
  $scope.name = '';
  $scope.isReady = function() {...};
  $scope.badgeColor = function() {...};  // mixed concerns
}]);
```

Option B — Nested controllers (our approach):
```javascript
.controller('LoginCtrl', ['$scope', function($scope) {
  $scope.name = '';
  $scope.isReady = function() {...};
}])
.controller('BadgeCtrl', ['$scope', function($scope) {
  $scope.badgeColor = function() {...};  // badge-specific logic
}]);
```

Option B wins because:
- **Separation of concerns**: LoginCtrl handles authentication state; BadgeCtrl handles badge display
- **Reusability**: BadgeCtrl could be used inside different parent controllers
- **Scope**: BadgeCtrl doesn't pollute LoginCtrl's scope with badge-specific functions

**The BadgeCtrl comment:**
```javascript
/*
 * $scope here is a child of LoginCtrl's scope via prototypal inheritance.
 * `name` is accessible because AngularJS walks up the prototype chain.
 * No explicit injection needed — this is scope inheritance in action.
 */
```

This is a legitimate, senior-level comment — it explains non-obvious behavior (prototype chain scope access) that a developer unfamiliar with AngularJS scope mechanics would find confusing.

---

### The `uppercase` Filter on Greeting

```html
<div class="greeting-text">Welcome, {{ name | uppercase }}! 👋</div>
```

Classic use: display name in uppercase without changing the bound `name` value. The input still shows "Aryan Fernandes" (lowercase as typed); the greeting shows "ARYAN FERNANDES" (display only).

---

## 3. Code Walkthrough

### Module and Controllers

```javascript
angular
  .module('loginApp', [])
  .controller('LoginCtrl', ['$scope', function ($scope) { ... }])
  .controller('BadgeCtrl',  ['$scope', function ($scope) { ... }]);
```

Two controllers are registered on the same module.

**The `isReady` function:**
```javascript
$scope.isReady = function () {
  return $scope.name.trim().length > 0 && $scope.subject.trim().length > 0;
};
```

`&&` short-circuits — if `name.trim().length > 0` is false, `subject` is not evaluated. This is fine; both must be true.

**The `BadgeCtrl` comment (the exception rule):**
```javascript
/*
 * $scope here is a child of LoginCtrl's scope via prototypal inheritance.
 * `name` is accessible because AngularJS walks up the prototype chain.
 * No explicit injection needed — this is scope inheritance in action.
 */
```

This comment exists because:
- A reader might wonder "why doesn't BadgeCtrl inject LoginCtrl?" — the comment preempts that
- The behavior (prototype chain access) is a non-obvious Angular mechanic
- It documents the *engineering mechanism* behind the design

**The `badgeColor` function:**
```javascript
$scope.badgeColor = function () {
  if (!$scope.name) return 'default';
  var initial = $scope.name.trim().charAt(0).toLowerCase();
  var palette  = { a: 'violet', b: 'blue', c: 'cyan', d: 'green' };
  return palette[initial] || 'accent';
};
```

This reads `$scope.name` — which, from BadgeCtrl's perspective, is inherited from the parent scope. The function demonstrates scope inheritance through behavior, not just display.

### `index.html` — Key Sections

**The input fields:**
```html
<input type="text" ng-model="name" ... />
<input type="text" ng-model="subject" ... />
```

Both bound to LoginCtrl's scope. When name changes, every reference to `name` in the template (and in BadgeCtrl's child scope via inheritance) updates.

**The conditional greeting:**
```html
<div class="greeting-card" ng-show="isReady()">
  <div class="greeting-text">Welcome, {{ name | uppercase }}! 👋</div>
  <div class="greeting-subject">
    Great choice studying <strong>{{ subject }}</strong> — keep it up.
  </div>
</div>
```

`ng-show="isReady()"` — `isReady` is on LoginCtrl's scope, and this div is inside `ng-controller="LoginCtrl"` so it's in scope. The animation `fadeIn` triggers when `ng-show` changes `display` from `none` to `block`.

**The nested BadgeCtrl section:**
```html
<div class="badge-panel" ng-controller="BadgeCtrl">
  ...
  <div class="badge-name">
    {{ name.trim() ? (name | uppercase) : 'Waiting for name…' }}
  </div>
  
  <div class="scope-note">
    <span class="dot"></span> scope.$parent.name === "{{ name }}"
  </div>
</div>
```

- `{{ name }}` reads from parent scope via inheritance — automatically updates when LoginCtrl's `name` changes
- `scope.$parent.name` is displayed literally using `{{ name }}` — making the inheritance relationship visible to the learner

**The ternary in BadgeCtrl's template:**
```html
{{ name.trim() ? (name | uppercase) : 'Waiting for name…' }}
```

`name` is inherited from parent. The ternary shows either the uppercase name or a placeholder. The `| uppercase` filter is inside parentheses to ensure it applies to `name`, not the result of the ternary.

---

## 4. Flow Diagram

```
App bootstraps → 'loginApp' module found
         │
         ▼
$compile processes the DOM
   Finds ng-controller="LoginCtrl" on outer div
     Creates LoginCtrl scope (child of $rootScope)
     Instantiates LoginCtrl with the new scope as $scope
     LoginCtrl runs: sets name='', subject='', isReady fn
         │
   Inside LoginCtrl's DOM, finds ng-controller="BadgeCtrl"
     Creates BadgeCtrl scope (child of LoginCtrl scope)
     Instantiates BadgeCtrl with the new scope as $scope
     BadgeCtrl runs: sets badgeColor fn
         │
         ▼
Initial render:
   isReady() → false → greeting-card has display:none
   badge shows: 'Waiting for name…' (name is '' → falsy)
         │
User types "Aryan" in name input
         │
         ▼
ng-model: LoginCtrl.$scope.name = 'Aryan'
$digest runs
   isReady() → name present, subject empty → false → greeting still hidden
   BadgeCtrl template re-evaluates {{ name }}:
     Check BadgeCtrl scope: no own 'name' property
     Walk up prototype chain → LoginCtrl scope: name = 'Aryan'
     Returns 'Aryan'
   badge-name: 'ARYAN'  (uppercase filter applied)
   scope-note: 'scope.$parent.name === "Aryan"' displayed
         │
User types "AngularJS" in subject input
         │
         ▼
ng-model: LoginCtrl.$scope.subject = 'AngularJS'
$digest runs
   isReady() → both fields filled → true
   ng-show: greeting-card display:none removed → element becomes visible
   CSS animation fadeIn plays → greeting card fades in
   greeting shows: "Welcome, ARYAN! 👋"
   subject shows: "Great choice studying AngularJS — keep it up."
```

---

## 5. Engineering Decisions

### Why `ng-show` Not `ng-if` for the Greeting

We used `ng-show` for this activity. Both work in modern browsers. The nuance is documented here so you know the difference.

### Why BadgeCtrl Instead of Moving Logic to LoginCtrl

The badge could be handled in LoginCtrl. `BadgeCtrl` is introduced specifically to **demonstrate scope inheritance** — that's its pedagogical purpose. In a real app of this size, a single controller would be fine.

The engineering lesson: when you have a reusable component (a badge that might appear in multiple places), a dedicated controller makes sense. For this one-use case, it's intentional over-engineering in service of teaching.

### The `scope.$parent.name` Display

```html
scope.$parent.name === "{{ name }}"
```

This is a teaching device — it shows in the live UI how the scope chain works. `{{ name }}` in BadgeCtrl's template reads from the parent via inheritance. Showing `scope.$parent.name ===` explicitly connects the abstract concept to visible behavior.

In production code, you'd never display debug information like this. Here it's intentional and serves the learning objective.

---

## 6. Deep Dive — AngularJS Scope Hierarchy

### Scope Tree

```
$rootScope
    │
    ├── (ng-repeat child scopes)
    ├── (ng-if child scopes)
    └── LoginCtrl scope
          │
          ├── name = ''
          ├── subject = ''
          ├── isReady()
          │
          └── BadgeCtrl scope
                ├── badgeColor()
                └── (name, subject, isReady via prototype chain)
```

**How `$scope.$new()` creates the hierarchy:**
```javascript
// Internally, when Angular processes ng-controller:
var parentScope = existingScope;        // current scope at this DOM level
var childScope  = parentScope.$new();   // creates child: Object.create(parentScope)
// Instantiate the controller with childScope as $scope
new LoginCtrl(childScope);
```

**`$scope.$parent`:**
Every scope has a `$parent` reference to its parent scope:
```javascript
LoginCtrl.scope.$parent === $rootScope   // true
BadgeCtrl.scope.$parent === LoginCtrl.scope  // true
```

**`$scope.$root`:**
Always points to `$rootScope`:
```javascript
BadgeCtrl.scope.$root === $rootScope   // true
LoginCtrl.scope.$root === $rootScope   // true
```

**Communication patterns between scopes:**

1. **Child reads parent data** (our approach): Prototype chain inheritance — just read `$scope.parentProperty`.

2. **Child calls parent method**: `$scope.isReady()` in BadgeCtrl works because `isReady` is found on the parent scope via prototype chain.

3. **Child communicates with parent** via events:
   ```javascript
   // Child emits up:
   $scope.$emit('badgeClicked', data);

   // Parent listens:
   $scope.$on('badgeClicked', function(event, data) { ... });
   ```

4. **Parent communicates with child** via events:
   ```javascript
   // Parent broadcasts down:
   $scope.$broadcast('resetBadge');

   // Child listens:
   $scope.$on('resetBadge', function() { ... });
   ```

5. **Shared service** (preferred for complex communication):
   ```javascript
   // Both controllers inject the same service — shared state
   .controller('LoginCtrl', ['$scope', 'UserService', function(...)])
   .controller('BadgeCtrl',  ['$scope', 'UserService', function(...)])
   ```

---

## 7. Vocabulary

| Term | Definition |
|------|-----------|
| **Controller** | Constructor function defining model data and behavior for a DOM region |
| **$scope** | Plain JavaScript object — the model glue between controller and view |
| **ng-controller** | Directive: instantiates a controller and creates its scope boundary |
| **ng-show** | Directive: toggles display:none based on expression — element stays in DOM |
| **Scope inheritance** | Child scopes inherit parent scope properties via JavaScript prototype chain |
| **$scope.$new()** | Creates a child scope: `Object.create(parentScope)` |
| **$scope.$parent** | Reference to the parent scope object |
| **$scope.$root** | Reference to $rootScope — the top of the scope tree |
| **Prototype chain** | JavaScript mechanism: property lookup walks up object chain until found |
| **Shadow property** | A child scope property with same name as parent's — hides parent's value |
| **Dot rule** | Always use object properties in ng-model to avoid primitive shadowing |
| **$emit** | Sends an event UP the scope hierarchy |
| **$broadcast** | Sends an event DOWN the scope hierarchy |
| **$on** | Listens for a scope event |
| **MVW** | Model-View-Whatever — AngularJS's flexible variant of MVC |
| **Presenter** | The role of a controller in Angular: prepares model for view, handles view events |
| **isReady()** | Boolean function on scope — used in both ng-show and potentially ng-disabled |
| **Deep scope search** | Prototype chain lookup — Angular traverses up to $rootScope if needed |
| **Scope boundary** | ng-controller creates a new scope; template elements inside it use that scope |
| **Fluent API** | Chaining methods on the return value of the previous call |

---

## 8. Interview Section

### 10 Interview Questions

1. **What is $scope in AngularJS?**
   > `$scope` is a plain JavaScript object created by AngularJS for each controller. It serves as the "glue" between the controller and the view. Data and functions placed on `$scope` are accessible in the HTML template via bindings. `$scope` also has built-in methods: `$watch`, `$apply`, `$emit`, `$broadcast`, `$on`, `$new`, `$destroy`.

2. **How does AngularJS scope inheritance work?**
   > Child scopes are created using `$scope.$new()`, which uses `Object.create(parentScope)`. This means child scopes inherit all properties from parent scopes via JavaScript's prototype chain. Reading a property walks up the chain if not found locally. Writing to a primitive property creates a new own property on the child scope (shadowing the parent), which is the source of the "dot rule" bug.

3. **What is `ng-show` and how does it work internally?**
   > `ng-show` adds the CSS class `ng-hide` (which has `display: none !important`) when its expression is falsy, and removes it when truthy. Unlike `ng-if`, it never removes the element from the DOM — only toggles visibility. This preserves form state, child scope watchers, and enables CSS transition animations.

4. **Why does BadgeCtrl have access to `name` without explicitly receiving it?**
   > BadgeCtrl's `$scope` is a child of LoginCtrl's `$scope` via prototype chain (because BadgeCtrl's element is DOM-nested inside LoginCtrl's element). JavaScript's prototype chain lookup finds `name` on the parent scope when it's not on the child scope. No explicit communication is needed — this is scope inheritance.

5. **What is the difference between `$scope.$emit` and `$scope.$broadcast`?**
   > `$emit` sends an event upward through the scope hierarchy — only parent scopes receive it. `$broadcast` sends an event downward — all child scopes receive it. Both travel through the scope tree, not the DOM tree. Events are caught using `$scope.$on('eventName', handler)`.

6. **When would you use a shared service instead of scope inheritance for data sharing?**
   > Scope inheritance requires a parent-child DOM relationship. Sibling controllers (at the same DOM level) cannot share data via scope inheritance. For sibling communication, or for data that persists across route changes, use a shared service (factory/service) that both controllers inject.

7. **What is the "dot rule" and how does it prevent binding bugs?**
   > When `ng-model` writes to a primitive property (`name`), it creates an own property on the current scope — in a child scope (ng-repeat, ng-if, nested controller), this shadows the parent's `name`, breaking the binding. Using `form.name` (object property) avoids this because `form` is resolved via the chain and the property is set on the parent's `form` object.

8. **Can you have two controllers on the same element?**
   > No — only one controller can be active on a given element via `ng-controller`. If you need multiple behaviors, use a single controller or use directives (which can be layered on the same element). Multiple `ng-controller` attributes on the same element is a compilation error.

9. **What is the role of a controller in AngularJS's MVW pattern?**
   > The controller acts as the Presenter/Controller in MVW. Its responsibilities: (1) Initialize model data on `$scope`; (2) Define functions that respond to user interactions; (3) Call services to fetch/persist data; (4) Prepare data for display (formatting, filtering). It does NOT manipulate the DOM directly — that's done declaratively via directives and bindings.

10. **What happens to a child scope when `ng-if` becomes false?**
    > The child scope is destroyed: `childScope.$destroy()` is called, which: removes all watchers registered on that scope, removes all event listeners (`$on`), severs the scope from the parent scope chain (removes from `$$childHead`/`$$nextSibling` linked list), and triggers `$destroy` event listeners. The scope object is garbage collected when no more references exist.

### 10 Viva Questions

1. What is the difference between $scope and $rootScope?
2. How does `ng-controller` create a scope boundary?
3. What is Object.create() and how does Angular use it?
4. What is `$scope.$parent`?
5. What events does `$scope.$emit` traverse?
6. Why does `ng-show` preserve form input values while `ng-if` doesn't?
7. What does `$scope.$destroy()` do?
8. Can BadgeCtrl write to LoginCtrl's `name` property? What happens if it does?
9. What is the `isReady()` function checking?
10. What is the fluent API pattern?

### 5 Practical Questions

1. Add a third controller `AvatarCtrl` nested inside `BadgeCtrl`. Can it read `name`? Test it.
2. Make `BadgeCtrl` write to a primitive `badge` variable on its own scope. Then try to display `badge` from `LoginCtrl`'s template — what happens?
3. Add a `$scope.$on('nameReset', ...)` in `BadgeCtrl` and a button in `LoginCtrl` that emits `$emit` vs `$broadcast` — which one reaches BadgeCtrl?
4. Remove `ng-controller="BadgeCtrl"` — does the badge still show `name`? Why?
5. Add `ng-disabled="!isReady()"` to the submit button in `LoginCtrl`. Does `isReady` need to be declared on `BadgeCtrl`? Why not?

### 5 Debugging Scenarios

**Scenario 1:** The greeting doesn't appear even after filling both fields.
> **Cause:** `isReady()` is called but `$scope.name` vs template `name` mismatch — if `ng-model` is outside `ng-controller="LoginCtrl"`, it writes to a different scope.
> **Fix:** Ensure all inputs are inside the `ng-controller="LoginCtrl"` div.

**Scenario 2:** `{{ name }}` in BadgeCtrl shows as blank even though LoginCtrl's name is filled.
> **Cause:** BadgeCtrl is declared at the same DOM level as LoginCtrl, not nested inside it — no parent-child scope relationship.
> **Fix:** Nest the BadgeCtrl div *inside* the LoginCtrl div in the HTML.

**Scenario 3:** Typing in BadgeCtrl's scope creates a separate `name` property, breaking two-way binding.
> **Cause:** If BadgeCtrl had `ng-model="name"` input — writing creates a shadow property on the child scope.
> **Fix:** Use `ng-model="form.name"` with a shared form object on the parent scope.

**Scenario 4:** `ng-show="isReady()"` doesn't hide the greeting on empty fields.
> **Cause:** `isReady()` returns `true` erroneously — check that `.trim()` is applied and that `length > 0` is the condition (not `length >= 0`).
> **Fix:** `name.trim().length > 0` (strictly greater than zero).

**Scenario 5:** The fadeIn animation plays on page load (briefly flashes).
> **Cause:** `ng-show` keeps the element in DOM but with `display:none`. CSS animation can briefly fire on initial render before Angular applies `ng-hide`. 
> **Fix:** Add `ng-if` as a wrapper — element only appears after condition is first true. Or use `opacity: 0` with animation that starts with opacity 0 — the element is invisible before animation begins.

---

## 9. Common Mistakes

| Mistake | Consequence | Fix |
|---------|-------------|-----|
| ng-controller on sibling elements expecting scope sharing | Child scopes of $rootScope don't share | Nest one inside the other, or use shared service |
| Writing to primitive in child scope | Shadows parent property — breaks two-way binding | Use dot notation (object property) |
| Using ng-model outside ng-controller DOM boundary | Binds to $rootScope — unintended global state | Ensure ng-model inputs are inside the correct controller boundary |
| isReady() without .trim() | Spaces count as "filled" | Always .trim() before length check |
| Expecting $emit to reach sibling or child scopes | $emit goes UP only | Use $broadcast for downward, shared service for siblings |

---

## 10. Real Project Usage

| Pattern | Application |
|---------|------------|
| Nested controllers | Component hierarchies in complex UIs — page controller + sidebar controller + modal controller |
| Scope inheritance | Reading user data from parent (auth controller) in child (feature controllers) |
| ng-show for conditional UI | Login/logout state, loading states, permission-based UI sections |
| isReady() pattern | Form submit button enabling, wizard step progression, checkout flow |
| $emit/$broadcast | Parent-child communication in large AngularJS applications, modal dialogs communicating back to parent |

**Industry example:** Enterprise AngularJS applications (ERP systems, CRM dashboards) extensively use nested controllers for their hierarchical UI: a top-level `AppCtrl` holds user session data, `DashboardCtrl` inherits it for page-level features, and `WidgetCtrl` instances inherit for individual components. The scope inheritance chain mirrors the component hierarchy.

---

## 11. Assignment Mapping

| Requirement | Implementation |
|------------|----------------|
| Module 'loginApp' + LoginCtrl | `app.js` — `angular.module('loginApp', []).controller('LoginCtrl', ...)` |
| ng-model for name and favourite subject | `index.html` — two field-input elements with ng-model |
| isReady() returns true when both fields filled | `app.js` — `isReady()` with `.trim().length > 0 &&` check |
| ng-show="isReady()" greeting card | `index.html` — greeting-card div with `ng-show="isReady()"` |
| Child div ng-controller="BadgeCtrl" | `index.html` — badge-panel div with `ng-controller="BadgeCtrl"` |
| BadgeCtrl displays inherited name in badge | `index.html` — badge-name: `{{ name | uppercase }}` reads from parent scope |
| Bonus: uppercase filter on greeting | `index.html` — `{{ name | uppercase }}` in greeting-text |

---

## 12. Revision Notes

### One-Page Summary
```
Controller  → constructor fn receiving $scope — defines model + behavior
$scope      → JS object mediating view and controller — what you put here is in the template
ng-controller → creates scope boundary, instantiates controller
ng-show     → display:none toggle — element stays in DOM
ng-if       → removes element from DOM
Scope inheritance → child scope = Object.create(parent) — reads parent properties
Dot rule    → form.name not name — prevents shadowing in child scopes
$emit       → event goes UP scope hierarchy
$broadcast  → event goes DOWN scope hierarchy
$on         → listens for scope events
isReady()   → boolean function — both fields must have .trim().length > 0
```

### Memory Tricks
- **$scope** = "the whiteboard between controller and template"
- **Scope inheritance** = "child can read parent's notebook, but can't change it directly"
- **ng-show vs ng-if** = "show = covers face, if = leaves the room"
- **Dot rule** = "no dot → shadow fight between parent and child"
- **$emit** = "message to parent", **$broadcast** = "announcement to all children"

### Key Takeaways
1. Controllers define the model ($scope data) and behavior ($scope functions). They never touch the DOM.
2. Child scopes inherit from parent scopes via prototype chain — reading parent properties always works.
3. Writing to primitives in child scopes creates shadows — always use object dot notation in shared ng-model.
4. `ng-show` preserves DOM state; `ng-if` removes and recreates. Choose based on whether state needs to persist.
5. Nested controllers are a natural AngularJS pattern for hierarchical UIs — they reflect the scope tree in the DOM tree.
