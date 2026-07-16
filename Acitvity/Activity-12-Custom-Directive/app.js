var app = angular.module('directiveApp', []);

app.controller('MainController', ['$scope', function($scope) {
    
    // Different scope values
    $scope.product1 = { id: 1, name: 'AngularJS Book', price: 29.99 };
    $scope.product2 = { id: 2, name: 'Web Dev Course', price: 99.50 };
    $scope.product3 = { id: 3, name: 'Coffee Mug', price: 12.00 };

    $scope.selectedProduct = null;

    $scope.handleSelect = function(item) {
        $scope.selectedProduct = item;
    };
}]);

app.directive('productCard', function() {
    return {
        restrict: 'E',
        scope: {
            titleText: '@',      // String binding (one-way)
            itemData: '=',       // Object binding (two-way)
            onSelect: '&'        // Function binding (output)
        },
        template: `
            <div class="product-card" ng-click="onSelect({item: itemData})">
                <h3>{{ titleText }}</h3>
                <p class="price">{{ itemData.price | currency }}</p>
                <button>Select</button>
            </div>
        `
    };
});
