var app = angular.module('registrationApp', []);

app.controller('RegistrationController', function($scope) {
    $scope.user = {};
    $scope.isSubmitted = false;

    $scope.submitForm = function() {
        if ($scope.regForm.$valid) {
            $scope.isSubmitted = true;
            
            // Reset the form
            $scope.user = {};
            $scope.regForm.$setPristine();
            $scope.regForm.$setUntouched();
            
            // Hide success message after 3 seconds
            setTimeout(function() {
                $scope.$apply(function() {
                    $scope.isSubmitted = false;
                });
            }, 3000);
        }
    };
});
