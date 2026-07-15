var app = angular.module('characterCounterApp', []);

app.controller('CounterController', function ($scope) {
    $scope.message = "";
    $scope.characterLimit = 20;

    $scope.isOverLimit = function () {
        return $scope.message.length > $scope.characterLimit;
    };
});
