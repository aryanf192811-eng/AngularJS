# Activity 6 — Learning Guide
## Todo App Capstone · Factory Services · localStorage · Full CRUD · ng-options · Architecture

---

## 1. Goal

### Problem Being Solved

This capstone combines every previous concept into a **production-quality mini-application**. Beyond feature accumulation, it introduces:

1. **Service layer abstraction** — `StorageService` factory isolating localStorage from the controller
2. **localStorage persistence** — tasks survive page refresh
3. **Full CRUD** — Create, Read, Update (inline edit), Delete
4. **Complex state management** — filter views, progress calculation, category tagging
5. **ng-options** — semantic select element binding

The goal is not just "it works" — it's to show what clean architecture looks like in a small AngularJS application.

---

## 2. Concepts Learned

### AngularJS Modules and the Dependency Injection System

**The Module as a Registry:**
```javascript
angular.module('todoApp', [])
```

The second argument `[]` is the **dependencies array** — a list of other module names this module depends on. An empty array means "no external dependencies." In a real application:
```javascript
angular.module('todoApp', ['ngAnimate', 'ngRoute', 'ui.router'])
```

**Module methods:**
```javascript
var app = angular.module('todoApp', []);

app.factory('StorageService', [...]);  // Register a factory
app.controller('TodoCtrl', [...]);     // Register a controller
app.filter('custom', [...]);           // Register a filter
app.directive('myDir', [...]);         // Register a directive
app.config(function() {...});          // Configure before run
app.run(function() {...});             // Execute after config
```

All these methods are **fluent** — they return the module, so they can be chained:
```javascript
angular.module('todoApp', [])
  .factory('StorageService', [...])
  .controller('TodoCtrl', [...]);
```

---

### Factories — The AngularJS Service Pattern

**Definition:** A factory is a function registered with Angular's DI system that returns an object (or value). When a controller requests the factory, Angular calls the factory function once and caches the result. All consumers receive the same singleton instance.

**Syntax:**
```javascript
angular.module('todoApp', [])
  .factory('StorageService', [function () {
    // This function runs once
    // Return an object — the service API
    return {
      load: function () { ... },
      save: function (tasks) { ... }
    };
  }]);
```

**Injection into controller:**
```javascript
.controller('TodoCtrl', ['$scope', 'StorageService', function ($scope, StorageService) {
  $scope.tasks = StorageService.load();
  // StorageService is the object returned by the factory function
}]);
```

**Why factory over putting localStorage directly in the controller?**

```javascript
// ❌ Controller doing too much — violates Single Responsibility Principle
$scope.addTask = function() {
  $scope.tasks.push(task);
  try {
    localStorage.setItem('tasks', JSON.stringify($scope.tasks));
  } catch(e) {
    console.error(e);
  }
};
```

```javascript
// ✅ Abstracted — controller doesn't know/care how storage works
$scope.addTask = function() {
  $scope.tasks.push(task);
  StorageService.save($scope.tasks);
};
```

Benefits of abstraction:
- **Testability:** Swap `StorageService` with a mock in unit tests — controller tests don't hit localStorage
- **Replaceability:** Change storage from localStorage to IndexedDB or API without touching the controller
- **Single Responsibility:** Controller handles UI logic; service handles persistence

---

### The Service Types: Factory vs Service vs Provider

| Type | Description | Returns |
|------|-------------|---------|
| **factory** | Function that returns the service object | Whatever you `return` |
| **service** | Constructor function — Angular calls with `new` | Instance of the constructor |
| **provider** | Factory with `$get` method — configurable before run | Whatever `$get` returns |
| **constant** | A value — available in config phase | The value itself |
| **value** | A value — not available in config phase | The value itself |

Our `StorageService` is a **factory** because:
- We return a POJO (Plain Old JavaScript Object) with methods
- No instantiation logic needed
- No pre-run configuration needed

**Factory vs Service in practice:**
```javascript
// Factory — explicit return
.factory('MyService', function() {
  return { doSomething: function() {} };
});

// Service — implicit return via 'this'
.service('MyService', function() {
  this.doSomething = function() {};
});

// Both are used identically in controllers
```

---

### localStorage Abstraction

**The problem with raw localStorage:**
```javascript
localStorage.setItem('tasks', JSON.stringify(tasks));  // Throws if storage full
JSON.parse(localStorage.getItem('tasks'));              // Returns null if not set; throws if corrupted
```

**Our abstraction:**
```javascript
return {
  load: function () {
    try {
      return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
    } catch (_) {
      return [];
    }
  },
  save: function (tasks) {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  }
};
```

**Key decisions:**
1. `try/catch` in `load` — `JSON.parse` throws on corrupted data (cleared storage, manual edit of devtools). Fallback to `[]` keeps the app working.
2. `|| []` — `localStorage.getItem` returns `null` when key doesn't exist. `JSON.parse(null)` returns `null`. `null || []` = `[]`.
3. `STORAGE_KEY` constant — single declaration, used in load and save. Change the key name in one place.
4. No `try/catch` on `save` — `localStorage.setItem` can throw `QuotaExceededError` (storage full). In production, you'd handle this. For this activity, the error would propagate as expected.

**The private constant pattern:**
```javascript
var STORAGE_KEY = 'ng_todo_tasks';
```

`var STORAGE_KEY` is **local to the factory function** — it's a closure variable. The controller and other services cannot access it directly. This is encapsulation in JavaScript's closure model — the key is an implementation detail of the storage service.

---

### `ng-options` (Directive)

**Definition:** A directive for `<select>` elements that generates `<option>` elements from an array or object, with proper AngularJS bindings.

**Why not use `ng-repeat` inside `<select>`?**
```html
<!-- ❌ Works but ng-repeat with option creates string bindings, not object bindings -->
<select ng-model="selectedCategory">
  <option ng-repeat="c in categories" value="{{ c.value }}">{{ c.label }}</option>
</select>

<!-- ✅ ng-options: proper value binding, no string coercion -->
<select ng-model="newCategory" ng-options="c.value as c.label for c in categories"></select>
```

**The ng-options expression syntax:**
```
c.value as c.label for c in categories
   │         │    ───  ─  ──────────
   │         │     │   │      │
   │         │     │   │      └── source array
   │         │     │   └── iteration variable
   │         │     └── keyword
   │         └── display text in the dropdown
   └── value bound to ng-model
```

When the user selects "Work":
- `ng-model` (`newCategory`) receives `'work'` (the `.value` property)
- The dropdown displays `'Work'` (the `.label` property)

**Without `as`:**
```html
ng-options="c.label for c in categories"
```
Here `ng-model` would receive the entire `c` object, not just `c.value`.

**Common variants:**
```html
<!-- Bind entire object -->
ng-options="c as c.label for c in categories"

<!-- Bind property -->
ng-options="c.id as c.name for c in categories"

<!-- Object iteration -->
ng-options="k as v for (k, v) in statusMap"
```

**ng-options vs ng-repeat for selects:**
`ng-options` handles:
- Empty option (first unselected state) automatically
- Proper object binding (not string conversion)
- Tracks selected state correctly on model change

**Interview explanation:**
> "`ng-options` generates select options with proper Angular bindings. The expression `c.value as c.label for c in categories` binds `c.value` to `ng-model` and displays `c.label` as text. This avoids string conversion issues that occur when using `ng-repeat` with `<option>` elements."

---

### Inline Editing Pattern

This is a professional UI pattern used in Trello, Notion, and every modern productivity tool:

```html
<!-- View mode -->
<div ng-show="!task.editing">
  <div class="task-text">{{ task.text }}</div>
</div>

<!-- Edit mode -->
<div ng-show="task.editing">
  <input ng-model="task.editText"
         ng-blur="commitEdit(task)"
         ng-keydown="$event.keyCode === 13 && commitEdit(task); $event.keyCode === 27 && cancelEdit(task)" />
</div>
```

**State per task:**
```javascript
{ text: 'Original', editText: '', editing: false }
```

- `editing` — toggle between view and edit modes
- `editText` — temporary input value during editing
- `text` — persisted value (only updated on commit)

**Why store `editText` separately from `text`?**
If `ng-model="task.text"` is used directly in the edit input, every keystroke updates `text` — the `{{ task.text }}` in view mode updates live, and if the user presses Escape, there's no way to restore the original. Using `editText` as a temporary buffer lets you:
- Commit: `task.text = task.editText` → save
- Cancel: `task.editing = false; task.editText = ''` → discard

**The `ng-keydown` multi-action expression:**
```html
ng-keydown="$event.keyCode === 13 && commitEdit(task); $event.keyCode === 27 && cancelEdit(task)"
```

Two actions in one expression using `;` separator. `&&` short-circuits — `commitEdit` is only called if `keyCode === 13`.

**`ng-blur`:** Fires when the input loses focus. Using `ng-blur="commitEdit(task)"` means clicking elsewhere saves the edit — natural UX behavior.

---

### Filter by Status (visibleTasks function)

```javascript
$scope.visibleTasks = function () {
  return $scope.tasks.filter(function (t) {
    if ($scope.filterStatus === 'active')    return !t.done;
    if ($scope.filterStatus === 'completed') return  t.done;
    return true;
  });
};
```

**Why a function instead of a filter pipe?**

Option A — Filter pipe:
```html
ng-repeat="task in tasks | filter:filterExpression | orderBy:'text'"
```
But `filterExpression` would need to be an object or function, and the `filterStatus` logic (all/active/completed) doesn't map cleanly to a simple filter object.

Option B — Controller function (our approach):
```html
ng-repeat="task in visibleTasks() | orderBy:'text' track by task.id"
```
The filter logic lives in the controller — testable, readable, and the template stays clean.

**Performance note:** `visibleTasks()` is called on every digest cycle. It creates a new array via `Array.prototype.filter`. For 100+ tasks, this is a noticeable but acceptable cost. For 10,000 tasks, memoize or use a watcher to update a cached `$scope.filteredTasks`.

---

### Unique Task IDs with `Date.now()`

```javascript
$scope.tasks.push({
  id: Date.now(),
  ...
});
```

`Date.now()` returns milliseconds since epoch — unique enough for a single-user local app (tasks can't be added faster than 1ms apart). This enables:
- `track by task.id` in ng-repeat — efficient DOM updates
- Stable references — even if task text changes, the DOM node is the same

For production multi-user apps: use UUID v4 or a server-generated ID.

---

## 3. Code Walkthrough

### The Factory Service

```javascript
.factory('StorageService', [function () {
  var STORAGE_KEY = 'ng_todo_tasks';

  return {
    load: function () {
      try {
        return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
      } catch (_) {
        return [];
      }
    },
    save: function (tasks) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    }
  };
}])
```

**The `_` parameter in catch:** Convention for "I know this error exists but I don't need it." More explicit than leaving it unnamed in environments that require it. Same as `catch (e)` but signals intentional discard.

### The Controller

The controller's dependencies: `['$scope', 'StorageService', function($scope, StorageService) {`

Angular's DI resolves `StorageService` by looking up the factory registered with that name, calling the factory function (once), and injecting the returned object.

**CATEGORIES constant:**
```javascript
var CATEGORIES = [
  { label: 'Work', value: 'work' },
  ...
];

$scope.categories = CATEGORIES;
$scope.newCategory = CATEGORIES[0].value;
```

`CATEGORIES` is a local `var` — the categories are immutable, they never change. `$scope.categories` exposes them to the template for `ng-options`. `$scope.newCategory` starts with `'work'` as the default selection.

**The `addTask` function:**
```javascript
$scope.addTask = function () {
  var text = ($scope.newTaskText || '').trim();
  if (!text) return;

  $scope.tasks.push({
    id:       Date.now(),
    text:     text,
    category: $scope.newCategory,
    done:     false,
    editing:  false,
    editText: ''
  });

  $scope.newTaskText = '';
  StorageService.save($scope.tasks);
};
```

The `(|| '').trim()` pattern: handles null/undefined gracefully before calling `.trim()`. If `newTaskText` is `undefined`, `''.trim()` = `''`, guard clause catches it.

### The HTML

**Enter key to add task:**
```html
ng-keydown="$event.keyCode === 13 && addTask()"
```

`$event` is Angular's wrapped event object. `keyCode === 13` = Enter key. `&&` short-circuits — `addTask()` only called if keyCode matches.

**The select with ng-options:**
```html
<select ng-model="newCategory"
        ng-options="c.value as c.label for c in categories">
</select>
```

**The progress bar:**
```html
<div class="progress-fill" style="width: {{ progressPercent() }}%"></div>
```

Inline style with interpolation. The `transition: width 0.35s ease` in CSS makes the bar animate smoothly as tasks are completed.

**Dual empty states:**
```html
<div ng-if="visibleTasks().length === 0 && tasks.length === 0">
  No tasks yet. Add one above to get started.
</div>

<div ng-if="visibleTasks().length === 0 && tasks.length > 0">
  No tasks in this view.
</div>
```

Different messages for "app is empty" vs "filter shows nothing." This is thoughtful UX — a professional distinction that many beginners miss.

---

## 4. Flow Diagram

```
App bootstraps
   StorageService.load() → reads localStorage 'ng_todo_tasks'
   $scope.tasks = [saved tasks or []]
   Progress, stats recalculated
         │
         ▼
Page renders with saved tasks (persistence!)
         │
User types "Finish AngularJS assignment" and clicks Add Task
         │
         ▼
ng-click: addTask()
   text = "Finish AngularJS assignment"
   tasks.push({ id: 1721052000000, text: '...', category: 'work', done: false, ... })
   newTaskText = ''
   StorageService.save($scope.tasks) → localStorage updated
         │
         ▼
$digest:
   ng-repeat re-renders with new task item
   stats: total +1, remaining +1, progress: 0%
         │
User checks the task checkbox
         │
         ▼
ng-change: toggleDone(task)
   task.done = true (already set by checkbox ng-model)
   StorageService.save()
         │
         ▼
$digest:
   ng-class: { done: task.done } → 'done' class applied → opacity 0.65, strikethrough
   remainingCount() → 0, completedCount() → 1
   progressPercent() → 100% → progress bar fills green
         │
User clicks "Active" filter tab
         │
         ▼
ng-click: filterStatus = 'active'
   visibleTasks() returns tasks where !t.done → [] (task is done)
   "No tasks in this view" empty state appears
         │
User clicks Edit (✎) on a task
         │
         ▼
ng-click: startEdit(task)
   task.editing = true
   task.editText = task.text
   ng-show="task.editing" → shows edit input
   ng-show="!task.editing" → hides text display
         │
User types new text in input, presses Enter
         │
         ▼
ng-keydown: 13 && commitEdit(task)
   task.text = task.editText.trim()
   task.editing = false
   StorageService.save()
         │
User closes tab and reopens
         │
         ▼
App bootstraps → StorageService.load() → JSON.parse returns saved tasks
All tasks restored as they were before
```

---

## 5. Engineering Decisions

### Why a Factory instead of putting localStorage in the controller

This is the most important architectural decision in the project. The **Single Responsibility Principle** states that each module/class/function should have one reason to change.

- **Controller reasons to change:** UI interaction patterns, scope variables, task manipulation logic
- **Storage reasons to change:** Key name, storage backend (localStorage → IndexedDB → API), error handling strategy, serialization format

If both are in the controller, any storage change requires modifying the controller — mixing concerns and making changes risky.

### Why `Date.now()` for IDs and not `$index`

`$scope.tasks.indexOf(task)` or `$index` changes when tasks are deleted. A task at position 2 becomes position 1 after deleting position 0. `Date.now()` gives each task a permanent identity that doesn't change with array mutations.

This enables:
- `track by task.id` — stable DOM binding
- Future-proofing — if syncing to a server, IDs are the coordination key

### Why `visibleTasks()` is a function not a filter pipe

Filter pipes always return new arrays, and Angular's `$watchCollection` on ng-repeat tracks the array reference. A function returning a new array on every call is actually fine for ng-repeat because Angular does a structural comparison.

But more importantly: the three-way filter (all/active/completed) doesn't map cleanly to a declarative filter pipe expression. The function approach is clearer and keeps that logic testable.

---

## 6. Deep Dive — AngularJS Dependency Injection System

### How DI works internally

When Angular processes `['$scope', 'StorageService', function($scope, StorageService) {}]`:

1. Angular takes the array
2. Last element is the function
3. All preceding string elements are dependency names
4. Angular's `$injector` resolves each name:
   - `'$scope'` → special: creates a new scope for this controller
   - `'StorageService'` → looks up in the registry → finds the factory → calls it → caches result → injects it

**The $injector registry:**
```javascript
// When you call .factory('StorageService', fn):
injector.register('StorageService', {
  factory: fn,
  instance: null  // cached after first call
});

// When a controller requests it:
if (!registered.instance) {
  registered.instance = registered.factory();  // calls your factory fn once
}
return registered.instance;  // all subsequent requests get the same object
```

### Why DI enables testability

Without DI:
```javascript
function TodoCtrl($scope) {
  // Directly uses localStorage — can't mock in tests
  var tasks = JSON.parse(localStorage.getItem('tasks'));
}
```

With DI:
```javascript
function TodoCtrl($scope, StorageService) {
  // StorageService is injected — can be mocked in tests
  var tasks = StorageService.load();
}

// In tests:
var mockStorage = { load: () => [], save: jasmine.createSpy() };
TodoCtrl($scope, mockStorage);  // Test with mock, not real localStorage
```

This pattern is the foundation of professional Angular testing with Jasmine + Karma.

---

## 7. Vocabulary

| Term | Definition |
|------|-----------|
| **Factory** | AngularJS service type: function that returns the service object; singleton cached by DI |
| **Service (type)** | AngularJS service type: constructor function, instantiated with `new` |
| **Provider** | Most flexible service type: configurable factory with `$get` method |
| **$injector** | Angular's dependency injection container — resolves and caches service instances |
| **DI (Dependency Injection)** | Design pattern: dependencies are passed in rather than created inside |
| **Singleton** | Design pattern: only one instance exists — DI caches factory results |
| **POJO** | Plain Old JavaScript Object — no class/prototype tricks, just `{}` |
| **Single Responsibility Principle** | Each module should have one reason to change |
| **localStorage** | Browser API for persistent key-value storage (strings only) |
| **JSON.stringify/parse** | Serialize JS objects to string and back for localStorage |
| **try/catch** | Error handling — prevents thrown errors from crashing the app |
| **ng-options** | Directive for `<select>` elements — proper AngularJS bindings for options |
| **ng-blur** | Directive: fires when element loses focus |
| **ng-keydown** | Directive: fires on keydown event — `$event.keyCode` available |
| **ng-change** | Directive: fires when ng-model value changes (after update, unlike ng-keydown) |
| **inline editing** | UX pattern: click text to edit it in place — no modal/form needed |
| **editText buffer** | Temporary scope property holding edit value before commit |
| **clearCompleted** | Function that filters out completed tasks and saves |
| **progressPercent** | Derived value: completedCount / totalCount × 100 |
| **Date.now()** | Returns milliseconds since epoch — cheap unique ID for client-side use |
| **Closure** | Function that retains access to outer scope variables (STORAGE_KEY is a closure) |

---

## 8. Interview Section

### 10 Interview Questions

1. **What is the difference between a factory and a service in AngularJS?**
   > A factory is a function that returns the service object. Angular calls it and uses the return value. A service is a constructor function — Angular calls it with `new` and the instance becomes the service. Both result in singletons. Factory is more flexible; service follows OOP class pattern.

2. **Why is the factory/service result a singleton?**
   > Angular's `$injector` calls the factory function once on first request and caches the result. All subsequent requests receive the same object reference. This means all controllers sharing a service share state — useful for shared state (current user, app config) but requires care for mutable shared data.

3. **What is Dependency Injection and why does it matter?**
   > DI is a pattern where an object's dependencies are provided from outside rather than created internally. In AngularJS, `$injector` manages a registry of named dependencies and injects them into controllers/services at runtime. It enables: (1) testability — inject mocks instead of real services; (2) decoupling — code doesn't depend on how dependencies are constructed; (3) reusability — swap implementations without changing consumers.

4. **Why use `ng-options` instead of `ng-repeat` inside `<select>`?**
   > `ng-options` maintains proper Angular bindings — the `ng-model` receives the actual value (object or property), not a stringified version. With `ng-repeat + option`, `ng-model` receives strings. `ng-options` also handles the empty/initial state correctly and integrates with Angular's form validation system.

5. **What happens if `JSON.parse` throws inside `StorageService.load()`?**
   > The `try/catch` catches the error and returns `[]`. The app starts fresh. This handles: manually edited localStorage values, data from older app versions with incompatible format, browser security restrictions on storage access.

6. **Why store `editText` separately from `text` in each task?**
   > `editText` is a temporary buffer. If we bound `ng-model` directly to `task.text`, every keystroke would update the displayed text and there's no way to cancel. The buffer pattern allows: commit (copy buffer to text), cancel (discard buffer). This is a standard UX pattern for inline editors.

7. **What is the Single Responsibility Principle and how does our architecture apply it?**
   > SRP: each module should have one reason to change. Our `StorageService` handles one concern: data persistence. Our controller handles one concern: UI logic and state. If storage backend changes (localStorage → API), only `StorageService` changes. If UI interactions change, only the controller changes.

8. **How does `clearCompleted` work?**
   > `$scope.tasks = $scope.tasks.filter(function(t) { return !t.done; })`. `Array.prototype.filter` returns a new array containing only incomplete tasks. Angular's `ng-repeat` detects the reference change and re-renders. `StorageService.save()` persists the cleaned list.

9. **What are the limitations of `Date.now()` as a unique ID?**
   > It provides millisecond precision. Two tasks added within the same millisecond would share an ID (theoretically possible with very fast scripts, not from user input). In production: use UUID v4, or a server-generated sequential ID. For single-user browser apps, `Date.now()` is sufficient.

10. **How would you unit test `StorageService`?**
    > Mock `localStorage` using `jasmine.createSpyObj` or override `window.localStorage`. Test that `load()` returns `[]` on null, handles JSON parse errors, and returns parsed array on valid data. Test that `save()` calls `localStorage.setItem` with the correct key and stringified data.

### 10 Viva Questions

1. What does `angular.module('todoApp', [])` register?
2. What is the `$injector` service?
3. What is a singleton? How does Angular's DI ensure it?
4. What does `|| []` do after `JSON.parse(localStorage.getItem(key))`?
5. What is the ng-options expression `c.value as c.label for c in categories`?
6. Why do we need `ng-blur` on the edit input?
7. What is `Date.now()` and why use it as a task ID?
8. What CSS property makes the progress bar animate smoothly?
9. What is the difference between `ng-change` and `ng-keydown`?
10. What does `Array.prototype.filter()` return?

### 5 Practical Questions

1. Add a "Priority" field (High/Medium/Low) with a color indicator next to each task. How does the data model change?
2. Implement an "Undo delete" feature. Store the last deleted task and show a toast with "Undo" for 5 seconds using `$timeout`.
3. Add a "Due Date" field with an HTML5 date input and sort tasks by due date. What filter expression changes?
4. Replace `StorageService` with an HTTP service using `$http.get('/api/tasks')` — how does this change the app architecture?
5. Add a filter by category in addition to the status filter. How do you combine both filters in `visibleTasks()`?

### 5 Debugging Scenarios

**Scenario 1:** Tasks don't persist after page refresh.
> **Cause:** `StorageService.save()` not called after mutations, OR localStorage key mismatch.
> **Debug:** `localStorage.getItem('ng_todo_tasks')` in DevTools Console. If null → save not called. If present but wrong → key mismatch.

**Scenario 2:** Category dropdown shows `[object Object]` instead of category labels.
> **Cause:** Using `ng-repeat` inside `<select>` instead of `ng-options`, or incorrect `ng-options` expression.
> **Fix:** Correct ng-options: `c.value as c.label for c in categories`.

**Scenario 3:** Edit mode input doesn't pre-fill with existing text.
> **Cause:** `startEdit` not setting `task.editText = task.text` before setting `task.editing = true`.
> **Fix:** In `startEdit`: set `editText` before `editing = true`.

**Scenario 4:** Pressing Escape in edit mode doesn't cancel.
> **Cause:** `$event.keyCode === 27` check missing or wrong keyCode (Escape = 27).
> **Fix:** `ng-keydown="$event.keyCode === 27 && cancelEdit(task)"`.

**Scenario 5:** Progress bar shows 100% before all tasks are complete.
> **Cause:** `progressPercent()` divides by `tasks.length` but `visibleTasks()` was used instead — filtered count is smaller than total.
> **Fix:** Always calculate progress against `$scope.tasks.length` (total), not filtered count.

---

## 9. Common Mistakes

| Mistake | Consequence | Fix |
|---------|-------------|-----|
| localStorage directly in controller | Untestable, violates SRP | Extract to factory service |
| No try/catch in JSON.parse | App crashes on corrupted storage | Always wrap JSON.parse in try/catch |
| ng-repeat inside `<select>` | Object bindings become strings | Use ng-options |
| No task.id — using $index | Wrong task deleted/edited after reorder | Use Date.now() or UUID for permanent IDs |
| editText bound to task.text directly | Can't cancel edit, every keystroke persists | Use buffer pattern with separate editText |
| Progress calculated from visibleTasks | Progress jumps when filter changes | Always calculate from $scope.tasks |

---

## 10. Real Project Usage

| Pattern | Application |
|---------|------------|
| Factory service | Every AngularJS application — authentication services, user services, API services |
| localStorage abstraction | Offline-capable PWAs, shopping cart persistence, user preferences |
| Inline editing | Trello cards, Notion blocks, JIRA issue titles, spreadsheet cells |
| ng-options | Any form with dynamic dropdowns — country selectors, category pickers, status selectors |
| DI for testability | Angular applications tested with Jasmine/Karma — mock services injected |

**Industry example:** Google's internal tools (many built with AngularJS 1.x) use the factory service pattern extensively. Task management tools like Asana's early versions used AngularJS with localStorage for offline support — the same architecture we built here, with HTTP $service for the API layer.

---

## 11. Assignment Mapping

| Requirement | Implementation |
|------------|----------------|
| Add task with input + button | `index.html` — task-input + btn-add; `app.js` — addTask() |
| ng-repeat renders task list | `index.html` — `ng-repeat="task in visibleTasks() | orderBy:'text' track by task.id"` |
| Clicking task toggles done style | `index.html` — checkbox `ng-change="toggleDone(task)"` + `ng-class="{ done: task.done }"` |
| Delete button removes item | `index.html` — btn-icon.delete `ng-click="deleteTask($index)"`; `app.js` — splice |
| X tasks remaining interpolation | `index.html` — `{{ remainingCount() }}` in stats-row |
| orderBy alphabetical | `index.html` — `orderBy:'text'` in ng-repeat |
| Bonus: Edit button to rename | `app.js` — startEdit/commitEdit/cancelEdit; `index.html` — dual ng-show view/edit mode |
| Bonus: localStorage persistence | `app.js` — StorageService factory with load/save |
| Bonus: Category dropdown | `index.html` — `ng-options="c.value as c.label for c in categories"` |
| Bonus: Progress bar | `index.html` — progress-fill with `{{ progressPercent() }}%`; `app.js` — progressPercent() |

---

## 12. Revision Notes

### One-Page Summary
```
Factory      → function returning service object — singleton via $injector
$injector    → DI container — resolves names to instances
localStorage → browser key/value storage — JSON.stringify/parse
ng-options   → c.value as c.label for c in categories
ng-blur      → fires on focus lost — auto-save edit
ng-keydown   → $event.keyCode === 13 → Enter
ng-change    → fires after ng-model updates
SRP          → one reason to change per module
DI benefits  → testability, decoupling, replaceability
Inline edit  → editText buffer → commit/cancel pattern
track by task.id → stable DOM via unique permanent IDs
```

### Memory Tricks
- **Factory** = "factory makes products (returns something)"
- **Service** = "service uses `this` (like a class)"
- **DI** = "inversion of control — dependencies come to you"
- **localStorage try/catch** = "always wear a seatbelt — storage can fail"
- **editText buffer** = "scratch paper — commit or crumple"

### Key Takeaways
1. Abstract infrastructure (storage, HTTP, auth) into factory services — controllers handle UI logic only.
2. `ng-options` is the correct directive for `<select>` — `ng-repeat + option` has string binding issues.
3. Always `try/catch` JSON operations on external data (localStorage, API responses).
4. Use permanent task IDs (`Date.now()`) for `track by` — not `$index` which changes with mutations.
5. The inline edit buffer pattern (editText/editing state) is a professional UX pattern found in every modern productivity app.
