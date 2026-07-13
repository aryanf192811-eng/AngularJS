var app = angular.module('myApp', []);
app.controller('MainController', function ($scope) {
    $scope.greeting = "Hello from AngularJS (NPM Version)!";
    $scope.userName = "";
});
