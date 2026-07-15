var app = angular.module('contactListApp', []);

app.controller('ContactController', function ($scope) {
    $scope.contacts = [
        { name: 'Aryan Fernandes', phone: '9876543210' },
        { name: 'John Doe', phone: '1234567890' },
        { name: 'Jane Smith', phone: '5551234567' },
        { name: 'Emily Davis', phone: '4449876543' },
        { name: 'Michael Brown', phone: '3335678901' }
    ];

    $scope.search = "";
    
    $scope.newContact = {
        name: "",
        phone: ""
    };

    $scope.addContact = function () {
        if ($scope.newContact.name && $scope.newContact.phone) {
            $scope.contacts.push({
                name: $scope.newContact.name,
                phone: $scope.newContact.phone
            });
            $scope.newContact.name = "";
            $scope.newContact.phone = "";
        }
    };

    $scope.removeContact = function (index) {
        $scope.contacts.splice(index, 1);
    };
});
