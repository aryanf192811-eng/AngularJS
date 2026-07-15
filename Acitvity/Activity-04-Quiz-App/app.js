var app = angular.module('quizApp', []);

app.controller('QuizController', function ($scope) {
    var rawQuestions = [
        {
            text: 'Which directive bootstraps an AngularJS application?',
            options: ['ng-bind', 'ng-app', 'ng-init', 'ng-start'],
            correctIndex: 1
        },
        {
            text: 'What does ng-model do?',
            options: ['Two-way data binding', 'One-way data binding', 'Event binding', 'Class binding'],
            correctIndex: 0
        },
        {
            text: 'Which directive is used for loops?',
            options: ['ng-for', 'ng-loop', 'ng-repeat', 'ng-each'],
            correctIndex: 2
        }
    ];

    function initQuestions() {
        return rawQuestions.map(function(q) {
            return {
                text: q.text,
                options: q.options,
                correctIndex: q.correctIndex,
                answered: false,
                selectedIndex: null
            };
        });
    }

    $scope.questions = initQuestions();
    $scope.score = 0;
    $scope.quizComplete = false;

    $scope.answer = function(question, optionIndex) {
        if (question.answered) return;

        question.answered = true;
        question.selectedIndex = optionIndex;

        if (optionIndex === question.correctIndex) {
            $scope.score++;
        }

        var allAnswered = true;
        for (var i = 0; i < $scope.questions.length; i++) {
            if (!$scope.questions[i].answered) {
                allAnswered = false;
                break;
            }
        }
        $scope.quizComplete = allAnswered;
    };

    $scope.optionClass = function(question, index) {
        if (!question.answered) return '';
        if (index === question.correctIndex) return 'correct';
        if (index === question.selectedIndex) return 'incorrect';
        return '';
    };

    $scope.restart = function() {
        $scope.questions = initQuestions();
        $scope.score = 0;
        $scope.quizComplete = false;
    };
});
