var app = angular.module('todoApp', []);

app.factory('StorageService', function () {
    var STORAGE_KEY = 'simple_ng_todo';

    return {
        load: function () {
            try {
                return JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
            } catch (e) {
                return [];
            }
        },
        save: function (tasks) {
            localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
        }
    };
});

app.controller('TodoController', function ($scope, StorageService) {
    $scope.tasks = StorageService.load();
    $scope.newTaskText = "";
    $scope.filterStatus = 'all'; // 'all', 'active', 'completed'

    $scope.categories = [
        { label: 'Work', value: 'work' },
        { label: 'Personal', value: 'personal' },
        { label: 'Study', value: 'study' },
        { label: 'Other', value: 'other' }
    ];
    $scope.newCategory = $scope.categories[0].value;

    $scope.saveTasks = function() {
        StorageService.save($scope.tasks);
    };

    $scope.addTask = function () {
        if ($scope.newTaskText) {
            $scope.tasks.push({
                id: Date.now(),
                text: $scope.newTaskText,
                category: $scope.newCategory,
                done: false,
                editing: false,
                editText: ''
            });
            $scope.newTaskText = "";
            $scope.saveTasks();
        }
    };

    $scope.deleteTask = function (index) {
        $scope.tasks.splice(index, 1);
        $scope.saveTasks();
    };

    $scope.visibleTasks = function () {
        return $scope.tasks.filter(function (t) {
            if ($scope.filterStatus === 'active') return !t.done;
            if ($scope.filterStatus === 'completed') return t.done;
            return true;
        });
    };

    $scope.completedCount = function () {
        return $scope.tasks.filter(function (t) { return t.done; }).length;
    };

    $scope.clearCompleted = function () {
        $scope.tasks = $scope.tasks.filter(function (t) { return !t.done; });
        $scope.saveTasks();
    };

    $scope.startEdit = function (task) {
        task.editing = true;
        task.editText = task.text;
    };

    $scope.commitEdit = function (task) {
        if (task.editText) {
            task.text = task.editText;
        }
        task.editing = false;
        $scope.saveTasks();
    };

    $scope.cancelEdit = function (task) {
        task.editing = false;
        task.editText = '';
    };
});
