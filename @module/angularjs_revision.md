# Comprehensive AngularJS Revision Guide
**(Aligned strictly with the 40-Hours Training Plan Syllabus)**

This revision module is explicitly structured according to the exact topics and keywords in your syllabus to ensure 100% coverage for your MCQ mock exams.

---

## Module 1: Introduction to AngularJS
*   **What is AngularJS?**
    *   An open-source, front-end JavaScript structural framework maintained by Google. It is used primarily for developing dynamic Single Page Applications (SPAs).
*   **Features & benefits:**
    *   *Features:* Two-way data binding, MVC architecture, built-in Dependency Injection (DI), routing capabilities, and directives to extend HTML.
    *   *Benefits:* Reduces boilerplate code significantly, testing-friendly (Karma/Jasmine), declarative UI (HTML), modularity, and strong community support.
*   **Setting up development environment:**
    *   Can be set up simply by including the AngularJS CDN script tag in the HTML document's `<head>`: `<script src="https://ajax.googleapis.com/ajax/libs/angularjs/1.8.2/angular.min.js"></script>`.
    *   The application is then initialized using the `ng-app` directive on the root HTML element (like `<html>` or `<body>`).

---

## Module 2: AngularJS Architecture
*   **MVC pattern:**
    *   **Model:** Represents the data and state of the application. In Angular, this is represented by properties on the `$scope` object.
    *   **View:** The UI or the HTML template rendered to the user.
    *   **Controller:** JavaScript constructor functions that contain business logic, interact with the Model, and provide data to the View.
*   **Directives, Controllers, and Scope:**
    *   **Directives:** Markers on DOM elements (attributes, element names, comments, CSS classes) that tell AngularJS's HTML compiler to attach specific behavior or transform the DOM (e.g., `ng-repeat`, `ng-model`).
    *   **Controllers:** Used to define the behavior of a portion of the screen (the View). They initialize the `$scope`.
    *   **Scope (`$scope`):** The execution context for expressions. It is the crucial "glue" bridging the Controller and the View.
*   **Data Binding:**
    *   The automatic synchronization of data between the model and view components. When the model changes, the view reflects the change, and vice versa.

---

## Module 3: Expressions and Data Binding
*   **Expressions in HTML:**
    *   Written using double curly braces: `{{ expression }}`. Used to bind application data to HTML.
    *   Evaluated against the `$scope` object. They do *not* support control flow logic (like `if`/`for` loops) or regular expressions.
*   **Two-way data binding:**
    *   A core feature heavily utilized in forms. Any change to the View (e.g., user typing in an input) instantly updates the Model (`$scope` variable), and any change in the Model instantly updates the View. Achieved via the `ng-model` directive.
*   **`ng-bind` vs interpolation:**
    *   **Interpolation (`{{ }}`):** Can result in a Flash of Unstyled Content (FOUC) where the raw `{{ }}` braces are visible to the user for a split second before AngularJS finishes loading and compiling.
    *   **`ng-bind`:** Used as an HTML attribute (e.g., `<span ng-bind="variableName"></span>`). It prevents FOUC because the element's content remains hidden until compiled by Angular.

---

## Module 4: Controllers and Scope
*   **Defining controllers:**
    *   Created using the `.controller()` method on an Angular module.
    *   Syntax: `app.controller('MyController', function($scope) { ... });`
*   **Using `$scope` object:**
    *   Passed into the controller via Dependency Injection.
    *   You attach properties (data) and methods (functions) to the `$scope` object to make them available in the HTML View.
*   **Scope inheritance:**
    *   Scopes follow prototypal inheritance.
    *   `$rootScope` is the top-most scope created by `ng-app`.
    *   Child scopes (created by nested controllers or directives like `ng-repeat`) inherit properties from their parent scope automatically.

---

## Module 5: Directives in AngularJS
*   **Built-in directives (`ng-model`, `ng-repeat`, etc):**
    *   `ng-model`: Binds an HTML form control (input, select, textarea) to a `$scope` property.
    *   `ng-repeat`: Instantiates a template once per item from a collection (loops through an array). Provides special variables like `$index`, `$first`, `$last`.
    *   Others: `ng-show`, `ng-hide`, `ng-if`, `ng-click`.
*   **Custom directives:**
    *   Allow developers to create their own reusable HTML tags or attributes with custom templates and behavior. Created using `app.directive()`. Returns a Directive Definition Object (DDO).
*   **Directive restrictions:**
    *   Defines how the directive can be invoked in HTML. Configured via the `restrict` property in the DDO.
    *   **E**: Element name (`<my-directive></my-directive>`)
    *   **A**: Attribute (`<div my-directive></div>`) - **This is the default setting.**
    *   **C**: Class (`<div class="my-directive"></div>`)
    *   **M**: Comment (`<!-- directive: my-directive -->`)

---

## Module 6: Filters and Services
*   **Built-in filters (`currency`, `date`, `filter`):**
    *   Used to format data for display in the view without changing the underlying model.
    *   `currency`: Formats a number as a currency (e.g., `{{ amount | currency }}`).
    *   `date`: Formats a date object to a string (e.g., `{{ today | date:'yyyy-MM-dd' }}`).
    *   `filter`: Selects a subset of items from an array based on criteria.
*   **Creating custom filters:**
    *   Created using `app.filter('filterName', function() { return function(input, arg1) { return modifiedInput; }; });`.
*   **Using services (built-in and custom):**
    *   **Built-in:** Singleton objects starting with `$` (e.g., `$http`, `$timeout`, `$window`) used for common tasks.
    *   **Custom:** Created by developers to share business logic, state, or API calls across multiple controllers independently.

---

## Module 7: Forms and Validation
*   **Form controls & `ng-model`:**
    *   Form elements (`<input>`, `<select>`) must use `ng-model` to bind their value to the scope. This allows Angular to track their state (e.g., untouched, pristine).
*   **Validating forms:**
    *   Use built-in HTML5 attributes combined with Angular: `required`, `ng-minlength`, `ng-maxlength`, `ng-pattern` (for regular expressions).
    *   Form and input states are accessed via properties like `$valid`, `$invalid`, `$dirty`, `$error` (e.g., `myForm.myEmail.$error.required`). Use the `novalidate` attribute on the `<form>` tag to disable default browser validation.
*   **Custom validations:**
    *   Implemented by writing a custom directive that `require: 'ngModel'`. You then push custom validation functions into the `$validators` or `$asyncValidators` pipeline.

---

## Module 8: Dependency Injection
*   **What is DI?**
    *   Dependency Injection is a software design pattern where components do not create their own dependencies. Instead, they are "injected" (provided) by an external entity (the AngularJS Injector). It makes code modular and easily testable.
*   **Injecting services into controllers:**
    *   Done by passing the service name as an argument to the controller function.
    *   Minification-safe way (Array notation): `app.controller('Ctrl', ['$scope', '$http', function($scope, $http) { ... }]);`
*   **Factory, service, and provider (The 3 Ways to Create Services):**
    *   **Factory:** Returns an object. Good for returning utility methods or data objects.
    *   **Service:** A constructor function instantiated with the `new` keyword. Properties and methods are attached to `this`.
    *   **Provider:** The most complex but highly configurable service. Must implement a `$get` method. It is the *only* type that can be injected into a `.config()` block for configuration before the app fully starts.

---

## Module 9: Routing and SPA Concepts
*   **`ngRoute` module:**
    *   The core routing module (requires the separate `angular-route.js` file). You must inject the `ngRoute` dependency into your main app module: `angular.module('app', ['ngRoute'])`.
*   **Single Page Application (SPA):**
    *   An application that loads a single HTML page and dynamically updates specific sections (views) based on user interaction, without requesting a full page reload from the server.
*   **Route parameters and templates:**
    *   Configured using `$routeProvider` in a `.config()` block.
    *   **Templates:** Use `template` (inline HTML string) or `templateUrl` (path to an HTML file) to define the view for a route. Mapped to an `<ng-view>` directive in the main HTML.
    *   **Route parameters:** Defined in the route path (e.g., `/user/:id`). Accessed in the controller via the `$routeParams` service (e.g., `$routeParams.id`).

---

## Module 10: AJAX and RESTful Integration
*   **`$http` service:**
    *   AngularJS's core service for communicating with remote HTTP servers via XMLHttpRequest or JSONP. It is asynchronous and returns a Promise object.
*   **Fetching data from APIs:**
    *   Use `$http.get('/api/data')`. Handle the asynchronous response using `.then(successCallback, errorCallback)`.
*   **CRUD operations using REST:**
    *   Maps application operations to standard HTTP REST methods:
        *   **C**reate -> `$http.post()`
        *   **R**ead -> `$http.get()`
        *   **U**pdate -> `$http.put()`
        *   **D**elete -> `$http.delete()`

---

## Module 11: Project Work
*   **Mini project using all concepts:**
    *   Combining routing (navigating between views), controllers (logic), services (API calls), directives (UI), and filters (data formatting) into a cohesive application.
*   **Build a basic CRUD app (e.g., Student Management):**
    *   Involves a List View (using `ng-repeat` to show students), an Add/Edit View (using Forms and Validation), and a Service to handle `$http` CRUD operations against a mock or real backend API.

---

## Module 12: Best Practices and Optimization
*   **Code organization:**
    *   Group files and folders by feature/component (e.g., `login/`, `dashboard/`) rather than by type (e.g., avoid grouping by `controllers/`, `services/`). Keep controllers thin and move business/data logic into Services.
*   **Performance tips:**
    *   Use `track by` in `ng-repeat` (e.g., `item in items track by item.id`) to prevent unnecessary DOM re-rendering when array references change.
    *   Use One-time binding (`::`) for static data (e.g., `{{::name}}`) to reduce the number of active watchers.
    *   Minimize the use of `$watch` in controllers. Limit the total number of watchers per page to avoid a sluggish digest cycle.
*   **Debugging tools:**
    *   Use Browser Developer Tools (Network tab for API calls, Console for errors).
    *   Use browser extensions like Angular Batarang (legacy).
    *   Inspect scope directly in the browser console by selecting an element and running `angular.element($0).scope()`.
