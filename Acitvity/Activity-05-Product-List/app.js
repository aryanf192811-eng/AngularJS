var app = angular.module('productListApp', []);

app.controller('ProductController', function ($scope) {
    $scope.products = [
        { name: 'Wireless Mouse', category: 'Electronics', price: 1299 },
        { name: 'Mechanical Keyboard', category: 'Electronics', price: 8499 },
        { name: 'Coffee Mug', category: 'Home', price: 499 },
        { name: 'Office Chair', category: 'Furniture', price: 12500 },
        { name: 'Notebook', category: 'Stationery', price: 150 },
        { name: 'Monitor 27-inch', category: 'Electronics', price: 18500 },
        { name: 'Desk Lamp', category: 'Home', price: 2299 },
        { name: 'Standing Desk', category: 'Furniture', price: 34999 }
    ];

    $scope.search = "";
    
    $scope.sortField = 'name';
    $scope.sortDesc = false;

    $scope.setSort = function (field) {
        if ($scope.sortField === field) {
            $scope.sortDesc = !$scope.sortDesc;
        } else {
            $scope.sortField = field;
            $scope.sortDesc = false;
        }
    };
});
