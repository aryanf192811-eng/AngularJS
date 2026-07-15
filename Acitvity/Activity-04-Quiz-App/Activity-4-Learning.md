# Activity 4 — Learning Guide
## Quiz App · ng-click · ng-class · $scope Functions · State Management · ng-disabled

---

## 1. Goal

### Problem Being Solved

This activity combines everything learned so far into a **stateful interactive application**. A quiz requires:
- Tracking which option was clicked per question
- Differentiating correct from incorrect answers visually
- Accumulating a score across multiple interactions
- Resetting all state cleanly on demand

This is your first taste of real state management — not just displaying data but controlling transitions between application states.

### Why AngularJS Excels Here

A quiz app in Vanilla JS would require extensive DOM bookkeeping: storing element references, manually toggling classes, tracking selected state in scattered variables. AngularJS eliminates all that — the **model is the truth**, and the view reflects it automatically.

---

## 2. Concepts Learned

### `ng-click` with Complex Functions

Activity 3 used `ng-click` for simple actions (add/remove). This activity demonstrates `ng-click` calling **stateful functions** that:
1. Read from scope (the question object and selected index)
2. Mutate scope (marking answered, incrementing score)
3. Trigger conditional renders via other watchers

```javascript
$scope.answer = function (question, optionIndex) {
  if (question.answered) return;          // Guard — idempotent behavior

  question.selectedIndex = optionIndex;
  question.answered      = true;

  if (optionIndex === question.correctIndex) {
    $scope.score++;
  }

  var allAnswered = $scope.questions.every(function (q) { return q.answered; });
  if (allAnswered) $scope.quizComplete = true;
};
```

**Passing parameters to ng-click:**
```html
ng-click="answer(question, $index)"
```

The outer `ng-repeat` variable `question` and the inner `ng-repeat`'s `$index` are both in scope here — nested `ng-repeat` scopes inherit from each other. This is Angular's scope inheritance at work.

---

### `ng-class` with a Helper Function

Activity 2 used `ng-class` with a simple object `{ 'over-limit': isOverLimit() }`. This activity uses a **string-returning function**:

```javascript
$scope.optionClass = function (question, optionIndex) {
  if (!question.answered) return '';
  if (optionIndex === question.correctIndex) return 'correct';
  if (optionIndex === question.selectedIndex) return 'wrong';
  return '';
};
```

```html
<button ng-class="optionClass(question, $index)" ...>
```

**String-returning ng-class:**
When `ng-class` receives a string, it treats the entire string as a class name to add. Returning `''` means no class is added.

**Why extract to a function vs. inline object?**

Inline attempt:
```html
ng-class="{
  'correct': question.answered && $index === question.correctIndex,
  'wrong':   question.answered && $index === question.selectedIndex && $index !== question.correctIndex
}"
```

This works but violates the principle of keeping templates lean. The logic is complex (mutual exclusion between correct/wrong), it's hard to test, and repeating conditions in the template couples view and logic. The function approach:
- Tests as `expect($scope.optionClass(question, 0)).toBe('correct')`
- Centralizes the decision in one place
- Template reads as intent: "apply whatever class optionClass tells me"

---

### State Management Patterns in AngularJS

**The question state object:**
```javascript
{
  text:          'Which directive...?',
  options:       ['ng-bind', 'ng-app', 'ng-init', 'ng-start'],
  correctIndex:  1,
  selectedIndex: null,    // set when user answers
  answered:      false,   // controls button disabled state
  editing:       false    // (not used in quiz, but pattern shown)
}
```

Each question is a **self-contained state machine** with its own properties. This is called **co-locating state with the entity** — rather than having `$scope.answeredQuestions[]`, `$scope.selectedAnswers{}`, etc., the state lives with the question itself.

**Benefits:**
- `ng-repeat` iterates questions; each button's state is directly on the iterated object
- No index lookups: `question.answered` vs `answeredQuestions[questionIndex]`
- Easier to reset: destroy and recreate question objects

**The `initState` factory pattern:**
```javascript
var initState = function () {
  return questions.map(function (q) {
    return {
      text:          q.text,
      options:       q.options,
      correctIndex:  q.correctIndex,
      selectedIndex: null,
      answered:      false
    };
  });
};
```

`initState` is a **factory function** — it creates fresh state objects from the original data. Calling it on restart avoids mutation issues. If you had done `$scope.questions = questions` directly, resetting would require manually iterating and clearing each property — fragile.

```javascript
$scope.restart = function () {
  $scope.questions    = initState();  // Fresh state objects
  $scope.score        = 0;
  $scope.quizComplete = false;
};
```

Clean, predictable reset in 3 lines. This pattern is used extensively in real application state management (Redux's "reset" pattern, React's `useState` with initializer functions).

---

### `ng-disabled` (Directive)

**Definition:** Sets the HTML `disabled` attribute on a form element when its expression evaluates to truthy.

**Syntax:**
```html
<button ng-disabled="question.answered">Click me</button>
<input ng-disabled="isLoading" />
<select ng-disabled="!hasOptions" />
```

**Why use `ng-disabled` instead of `disabled`?**
```html
<!-- Static — always disabled -->
<button disabled>Click</button>

<!-- Dynamic — disabled based on state -->
<button ng-disabled="question.answered">Click</button>
```

**Internal working:**
`ng-disabled` registers a watcher on its expression. When true, it sets `element.disabled = true`. When false, removes the attribute. This integrates with the browser's native disabled behavior — no click events fire on disabled elements.

**In our quiz:**
```html
<button ng-disabled="question.answered">{{ option }}</button>
```

Once a question is answered (`question.answered = true`), all four option buttons become disabled. This prevents:
- Double-clicking
- Changing your answer
- Score manipulation

The guard clause `if (question.answered) return;` in the `answer()` function provides the same protection — defense in depth.

---

### `ng-show` for Quiz Completion

```html
<div class="result-banner" ng-show="quizComplete">
```

`quizComplete` is set to `true` when `.every()` confirms all questions are answered. `ng-show` toggles `display:none` — the element is in the DOM from page load but invisible until the condition is met.

**Why `ng-show` here instead of `ng-if`?**

The result banner has an **entrance animation**:
```css
.result-banner {
  animation: fadeIn 0.3s ease-out;
}
```

CSS `animation` triggers when an element becomes visible (not just when it's inserted). For this animation to play every time the banner appears, we need the element to stay in the DOM (so `animation` can re-trigger) — `ng-show` is the right choice. `ng-if` would re-trigger insertion animation only once (on first show, then again if element is destroyed/recreated).

Actually: `ng-if` also re-triggers insertion animations correctly via ngAnimate. But `ng-show` with CSS animations is simpler and avoids the need for the `ngAnimate` module.

---

### Nested `ng-repeat` and Scope Hierarchy

```html
<!-- Outer ng-repeat: $index = question index -->
<div ng-repeat="question in questions track by $index">
  ...
  <!-- Inner ng-repeat: $index = option index -->
  <button ng-repeat="option in question.options track by $index"
          ng-click="answer(question, $index)">
```

**Scope hierarchy:**
```
$rootScope
  └── CounterCtrl scope
        ├── questions, score, quizComplete
        └── Question child scope (outer ng-repeat)
              ├── question (current question object)
              ├── $index (question index, e.g. 0)
              └── Option child scope (inner ng-repeat)
                    ├── option (current option text)
                    └── $index (option index, e.g. 0, 1, 2, 3)
```

Inside the inner `ng-repeat`:
- `$index` = option index (0, 1, 2, 3)
- `question` = inherited from outer ng-repeat's scope via prototype chain
- `score` = inherited from controller scope via prototype chain

**The `answer(question, $index)` call:**
- `question` — the outer loop's variable (accessible via prototype chain)
- `$index` — the **inner** loop's index (the option selected)

This works because of JavaScript's prototype chain inheritance. Angular scopes form a tree, and property lookup walks up the tree.

---

## 3. Code Walkthrough

### `app.js` — Question Data Structure

```javascript
var questions = [
  {
    text: 'Which directive bootstraps an AngularJS application?',
    options: ['ng-bind', 'ng-app', 'ng-init', 'ng-start'],
    correctIndex: 1
  },
  ...
];
```

`questions` is a **local variable** (not on `$scope`). It's the **source data** — never modified. `initState()` maps it to stateful copies placed on `$scope.questions`. This separation ensures:
- Source data is immutable — restart creates fresh copies from clean data
- State (answered, selectedIndex) lives only on the stateful copies

### The `scorePercent` function

```javascript
$scope.scorePercent = function () {
  return Math.round(($scope.score / $scope.totalQuestions) * 100);
};
```

Note: `Math.round()` works inside a controller function (not restricted to scope). It's blocked in expressions (`{{ Math.round(...) }}`), but calling it from a controller function is standard JavaScript.

### `index.html` — The Option Button

```html
<button
  class="option-btn"
  ng-class="optionClass(question, $index)"
  ng-repeat="option in question.options track by $index"
  ng-click="answer(question, $index)"
  ng-disabled="question.answered">
  {{ option }}
</button>
```

Five directives on one element — this is normal in AngularJS. Angular processes directives in **priority order**:
1. `ng-repeat` (highest structural priority — creates the element clone per option)
2. `ng-disabled` (registers watcher)
3. `ng-class` (registers watcher)
4. `ng-click` (registers event listener)

---

## 4. Flow Diagram

```
App bootstraps → initState() creates 5 fresh question objects
$scope.score = 0, $scope.quizComplete = false
         │
         ▼
Outer ng-repeat renders 5 question cards
Inner ng-repeat renders 4 option buttons per card
All buttons enabled (question.answered = false)
Result banner hidden (quizComplete = false)
         │
User clicks "ng-app" (correct answer for Q1)
         │
         ▼
ng-click: answer(question, 1)
   Guard: question.answered = false → proceed
   question.selectedIndex = 1
   question.answered = true
   1 === 1 (correctIndex) → $scope.score++ → score = 1
   questions.every(q => q.answered) → false (only Q1 done)
   quizComplete remains false
         │
         ▼
$digest runs
   ng-disabled on Q1's buttons: question.answered = true → all 4 disabled
   ng-class on each button: optionClass(question, index) evaluated
     index 0: answered=true, 0 !== correctIndex(1) → return ''
     index 1: answered=true, 1 === correctIndex → return 'correct' → green style
     index 2: answered=true, 2 !== correctIndex, 2 !== selectedIndex(1) → ''
     index 3: same → ''
   score display: {{ score }} → "1"
         │
User answers all remaining questions
         │
         ▼
answer() called on final question
   questions.every(q => q.answered) → true
   $scope.quizComplete = true
         │
         ▼
$digest: ng-show="quizComplete" → true → display:block
   Result banner fades in with CSS animation
   scorePercent() → {{ scorePercent() }}% displayed
         │
User clicks "↺ Try Again"
         │
         ▼
ng-click: restart()
   $scope.questions = initState()  → fresh state for all questions
   $scope.score = 0
   $scope.quizComplete = false
         │
         ▼
$digest:
   All buttons re-enabled (answered = false)
   ng-class returns '' for all → no correct/wrong styles
   score = 0
   result banner hides
   Quiz ready again
```

---

## 5. Engineering Decisions

### Why source data is a local `var` not on `$scope`

```javascript
var questions = [...];                   // source — immutable
$scope.questions = initState();          // stateful — modified during quiz
```

If `questions` were on `$scope`, Angular would create unnecessary watchers for all 5 question objects × 4 options × 3 properties = 60 unnecessary watchers from the source data. By keeping it local, we expose only the stateful copies.

### Why `Array.prototype.every()` instead of a counter variable

```javascript
var allAnswered = $scope.questions.every(function(q) { return q.answered; });
```

Alternative:
```javascript
$scope.answeredCount++;
if ($scope.answeredCount === $scope.totalQuestions) $scope.quizComplete = true;
```

The counter approach maintains additional state that can drift (if a bug prevents increment). `.every()` derives the truth from the actual data state — more robust, no additional variable to maintain, no risk of desync.

### Why the result banner uses `ng-show` not `ng-if`

Covered in Concepts section. `ng-show` keeps the element in DOM for CSS animation triggers. Also: the result banner is always "there" conceptually — it's a permanent part of the quiz UI that transitions into view, not a conditionally existent component.

---

## 6. Deep Dive — Angular's Execution Context and $apply

### Why ng-click doesn't need $apply

```javascript
// Native click (outside Angular):
button.addEventListener('click', function() {
  $scope.score++;
  // Angular doesn't know this happened — no $digest runs
  // UI shows old score
});

// ng-click (inside Angular):
// Internally wraps in $scope.$apply():
$scope.$apply(function() {
  // Your ng-click expression evaluates here
  $scope.answer(question, optionIndex);
});
// After $apply: $digest runs → UI updates
```

**The $apply → $digest relationship:**
```
$scope.$apply(fn)
        │
        ├─ Runs fn (your click handler)
        │
        └─ Calls $rootScope.$digest()
               │
               └─ Walks all watchers in the scope tree
                     Checks for changes
                     Updates DOM where changes detected
```

### The $digest loop in detail

AngularJS's digest is a loop with a maximum of 10 iterations:

```
Start digest
  Iteration 1:
    Check all watchers
    Some change → mark as dirty, update listeners
  Iteration 2:
    Check all watchers again (a listener may have changed something)
    No more changes → STABLE
  Exit digest

If still dirty after 10 iterations:
  Throw: "$digest: 10 $digest() iterations reached. Aborting!"
```

**When you'd hit 10 iterations:**
```javascript
// ❌ Creates infinite digest — function returns new array each time
$scope.getItems = function() { return []; }; // new [] reference every time
// ng-repeat="item in getItems()" — new array each digest → never stable
```

### Performance: Functions in ng-class vs. computed scope values

```javascript
// ❌ Function called every digest cycle for every button (5 questions × 4 options = 20 calls per digest)
ng-class="optionClass(question, $index)"

// ✅ For large quizzes, precompute and store class on the question object:
// question.optionClasses = ['', 'correct', '', ''];
// ng-class="question.optionClasses[$index]"
```

For 5 questions this is negligible. For 50 questions, the precomputed approach is measurably faster.

---

## 7. Vocabulary

| Term | Definition |
|------|-----------|
| **ng-disabled** | Directive that sets element.disabled based on a boolean expression |
| **State Machine** | A model with a finite set of states and transitions between them |
| **Factory Function** | A function that creates and returns a new object — initState() pattern |
| **Idempotent** | An operation that produces the same result regardless of how many times it's called |
| **Guard Clause** | Early return when precondition fails — keeps function body flat |
| **Co-location** | Storing related data together (question state on the question object) |
| **$apply** | Method that runs a function and then triggers a $digest cycle |
| **$digest** | Angular's change detection loop — checks all watchers |
| **Nested ng-repeat** | ng-repeat inside another ng-repeat — creates nested scope hierarchy |
| **Prototype chain** | JavaScript inheritance: child scope reads properties from parent if not found locally |
| **Scope hierarchy** | The tree of scope objects — controller scope → ng-repeat scope → nested repeat scope |
| **ng-show vs ng-if** | ng-show: CSS display toggle; ng-if: DOM add/remove |
| **ngAnimate** | Angular module that integrates CSS animations with ng-show/ng-if transitions |
| **every()** | Array method: returns true if ALL elements satisfy the test function |
| **Immutable source data** | Data that is never modified — used as a template for creating mutable state copies |
| **Defense in depth** | Validating at both controller level (guard clause) and view level (ng-disabled) |

---

## 8. Interview Section

### 10 Interview Questions

1. **What is the difference between `ng-show` and `ng-if` — when would you use each?**
   > `ng-show` toggles `display:none` — element stays in DOM. `ng-if` removes/adds from DOM. Use `ng-show` when: the element has CSS animations on visibility, you need to preserve form input state, or the element toggles frequently (DOM insertion is costly). Use `ng-if` when the element has heavy watchers and is rarely shown, or when you want to completely reset its state on hide.

2. **What is a factory function and why is `initState()` a factory function?**
   > A factory function creates and returns new objects. `initState()` maps the immutable `questions` array to fresh stateful copies with `answered: false`, `selectedIndex: null` etc. Calling it on restart creates brand new objects — no mutation risk, clean slate guaranteed.

3. **How does AngularJS handle a `ng-click` expression that throws an error?**
   > The error is caught by Angular's `$exceptionHandler` service. By default, it logs to `console.error`. The digest cycle still completes normally. You can override `$exceptionHandler` to integrate with error monitoring services (Sentry, etc.).

4. **Why do we pass `question` as a parameter to `ng-click="answer(question, $index)"`?**
   > `question` is a variable from the outer `ng-repeat`'s child scope. `answer()` is a function on the controller's scope. To know which question was answered, we pass the reference. `$index` is the inner ng-repeat's current index — identifies which option was clicked. Both are accessible via prototype chain, but passing explicitly is clearer and avoids relying on scope traversal inside the function.

5. **What does `Array.prototype.every()` do and why is it preferred over a counter?**
   > `.every(predicate)` returns `true` if every element satisfies the predicate. It's preferred because it derives state from actual data rather than maintaining a separate counter that could desync. It's also declarative — the code reads as "check if all questions are answered."

6. **What is `ng-disabled` and how does it differ from the HTML `disabled` attribute?**
   > `ng-disabled` dynamically sets/removes the `disabled` attribute based on an Angular expression evaluated on every digest cycle. The HTML `disabled` attribute is static — set once at parse time. `ng-disabled` allows the disabled state to change based on application state.

7. **Explain the scope hierarchy in our quiz's nested ng-repeat.**
   > Controller scope has `questions`, `score`, `answer()`. Outer `ng-repeat` creates child scopes with `question`, `$index`. Inner `ng-repeat` creates grandchild scopes with `option`, `$index`. The inner `ng-repeat`'s scope can access `question` via prototype chain (parent's scope), and `score` via the chain up to controller scope.

8. **What is an idempotent function? Is our `answer()` function idempotent?**
   > An idempotent function produces the same result regardless of how many times it's called. Our `answer()` function has a guard clause `if (question.answered) return;` — calling it multiple times on the same question has no effect after the first call. It is effectively idempotent.

9. **Why is source data kept in a local `var questions` instead of `$scope.questions`?**
   > Putting it on `$scope` would create watchers for the raw data, not the stateful copies. It also risks mutation — `$scope.questions` is the working data; `var questions` is the immutable source. Keeping the source local enforces the invariant that it's never modified.

10. **What CSS property makes the result banner fade in?**
    > `animation: fadeIn 0.3s ease-out`. The `@keyframes fadeIn` goes from `opacity: 0; transform: scale(0.97)` to `opacity: 1; transform: scale(1)`. This runs when the element becomes visible via `ng-show` changing `display` from `none` to `block`.

### 10 Viva Questions

1. What are three ways to pass data to ng-class?
2. What does Array.prototype.every() return if the array is empty?
3. What is the maximum number of $digest iterations?
4. What is `$scope.$apply()` and when do you need it?
5. Why don't we put `var questions = [...]` on $scope?
6. What is the difference between `question.answered` and `$scope.answered`?
7. How does `ng-disabled` prevent clicking? Is there also server-side protection needed?
8. What does `ng-class="optionClass(question, $index)"` return when the question is unanswered?
9. Explain why restart() works cleanly with `$scope.questions = initState()`.
10. What is `Math.round()` used for in `scorePercent()` and why can't you use it directly in a template expression?

### 5 Practical Questions

1. Extend the quiz with a timer. Use `$interval` (AngularJS's `setInterval` wrapper) to countdown from 30 seconds. When it reaches 0, mark all unanswered questions as "timed out" and show the result.
2. Add a "Next Question" button that shows one question at a time (instead of all at once). Use `$scope.currentQuestion` index and `ng-show="$index === currentQuestion"`.
3. Shuffle the questions on restart using `Array.prototype.sort(() => Math.random() - 0.5)`. What are the implications for `correctIndex`?
4. Add a score history array that stores each run's score. Display the last 5 scores.
5. Make the correct answer always show as green after any option is clicked (even if the user got it wrong). Trace which part of `optionClass` controls this.

### 5 Debugging Scenarios

**Scenario 1:** Clicking an option scores but the button doesn't turn green.
> **Cause:** The CSS class `correct` exists in JS but not in CSS, OR the `ng-class` string returned doesn't match the CSS class name exactly.
> **Fix:** Verify `.correct {}` CSS rule exists and that `optionClass()` returns the exact string `'correct'`.

**Scenario 2:** You can click the same answer multiple times and score keeps incrementing.
> **Cause:** Guard clause `if (question.answered) return;` is missing or not working.
> **Trace:** Check that `question.answered = true` is set before `$scope.score++`.

**Scenario 3:** Restart button clears score but old button colors remain.
> **Cause:** `$scope.questions = initState()` is not called — only score is reset. Old question state (answered: true, selectedIndex: N) remains on the question objects.
> **Fix:** `$scope.questions = initState()` creates fresh objects with `answered: false`.

**Scenario 4:** The inner `$index` is being used as the question index instead of option index.
> **Cause:** Confusion between which `ng-repeat` the `$index` belongs to.
> **Debug:** `ng-click="answer(question, $index)"` inside the inner `ng-repeat` — `$index` here is always 0-3 (option index). The outer question is accessed via `question` variable from the outer scope.

**Scenario 5:** "10 $digest iterations" error appears when quizComplete is set.
> **Cause:** `ng-show="quizComplete"` shouldn't cause this. More likely a function in ng-repeat is returning a new object/array each call.
> **Fix:** Check all functions called from templates — they must return consistent primitive values or cached object references.

---

## 9. Common Mistakes

| Mistake | Consequence | Fix |
|---------|-------------|-----|
| No guard clause in answer() | Double-clicking changes score | `if (question.answered) return;` |
| Mutating source `questions` array directly | Restart loses original data | Keep source as local `var`, stateful copies on `$scope` |
| String in ng-class without quotes | Applies class literally | `ng-class="optionClass(q, i)"` — function returning string is correct |
| Using `$index` from wrong ng-repeat level | Wrong question/option identified | Outer $index vs inner $index — always name-check which repeat you're in |
| No track by on option buttons | Unnecessary DOM rebuild when score changes | `ng-repeat="option in question.options track by $index"` |

---

## 10. Real Project Usage

| Pattern | Industry Application |
|---------|---------------------|
| `ng-click` + state function | Every button in every AngularJS app — form submits, modal toggles, tab switches |
| `ng-disabled` | Payment buttons during processing, form submit during validation, read-only modes |
| Factory function pattern | Redux reducers, React state initializers, Angular services returning initial state |
| State machine per object | Shopping cart items (pending/adding/added/error), workflow tasks (draft/review/approved) |
| `ng-show` on completion state | Onboarding wizards, checkout confirmation, quiz results, upload progress |

**Industry example:** Assessment platforms like Kahoot and learning management systems use this exact pattern — options disabled after selection, green/red visual feedback, score accumulation, and clean restart. The AngularJS implementation of such platforms followed this architecture for years.

---

## 11. Assignment Mapping

| Requirement | Implementation |
|------------|----------------|
| Show question with 4 ng-click buttons | `index.html` — inner `ng-repeat` on `question.options` with `ng-click="answer(question, $index)"` |
| Track score with $scope.score, increment on correct | `app.js` — `$scope.score++` in `answer()` when `optionIndex === question.correctIndex` |
| ng-class green/red on clicked button | `app.js` — `optionClass()` returns `'correct'` or `'wrong'`; `index.html` — `ng-class="optionClass(question, $index)"` |
| Display {{ score }} / {{ totalQuestions }} | `index.html` — score-value div: `{{ score }} / {{ totalQuestions }}` |
| Bonus: Restart button resets score and re-enables | `index.html` — `ng-click="restart()"`; `app.js` — `restart()` calls `initState()`, resets score |

---

## 12. Revision Notes

### One-Page Summary
```
ng-click         → calls function inside $apply — triggers digest
ng-disabled      → toggles disabled based on boolean expression
ng-class(string) → the returned string is the class name added
ng-class(object) → { 'class': boolean } — multiple classes
initState()      → factory function — creates fresh copies from immutable source
$apply           → bridge: native event → Angular digest cycle
$digest          → checks watchers, updates DOM — max 10 iterations
Guard clause     → if (!precondition) return — before any side effects
every()          → all-or-nothing check — no counter needed
Co-located state → state lives on the object it belongs to
```

### Memory Tricks
- **initState()** = "blank answer sheet before each exam"
- **Guard clause** = "bouncer at the door — stops bad inputs early"
- **ng-disabled** = "grays it out when condition is true"
- **ng-show + animation** = "CSS animation needs element in DOM to play — ng-show keeps it there"

### Key Takeaways
1. Keep source data immutable. Use factory functions to create stateful copies.
2. Co-locate state with the entity it belongs to — `question.answered` not `$scope.answeredQuestions[i]`.
3. The `ng-class` function approach is cleaner than complex inline objects for multi-condition class logic.
4. `ng-disabled` + guard clause = defense in depth — double protection against invalid interactions.
5. `.every()` derives truth from existing data — no need for a separate counter that can desync.
