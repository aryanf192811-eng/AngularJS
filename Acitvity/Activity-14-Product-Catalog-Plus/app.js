var app = angular.module('catalogApp', []);

// Custom Filter: discount
app.filter('discount', function() {
    return function(price, percentage) {
        if (!price) return price;
        var percent = percentage || 0;
        return price - (price * (percent / 100));
    };
});

// Shared Product Service with LocalStorage persistence
app.factory('ProductService', function() {
    var products = [
        { id: 1, name: 'AngularJS Guide', price: 25.00, category: 'Books', discountPercent: 10 },
        { id: 2, name: 'Wireless Mouse', price: 40.00, category: 'Electronics', discountPercent: 0 },
        { id: 3, name: 'Coffee Mug', price: 15.00, category: 'Accessories', discountPercent: 20 },
        { id: 4, name: 'Mechanical Keyboard', price: 120.00, category: 'Electronics', discountPercent: 5 }
    ];
    
    // Load cart from localStorage or initialize empty
    var cart = [];
    var savedCart = localStorage.getItem('catalogCart');
    if (savedCart) {
        try {
            cart = JSON.parse(savedCart);
        } catch (e) {
            cart = [];
        }
    }

    var saveCartToStorage = function() {
        localStorage.setItem('catalogCart', JSON.stringify(cart));
    };

    return {
        getProducts: function() {
            return products;
        },
        getCategories: function() {
            var categories = [];
            products.forEach(function(p) {
                if (categories.indexOf(p.category) === -1) {
                    categories.push(p.category);
                }
            });
            return categories;
        },
        getCart: function() {
            return cart;
        },
        addToCart: function(product) {
            cart.push(angular.copy(product));
            saveCartToStorage();
        },
        removeFromCart: function(index) {
            cart.splice(index, 1);
            saveCartToStorage();
        },
        clearCart: function() {
            cart.length = 0; // Empty the array while keeping reference
            saveCartToStorage();
        },
        getCartTotal: function() {
            return cart.reduce(function(total, item) {
                var finalPrice = item.price;
                if (item.discountPercent > 0) {
                    finalPrice = finalPrice - (finalPrice * (item.discountPercent / 100));
                }
                return total + finalPrice;
            }, 0);
        }
    };
});

// Reusable Product Card Directive
app.directive('productCard', function() {
    return {
        restrict: 'E',
        scope: {
            itemData: '=',
            actionLabel: '@',
            btnClass: '@',
            onAction: '&'
        },
        template: `
            <div class="card">
                <span class="category-badge">{{ itemData.category }}</span>
                <h3>{{ itemData.name }}</h3>
                
                <div ng-if="itemData.discountPercent > 0">
                    <p class="original-price">{{ itemData.price | currency }}</p>
                    <p class="discount-price">Sale: {{ itemData.price | discount:itemData.discountPercent | currency }}</p>
                </div>
                
                <div ng-if="!itemData.discountPercent || itemData.discountPercent === 0">
                    <p class="regular-price">{{ itemData.price | currency }}</p>
                </div>
                
                <button ng-class="btnClass" ng-click="onAction({item: itemData})">
                    {{ actionLabel || 'Action' }}
                </button>
            </div>
        `
    };
});

// Catalog Controller
app.controller('CatalogController', ['$scope', 'ProductService', function($scope, ProductService) {
    $scope.products = ProductService.getProducts();
    $scope.categories = ProductService.getCategories();
    $scope.selectedCategory = "";

    $scope.addToCart = function(item) {
        ProductService.addToCart(item);
    };
}]);

// Cart Controller
app.controller('CartController', ['$scope', 'ProductService', function($scope, ProductService) {
    $scope.cart = ProductService.getCart();

    $scope.removeFromCart = function(index) {
        // We can use index directly because we don't have filtering/sorting on the cart array
        ProductService.removeFromCart(index);
    };

    $scope.clearCart = function() {
        ProductService.clearCart();
    };

    $scope.getTotal = function() {
        return ProductService.getCartTotal();
    };
}]);
