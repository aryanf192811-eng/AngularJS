// 1. Define an AngularJS module named 'myApp'
var app = angular.module('myApp', []);

// 2. Define a controller named 'MainController' for our module
app.controller('MainController', function ($scope) {
    // We can define variables on $scope that can be accessed in the HTML
    $scope.greeting = "Hello from AngularJS (NPM Version)!";
    
    // Initialize the userName variable
    $scope.userName = "";
});
