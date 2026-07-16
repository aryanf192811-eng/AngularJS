var app = angular.module('profileApp', []);

// Configuration block for constants
app.constant('APP_NAME', 'Registration & Profile System v1.0');

// Logger Service (Singleton via factory)
app.factory('LoggerService', function() {
    var logs = [];
    return {
        log: function(message) {
            logs.push({
                message: message,
                timestamp: new Date()
            });
        },
        getLogs: function() {
            return logs;
        }
    };
});

// User Service
app.factory('UserService', function() {
    var registeredUser = null;
    return {
        setUser: function(user) {
            // Store a copy of the user object
            registeredUser = angular.copy(user);
        },
        getUser: function() {
            return angular.copy(registeredUser);
        }
    };
});

// Main Controller for routing between views and app name
app.controller('MainController', ['$scope', 'APP_NAME', function($scope, APP_NAME) {
    $scope.appName = APP_NAME;
    $scope.currentView = 'registration'; // 'registration' or 'profile'
    
    // Listen for custom events to switch views
    $scope.$on('viewProfile', function() {
        $scope.currentView = 'profile';
    });
}]);

// Registration Controller
app.controller('RegistrationController', ['$scope', 'UserService', 'LoggerService', function($scope, UserService, LoggerService) {
    $scope.user = {};

    $scope.submitRegistration = function() {
        if ($scope.regForm.$valid) {
            UserService.setUser($scope.user);
            LoggerService.log("User '" + $scope.user.name + "' registered.");
            
            // Switch view by emitting to parent
            $scope.$emit('viewProfile');
        }
    };
}]);

// Profile Controller
app.controller('ProfileController', ['$scope', 'UserService', 'LoggerService', '$timeout', function($scope, UserService, LoggerService, $timeout) {
    $scope.currentUser = {};
    $scope.editUser = {};
    $scope.isEditing = false;
    $scope.showSuccess = false;

    // We use a watch here to update profile when view becomes active or user changes
    $scope.$watch(function() { return UserService.getUser(); }, function(newVal) {
        if (newVal) {
            $scope.currentUser = newVal;
            // Dates need to be actual Date objects for input type="date"
            if (typeof $scope.currentUser.joinDate === 'string') {
                $scope.currentUser.joinDate = new Date($scope.currentUser.joinDate);
            }
        }
    }, true);

    $scope.editProfile = function() {
        $scope.editUser = angular.copy($scope.currentUser);
        $scope.isEditing = true;
    };

    $scope.cancelEdit = function() {
        $scope.isEditing = false;
    };

    $scope.saveProfile = function() {
        if ($scope.editForm.$valid) {
            UserService.setUser($scope.editUser);
            LoggerService.log("User profile for '" + $scope.editUser.name + "' was updated.");
            
            $scope.isEditing = false;
            $scope.showSuccess = true;
            
            $timeout(function() {
                $scope.showSuccess = false;
            }, 3000);
        }
    };
}]);

// Log Controller
app.controller('LogController', ['$scope', 'LoggerService', function($scope, LoggerService) {
    $scope.logs = LoggerService.getLogs();
}]);
