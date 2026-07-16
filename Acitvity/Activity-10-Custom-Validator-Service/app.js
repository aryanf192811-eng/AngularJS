var app = angular.module('validatorApp', []);

// Factory for Async Username Check using $inject property style
function UsernameCheckService($q, $timeout) {
    return {
        checkAvailability: function(username) {
            var deferred = $q.defer();
            
            // Simulate network request
            $timeout(function() {
                var takenUsernames = ['admin', 'test', 'user'];
                if (takenUsernames.indexOf(username.toLowerCase()) !== -1) {
                    deferred.reject(); // Taken
                } else {
                    deferred.resolve(); // Available
                }
            }, 1000);
            
            return deferred.promise;
        }
    };
}
// Property injection style used here to demonstrate another way to handle minification safely
UsernameCheckService.$inject = ['$q', '$timeout'];
app.factory('UsernameCheckService', UsernameCheckService);

// Async Validator Directive
app.directive('usernameAvailable', ['UsernameCheckService', function(UsernameCheckService) {
    return {
        require: 'ngModel',
        link: function(scope, element, attrs, ngModel) {
            ngModel.$asyncValidators.usernameAvailable = function(modelValue, viewValue) {
                var value = modelValue || viewValue;
                if (!value) {
                    return Promise.resolve();
                }
                return UsernameCheckService.checkAvailability(value);
            };
        }
    };
}]);

// Password Strength Validator Directive
app.directive('passwordStrength', function() {
    return {
        require: 'ngModel',
        link: function(scope, element, attrs, ngModel) {
            ngModel.$validators.passwordStrength = function(modelValue, viewValue) {
                var value = modelValue || viewValue;
                if (!value) return true; // Let required validator handle empty
                
                var hasUppercase = /[A-Z]/.test(value);
                var hasNumber = /[0-9]/.test(value);
                
                return hasUppercase && hasNumber;
            };
        }
    };
});

// Password Match Validator Directive
app.directive('passwordMatch', function() {
    return {
        require: 'ngModel',
        scope: {
            otherModelValue: '=passwordMatch'
        },
        link: function(scope, element, attrs, ngModel) {
            ngModel.$validators.passwordMatch = function(modelValue, viewValue) {
                var value = modelValue || viewValue;
                return value === scope.otherModelValue;
            };

            // Watch for changes in the main password field to re-validate
            scope.$watch('otherModelValue', function() {
                ngModel.$validate();
            });
        }
    };
});

// Controller using array annotation style
// Array annotation style is used here because it is inline and concise, very common in AngularJS apps.
app.controller('RegistrationController', ['$scope', function($scope) {
    $scope.user = {};
    $scope.isSubmitted = false;

    $scope.submitForm = function() {
        if ($scope.regForm.$valid) {
            $scope.isSubmitted = true;
            
            // Reset form
            $scope.user = {};
            $scope.regForm.$setPristine();
            $scope.regForm.$setUntouched();
            
            setTimeout(function() {
                $scope.$apply(function() {
                    $scope.isSubmitted = false;
                });
            }, 3000);
        }
    };
}]);
