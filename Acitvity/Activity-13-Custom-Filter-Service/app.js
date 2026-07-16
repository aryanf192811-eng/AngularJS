var app = angular.module('filterServiceApp', []);

// Custom Filter: discount
app.filter('discount', function() {
    return function(price, percentage) {
        if (!price) return price;
        var percent = percentage || 0;
        return price - (price * (percent / 100));
    };
});

// Shared Service
app.factory('ProductService', function() {
    var products = [
        { id: 101, name: 'Wireless Mouse', price: 25.00 },
        { id: 102, name: 'Mechanical Keyboard', price: 120.00 },
        { id: 103, name: 'USB-C Hub', price: 45.50 }
    ];
    
    var cart = [];

    return {
        getProducts: function() {
            return products;
        },
        getCart: function() {
            return cart;
        },
        addToCart: function(product) {
            cart.push(angular.copy(product));
        },
        removeFromCart: function(index) {
            cart.splice(index, 1);
        },
        getCartTotal: function() {
            return cart.reduce(function(total, item) {
                // Apply a 10% discount to all items for the total
                var discountedPrice = item.price * 0.9;
                return total + discountedPrice;
            }, 0);
        }
    };
});

// Custom Directive
app.directive('productCard', function() {
    return {
        restrict: 'E',
        scope: {
            itemData: '=',
            onAdd: '&'
        },
        template: `
            <div class="card">
                <h3>{{ itemData.name }}</h3>
                <p class="original-price">Original: {{ itemData.price | currency }}</p>
                <!-- Using custom filter 'discount' inside template -->
                <p class="discount-price">Sale: {{ itemData.price | discount:10 | currency }}</p>
                <button ng-click="onAdd({item: itemData})">Add to Cart</button>
            </div>
        `
    };
});

// Catalog Controller
app.controller('CatalogController', ['$scope', 'ProductService', function($scope, ProductService) {
    $scope.products = ProductService.getProducts();

    $scope.addToCart = function(item) {
        ProductService.addToCart(item);
    };
}]);

// Cart Controller
app.controller('CartController', ['$scope', 'ProductService', function($scope, ProductService) {
    // Both controllers inject ProductService and see the exact same arrays
    $scope.cart = ProductService.getCart();

    $scope.removeFromCart = function(index) {
        ProductService.removeFromCart(index);
    };

    $scope.getTotal = function() {
        return ProductService.getCartTotal();
    };
}]);
