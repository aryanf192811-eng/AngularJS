# Activity 3 — Learning Guide
## Contact List · ng-repeat · $index · ng-click · Filter · Array Mutation

---

## 1. Goal

### Problem Being Solved

Displaying a list of data from JavaScript in the DOM is one of the most fundamental operations in any UI framework. Without AngularJS, you would do this with `innerHTML` concatenation or `createElement` loops — both are brittle, hard to update, and prone to XSS vulnerabilities. This activity demonstrates how `ng-repeat` makes list rendering declarative, live-updating, and safe.

### Why AngularJS Provides ng-repeat

In 2010, rendering dynamic lists required either:
1. String concatenation (XSS risk): `ul.innerHTML = items.map(i => '<li>' + i.name + '</li>').join('')`
2. DOM manipulation loops: tedious `createElement`, `appendChild`, `removeChild` calls

AngularJS introduced `ng-repeat` to declare "for each item in this array, render this HTML block." The framework manages DOM creation, updates, and removal automatically when the underlying array changes.

---

## 2. Concepts Learned

### `ng-repeat` (Directive)

**Definition:** `ng-repeat` iterates over an array (or object) and stamps a copy of the containing element for each item. Each iteration gets its own child scope with the loop variable available.

**Syntax:**
```html
<!-- Array iteration -->
<div ng-repeat="item in items">{{ item.name }}</div>

<!-- Object iteration -->
<div ng-repeat="(key, value) in myObject">{{ key }}: {{ value }}</div>

<!-- With filters -->
<div ng-repeat="item in items | filter:query | orderBy:'name'">

<!-- With track by (performance optimization) -->
<div ng-repeat="item in items track by item.id">
```

**Why it exists:** Eliminates manual DOM manipulation for list rendering. The template is written once; Angular handles creating, updating, and destroying DOM nodes as the array changes.

**Internal working:**

`ng-repeat` is a **transclude directive** — it captures the inner template (the element itself and its children), stores it, and uses `$compile` + `$transclude` to create a clone for each array item.

For each item, `ng-repeat`:
1. Creates a new child `$scope` (inheriting from the parent via prototype chain)
2. Sets the loop variable (`item`) on that child scope
3. Sets special properties: `$index`, `$first`, `$last`, `$middle`, `$odd`, `$even`
4. Compiles the template clone in the context of the child scope
5. Links the compiled template — registering watchers
6. Inserts the DOM element after the previous item

When the array changes:
- New items → new child scope + DOM element inserted
- Removed items → child scope destroyed + DOM element removed
- Moved items → DOM element moved (or recreated depending on `track by`)

**Special loop variables:**

| Variable | Value |
|----------|-------|
| `$index` | 0-based index of current item |
| `$first` | `true` if first item |
| `$last` | `true` if last item |
| `$middle` | `true` if neither first nor last |
| `$odd` | `true` if $index is odd |
| `$even` | `true` if $index is even |

**The `track by` clause:**

```html
<!-- Without track by — Angular uses $$hashKey to track items -->
<div ng-repeat="contact in contacts">

<!-- With track by — uses a unique identifier -->
<div ng-repeat="contact in contacts track by $index">
<div ng-repeat="contact in contacts track by contact.id">
```

Without `track by`, Angular assigns a `$$hashKey` to each object. When the array is reassigned (even with the same data), every DOM element is destroyed and recreated — expensive.

With `track by contact.id`, Angular knows which DOM element corresponds to which data item. Only changed items are updated; unchanged items' DOM nodes are reused.

**Rule:** Always use `track by` in ng-repeat. For arrays without unique IDs, use `track by $index`.

**Common mistakes:**
- Modifying `$index` inside the template (it's read-only)
- Forgetting `track by` on large lists causing unnecessary DOM churn
- Mutating the array directly with `contacts = newContacts` — triggers full re-render instead of incremental update
- Calling `contacts.splice()` — actually correct! Angular detects array mutations

**Interview explanation:**
> "`ng-repeat` is a structural directive that creates a child scope and a DOM element for each item in a collection. It uses Angular's `$compile` and transclusion to stamp out template clones. The `track by` clause tells Angular which DOM elements correspond to which data, enabling efficient DOM reuse instead of full teardown-rebuild."

**Mental model:** `ng-repeat` is a rubber stamp factory. You define the stamp (the template). You feed it a tray of items. It stamps a copy for each item and arranges them.

---

### `$index` (Special ng-repeat Property)

**Definition:** `$index` is a zero-based integer automatically set by `ng-repeat` on each iteration's child scope. It represents the current position of the item in the rendered list.

**Usage:**
```html
<span>{{ $index + 1 }}</span>  <!-- 1-based serial number -->

<!-- Dynamic IDs for accessibility -->
<input id="contact-{{ $index }}" ng-model="contact.name" />

<!-- Conditional styling on alternating rows -->
<tr ng-class="{ 'row-alt': $odd }">
```

**Important caveat:** `$index` reflects position in the **filtered/sorted** result, not the original array. After filtering, `$index` restarts from 0 on the visible items.

**When to avoid `$index` for `track by`:**
Using `track by $index` means "identify items by position." If you reorder the array, Angular sees position 0 as the same item even though it's now a different object. This can cause stale input values. Use `track by item.id` whenever possible.

---

### `ng-click` (Directive)

**Definition:** `ng-click` attaches a click event handler to an element. The expression evaluates inside AngularJS's execution context (so you don't need `$apply`).

**Syntax:**
```html
<button ng-click="doSomething()">Click</button>
<button ng-click="count = count + 1">Inline</button>
<button ng-click="deleteContact(contact.id, $index)">Delete</button>
```

**Why it exists:** Native `onclick` runs outside Angular — you'd need `$scope.$apply()` manually. `ng-click` wraps the expression in Angular's context automatically.

**What happens internally:**
```javascript
element.addEventListener('click', function(event) {
  $scope.$apply(function() {
    // evaluates your expression
    $scope.deleteContact($index);
  });
});
```

**The `$event` object:**
```html
<button ng-click="handleClick($event)">Click</button>
```
```javascript
$scope.handleClick = function(event) {
  event.stopPropagation();
  event.preventDefault();
};
```

**Common mistakes:**
- Writing `ng-click="addContact"` (no parentheses) — Angular passes the function reference to the click evaluator, not calls it. Nothing happens.
- Writing `ng-click="addContact()" ` when `addContact` doesn't exist on `$scope` — silently fails

**Interview explanation:**
> "`ng-click` is a directive that adds a click event listener to an element. Unlike a raw onclick, it evaluates the expression inside `$scope.$apply()` so Angular's digest cycle runs after the handler completes, updating the DOM to reflect any scope changes made by the handler."

---

### The `filter` Filter (Live Search)

**Definition:** The `filter` filter takes an array and a query and returns a new array containing only items matching the query.

**Syntax variations:**
```html
<!-- String query — matches any property of any item -->
<div ng-repeat="c in contacts | filter:search">

<!-- Object query — matches specific properties -->
<div ng-repeat="c in contacts | filter:{ name: search }">

<!-- Function predicate -->
<div ng-repeat="c in contacts | filter:customFilterFn">

<!-- Strict equality -->
<div ng-repeat="c in contacts | filter:query:true">
```

**How string matching works:**
When `search` is a string, `filter` checks if the string appears in **any** string value of each item (across all properties). Case-insensitive by default.

```javascript
contacts = [
  { name: 'Aryan Fernandes', phone: '+91 98765 43210' }
];
// search = "aryan" → matches (name contains it)
// search = "98765" → matches (phone contains it)
// search = "London" → no match
```

**Performance:**
The `filter` filter runs on every digest cycle. For large arrays, this is expensive. In production:
- Debounce the input with `ng-model-options="{ debounce: 300 }"`
- Move filtering to the server for datasets > 1,000 items
- Use one-time bindings where filtering isn't needed

**Common mistakes:**
- Using `filter` as a directive (it's a filter used in expressions)
- Expecting nested object search without custom filter function

---

### Array Mutation in AngularJS

**Definition:** AngularJS watches arrays for mutations — direct modifications to the array instance using methods like `push`, `pop`, `splice`, `shift`, `unshift`, `sort`, `reverse`.

**Why Angular detects mutations:**
Angular uses a `$watchCollection` internally for `ng-repeat` rather than a deep `$watch`. `$watchCollection` checks:
1. Did the array reference change?
2. Did the array's length change?
3. Were any items added/removed/moved?

**What works:**
```javascript
// ✅ All detected by $watchCollection
$scope.contacts.push(newContact);
$scope.contacts.splice(index, 1);
$scope.contacts.pop();
$scope.contacts.unshift(item);
```

**What causes issues:**
```javascript
// ⚠️ Full re-render — reference changed
$scope.contacts = [...$scope.contacts, newContact];

// ❌ NOT detected — mutating a nested property (needs $watch or $watchCollection)
$scope.contacts[0].name = 'New Name'; // This IS detected via normal watchers on that expression
```

**Our implementation's `addContact` pattern:**
```javascript
$scope.addContact = function () {
  var name  = ($scope.newContact.name  || '').trim();
  var phone = ($scope.newContact.phone || '').trim();

  if (!name || !phone) return;     // Guard clause

  $scope.contacts.push({ name, phone });  // Mutation — Angular detects
  $scope.newContact = { name: '', phone: '' };  // Reset by reference replacement
};
```

**The guard clause pattern:** Returning early when inputs are invalid instead of nesting the success logic in an `if`. This keeps the function flat and readable — a hallmark of professional code.

---

## 3. Code Walkthrough

### `app.js`

**Contact data structure:**
```javascript
$scope.contacts = [
  { name: 'Aryan Fernandes', phone: '+91 98765 43210' },
  ...
];
```

Each contact is a plain JavaScript object with two string properties. This simplicity is intentional — for this activity we need no IDs, no timestamps, no status flags. Senior engineers build the minimal data model for the current requirements.

**The `newContact` object:**
```javascript
$scope.newContact = { name: '', phone: '' };
```

Separate object for the "add new" form — does not pollute the contacts array. After submission, it's reset by reassigning a fresh object reference.

**Why reset with `$scope.newContact = { name: '', phone: '' }` instead of `$scope.newContact.name = ''`?**

Both work. The object replacement approach is slightly cleaner when resetting multiple properties at once — one assignment vs. two. More importantly, it creates a fresh object with no possible reference issues.

**The `removeContact` function:**
```javascript
$scope.removeContact = function (index) {
  $scope.contacts.splice(index, 1);
};
```

`Array.splice(index, 1)` removes one element at `index`. Angular's `$watchCollection` detects the length change and removes the corresponding DOM element.

But notice a subtlety: we pass the index from the template using `contacts.indexOf(contact)` rather than directly passing `$index`.

**Why `contacts.indexOf(contact)` instead of `$index`?**
```html
ng-click="removeContact(contacts.indexOf(contact))"
```
When the list is filtered, `$index` is the position in the **filtered** array, not the original. If `$index` is 0 on the filtered list but the actual item is at position 3 in `contacts`, `splice(0, 1)` removes the wrong item.

Using `contacts.indexOf(contact)` always finds the correct position in the original array regardless of filtering.

### `index.html` — Key Sections

**The search input binding:**
```html
<input ng-model="search" ... />
```

**The filter pipe in ng-repeat:**
```html
<div ng-repeat="contact in contacts | filter:search track by $index">
```

When `search` is `''` (empty), the `filter` returns the entire array. As the user types, the array shrinks. `$index` restarts from 0 on the filtered result.

**The count display:**
```html
{{ (contacts | filter:search).length }} / {{ contacts.length }} contacts
```

Same filter pipe used in the count display — the filtered length. This shows "3 / 5 contacts" when two are filtered out.

**Avatar initial:**
```html
<div class="avatar">{{ contact.name.charAt(0) }}</div>
```

`String.prototype.charAt()` is allowed in Angular expressions (it's a method on the string instance, not a global). This creates the first letter avatar without any additional scope properties.

**The `ng-disabled` on the Add button:**
```html
<button
  ng-disabled="!newContact.name.trim() || !newContact.phone.trim()">
```

`ng-disabled` evaluates to a boolean and sets the HTML `disabled` attribute. Here it prevents submission when either field is empty, providing client-side guard in the template. The controller also has a guard — defense in depth.

---

## 4. Flow Diagram

```
App bootstraps
   $scope.contacts = [5 contact objects]
   $scope.search = ''
   $scope.newContact = { name: '', phone: '' }
         │
         ▼
ng-repeat compiles
   For each contact:
     Creates child scope
     Sets $index, $first, $last, etc.
     Stamps a .contact-card clone
     Registers watchers for {{ contact.name }}, {{ contact.phone }}, {{ $index + 1 }}
         │
         ▼
5 contact cards visible
         │
User types "Aryan" in search input
         │
         ▼
ng-model: $scope.search = "Aryan"
$scope.$apply → $digest runs
   Watcher: (contacts | filter:search).length
     filter("aryan") returns [1 item]  → count display updated
   ng-repeat re-evaluates contacts | filter:search
     Only 1 item matches → 4 DOM elements removed, 1 remains
         │
         ▼
Only "Aryan Fernandes" card visible
         │
User clicks "✕" on Aryan's card
         │
         ▼
ng-click: removeContact(contacts.indexOf(contact))
   contacts.indexOf(aryanObj) = 0 (original array)
   contacts.splice(0, 1)
   $scope.contacts now has 4 items
         │
         ▼
$digest runs
   ng-repeat detects array length change
   Corresponding DOM element removed
   search still "Aryan" → filter returns 0 items
   empty-state div shows (ng-if condition met)
         │
User fills name/phone in add form
         │
         ▼
ng-model binds to $scope.newContact.name and $scope.newContact.phone
ng-disabled evaluates: !name.trim() || !phone.trim() → false → button enabled
         │
User clicks "+ Add Contact"
         │
         ▼
ng-click: addContact()
   Guard check passes
   contacts.push({ name, phone })
   newContact = { name: '', phone: '' }  → form fields clear
         │
         ▼
$digest runs
   ng-repeat detects array length +1
   New child scope created, new DOM element inserted with slide-in animation
   Count display updated
```

---

## 5. Engineering Decisions

### Why the `search` filter is placed in the view, not the controller

Option A — Filter in controller:
```javascript
$scope.filteredContacts = function() {
  return $scope.contacts.filter(function(c) {
    return c.name.toLowerCase().includes($scope.search.toLowerCase());
  });
};
```

Option B — Filter in view (our approach):
```html
ng-repeat="contact in contacts | filter:search"
```

Option B wins for simple string search because:
- Less controller code — controller stays focused on data and behavior, not presentation logic
- Angular's built-in `filter` handles case-insensitive multi-property search out of the box
- The filtered count `(contacts | filter:search).length` is trivially computable in the template

Option A is appropriate when filtering logic is complex, needs to be unit tested independently, or involves server-side API calls.

### Why use `contacts.indexOf(contact)` instead of `$index`

Covered in Code Walkthrough. The key principle: **never trust template-level indices when the list is filtered**. The filtered `$index` and the original array index diverge.

### The `track by $index` tradeoff

Our contact list uses `track by $index` because:
- Contacts have no unique IDs
- The list is small (performance is not critical)
- Users aren't sorting/reordering (position stability is fine)

For a production contact manager with IDs:
```javascript
{ id: 1, name: 'Aryan', phone: '...' }
```
You would use `track by contact.id` — enables Angular to reuse existing DOM nodes when the array is partially refreshed from an API.

---

## 6. Deep Dive — Scope Inheritance in ng-repeat

### How child scopes work

Every `ng-repeat` iteration creates a **child scope** using `$scope.$new()`. In JavaScript terms:
```javascript
var parentScope = { contacts: [...], search: '' };
var childScope = Object.create(parentScope);
childScope.contact = contacts[0];
childScope.$index = 0;
```

The child scope inherits from the parent via the prototype chain. This means:
- `contact` and `$index` are own properties of the child
- `contacts`, `search`, `addContact`, etc. are read from the parent via prototype lookup

**The implication:**

Reading works fine:
```html
<!-- Works — reads from parent via prototype chain -->
{{ contacts.length }}  <!-- inside ng-repeat child scope -->
```

Writing to a primitive **creates a shadow property** on the child:
```javascript
// In a child scope created by ng-repeat:
childScope.search = 'hello';  // creates OWN property, doesn't update parent
```

This is the dot rule from Activity 2 — it applies here too.

### Scope lifecycle in ng-repeat

When an item is removed:
1. `$watchCollection` detects array change
2. `ng-repeat` calls `childScope.$destroy()` on the removed item's scope
3. All watchers in that scope are deregistered
4. The DOM element is removed from the document

When an item is added:
1. `ng-repeat` calls `$scope.$new()` to create a child scope
2. Template clone is compiled in the new scope context
3. Watchers registered, DOM element created and inserted

**Memory implication:** Destroying a scope deregisters its watchers. This is why `ng-repeat` with large lists must use `track by` — without it, adding one item to a 1,000-item list can cause Angular to destroy all 1,000 child scopes and recreate them.

---

## 7. Vocabulary

| Term | Definition |
|------|-----------|
| **ng-repeat** | Structural directive: stamps a template clone for each item in a collection |
| **Structural Directive** | A directive that changes the DOM structure (adds/removes elements) |
| **Transclude** | Angular's mechanism for capturing inner content and re-inserting it |
| **Child Scope** | A scope created via `$scope.$new()` that inherits from its parent via prototype |
| **$index** | ng-repeat special variable: zero-based current iteration index |
| **$first / $last** | ng-repeat booleans indicating position in the iterated collection |
| **$odd / $even** | ng-repeat booleans for alternating row styling |
| **track by** | ng-repeat clause telling Angular how to identify items for DOM reuse |
| **$$hashKey** | Internal key AngularJS assigns to objects when no track by is specified |
| **ng-click** | Directive: evaluates expression inside $apply when element is clicked |
| **ng-disabled** | Directive: toggles HTML disabled attribute based on boolean expression |
| **filter (Filter)** | Built-in AngularJS filter: returns array items matching a query |
| **$watchCollection** | A shallow watch for array/object changes — used internally by ng-repeat |
| **Array mutation** | Modifying an array in place (push/splice) — detected by $watchCollection |
| **Guard clause** | Early return when preconditions are not met — keeps function flat |
| **splice** | Array method: removes/inserts elements at a specific index |
| **prototype chain** | JavaScript inheritance mechanism — child scopes inherit parent scope properties |
| **Shadow property** | A property on a child object that hides a same-named property from parent |

---

## 8. Interview Section

### 10 Interview Questions

1. **How does `ng-repeat` create DOM elements for each item?**
   > `ng-repeat` captures the template element using Angular's transclusion system. For each item in the collection, it creates a child scope, assigns the loop variable to it, clones the template, compiles the clone against the child scope, and inserts it into the DOM after the previous clone.

2. **What is `track by` and why is it important?**
   > `track by` tells Angular how to uniquely identify items across digest cycles. Without it, Angular uses `$$hashKey`. When the array changes, Angular compares new and old items by their identity. Using `track by item.id` allows Angular to reuse existing DOM nodes for unchanged items instead of destroying and recreating everything.

3. **What special variables does ng-repeat expose on the child scope?**
   > `$index` (0-based position), `$first` (true if first), `$last` (true if last), `$middle` (neither first nor last), `$odd` (index is odd), `$even` (index is even). For object iteration: `(key, value)`.

4. **Can you nest ng-repeat directives?**
   > Yes. Each creates its own child scope. The outer `$index` is accessible inside the inner repeat because child scopes inherit from parent scopes via prototype chain. If both use `$index`, the inner one shadows the outer — use an alias: `ng-repeat="row in matrix track by $index" ng-init="rowIndex = $index"`.

5. **What is the difference between `filter` (the filter) and `ng-filter` (which doesn't exist)?**
   > There is no `ng-filter` directive. `filter` is a built-in AngularJS filter (pipe operator). It is used in expression syntax: `items | filter:query`. Custom filter directives are created with `angular.module().filter()`, not `ng-filter`.

6. **Why does `removeContact($index)` break when the list is filtered?**
   > In a filtered list, `$index` is the position within the filtered result, not the original array. If you splice by `$index` on the original array, you remove the wrong item. The fix is `contacts.indexOf(contact)` which always returns the correct position in the source array.

7. **What is `$scope.$new()` and when does ng-repeat use it?**
   > `$scope.$new()` creates a new child scope that inherits from the parent via prototype chain. `ng-repeat` calls this for each item, setting `$index` and the loop variable as own properties on each child scope.

8. **What happens to the ng-repeat DOM when you do `$scope.contacts = []`?**
   > Angular's `$watchCollection` detects the collection change. Since the new array is empty, all existing child scopes are `$destroy()`ed and their DOM elements removed. This is a full teardown — no DOM reuse.

9. **How does `ng-click` differ from `onclick`?**
   > `onclick` runs in the browser's native event context — outside Angular. Any scope changes made in an `onclick` handler won't trigger a digest cycle. `ng-click` wraps the handler in `$scope.$apply()`, ensuring a digest runs after the handler completes and the DOM updates.

10. **How does the `filter` filter handle nested object properties?**
    > When passed a string query, Angular's `filter` does a recursive deep string match — it searches all nested string values. When passed an object query `{ name: 'Aryan' }`, it only matches the specified property. For custom logic, pass a function predicate.

### 10 Viva Questions

1. How many DOM elements does `ng-repeat="i in [1,2,3]"` create?
2. What is `$watchCollection` and how does it differ from `$watch`?
3. What CSS property would you add to `.contact-card` to animate new items appearing?
4. Explain the prototype chain between parent scope and ng-repeat's child scope.
5. What does `Array.prototype.splice()` return?
6. Why is `contacts.push()` preferred over `contacts = contacts.concat(newItem)`?
7. What is the `ng-disabled` directive and when is it useful?
8. Can ng-repeat work with an object (not array)? What syntax is used?
9. What is `$scope.$destroy()` and when is it called?
10. What is a guard clause? Give an example from the code.

### 5 Practical Questions

1. Add a "Sort by Name" and "Sort by Phone" button that sorts the contacts array and show how `ng-repeat` re-renders.
2. Change `track by $index` to `track by contact.phone` — what happens if two contacts have the same phone? (Angular throws an error — explain why.)
3. Add an `ng-class` that highlights the first and last contact card differently.
4. Implement a "Clear All" button that empties the contacts array. How does `ng-repeat` respond?
5. Add an edit feature: clicking a contact's name lets you edit it inline with `ng-model`. How does `ng-repeat`'s child scope affect the binding?

### 5 Debugging Scenarios

**Scenario 1:** After filtering, clicking Delete removes the wrong contact.
> **Cause:** Using `$index` (filtered position) instead of `contacts.indexOf(contact)` (original position).
> **Fix:** Pass `contacts.indexOf(contact)` to the remove function.

**Scenario 2:** Adding a contact doesn't update the list immediately.
> **Cause:** Not using `contacts.push()` — instead using `contacts = contacts.concat(...)` which works but causes full re-render; or updating data outside Angular's context without `$apply`.
> **Fix:** Use `$scope.contacts.push(newItem)` inside an Angular-managed function.

**Scenario 3:** `ng-repeat` shows "[Object object]" in the DOM.
> **Cause:** `{{ contact }}` is used instead of `{{ contact.name }}`.
> **Fix:** Access the specific property in the expression.

**Scenario 4:** Filtered count shows wrong number.
> **Cause:** Using `contacts.length` in the template without applying the filter.
> **Fix:** `(contacts | filter:search).length` — apply the same filter pipe.

**Scenario 5:** "10 $digest() iterations reached" error when adding a new contact.
> **Cause:** A scope function called inside `ng-repeat` is returning a new object/array on every call, causing Angular to think something changed on every iteration.
> **Fix:** Return consistent references from functions — cache computed results.

---

## 9. Common Mistakes

| Mistake | Consequence | Fix |
|---------|-------------|-----|
| Using `$index` as the delete index with filtered list | Wrong item deleted | Use `contacts.indexOf(contact)` |
| Forgetting `track by` on large lists | Full DOM rebuild on every array change | Add `track by item.id` or `track by $index` |
| `ng-repeat` without quotes around loop variable | Parser error | Correct: `ng-repeat="item in items"` |
| Mutating $index inside the loop | Read-only property — silently fails | Use controller state, not loop variables |
| Not resetting `newContact` after push | Form fields remain filled | `$scope.newContact = { name: '', phone: '' }` |

---

## 10. Real Project Usage

| Feature | Industry Application |
|---------|---------------------|
| `ng-repeat` | Rendering any list — data tables, card grids, navigation menus, dropdown options |
| Live `filter` | Real-time search in HR directories, product catalogs, knowledge bases |
| `ng-click` add/remove | Shopping carts, task managers, playlist builders, form field sets |
| `$index` serial | Sequential numbering in invoices, ranking lists, step wizards |
| `track by` | API-driven lists that update frequently (live dashboards, feeds) |

**Enterprise example:** SAP Fiori (built on AngularJS 1.x) renders millions of data rows using `ng-repeat` with server-side pagination and `track by` for efficient DOM management. Without `track by`, each pagination update would rebuild hundreds of DOM nodes — unacceptable for enterprise performance.

---

## 11. Assignment Mapping

| Requirement | Implementation |
|------------|----------------|
| Array of 4-5 contact objects | `app.js` — `$scope.contacts` array with 5 objects |
| ng-repeat renders contact cards | `index.html` — `.contact-card` div with `ng-repeat="contact in contacts | filter:search track by $index"` |
| `{{ $index + 1 }}` serial number | `index.html` — `.serial` div inside ng-repeat |
| Add Contact input + ng-click | `index.html` — `.add-form` with `ng-model` inputs + `ng-click="addContact()"` |
| Bonus: Live search filter | `index.html` — search input with `ng-model="search"` + `filter:search` in ng-repeat |

---

## 12. Revision Notes

### One-Page Summary
```
ng-repeat    → "for item in items" — stamps template per item
$index       → 0-based position in rendered list (filtered)
track by     → tells Angular how to identify items for DOM reuse
ng-click     → calls expression inside $apply on click
filter       → | filter:query — searches all string properties
$watchCollection → Angular's shallow array/object change detector
Guard clause → return early if inputs invalid — keep functions flat
contacts.indexOf(contact) → always correct position in original array
```

### Memory Tricks
- **ng-repeat** = "each item gets its own copy of the template"
- **track by** = "name tag for DOM nodes — no tag = thrown away and rebuilt"
- **$index in filtered list** = "position in the visible list, not the real list"
- **ng-click vs onclick** = "$apply is the difference — Angular knows about ng-click"

### Key Takeaways
1. `ng-repeat` creates child scopes — understanding prototype inheritance is essential.
2. Always `track by` something. `track by $index` is the minimum. `track by item.id` is ideal.
3. When deleting from a filtered list, use `contacts.indexOf(contact)` — not `$index`.
4. `ng-click` automatically wraps in `$apply`. Never add `$apply` inside `ng-click` expressions — double apply will crash.
5. Angular's `filter` pipe searches all string properties by default — convenient for simple search, inefficient for large datasets.
