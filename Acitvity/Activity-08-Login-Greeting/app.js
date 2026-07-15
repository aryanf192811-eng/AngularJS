var app = angular.module('loginApp', []);

app.controller('LoginController', function ($scope) {
    $scope.name = "";
    $scope.subject = "";

    $scope.isReady = function () {
        return $scope.name && $scope.name.trim().length > 0 && 
               $scope.subject && $scope.subject.trim().length > 0;
    };
});

/*
 * $scope here is a child of LoginController's scope via prototypal inheritance.
 * `name` is accessible because AngularJS walks up the prototype chain.
 */
app.controller('BadgeController', function ($scope) {
    // We intentionally don't declare $scope.name here to show inheritance
});
