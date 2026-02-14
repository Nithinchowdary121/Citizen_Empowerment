(function(){
  const app = angular.module('cvApp', ['ngRoute']);
  const API = 'http://localhost:6767';

  // ---------------- ROUTES ----------------
  app.config(function($routeProvider, $locationProvider){
    $routeProvider
      .when('/', { templateUrl: 'views/login.html', controller: 'LoginCtrl' })
      .when('/signup', { templateUrl: 'views/signup.html', controller: 'SignupCtrl' })
      .when('/home', { templateUrl: 'views/home.html', controller: 'HomeCtrl' })
      .when('/dashboard', { templateUrl: 'views/dashboard.html', controller: 'DashboardCtrl' })
      .when('/features/forms', { templateUrl: 'views/features/forms.html' })
      .when('/features/portal', { templateUrl: 'views/features/portal.html' })
      .when('/features/workflow', { templateUrl: 'views/features/workflow.html' })
      .when('/features/notifications', { templateUrl: 'views/features/notifications.html' })
      .when('/features/reports', { templateUrl: 'views/features/reports.html' })
      .when('/submit', { templateUrl: 'views/submit.html', controller: 'SubmitCtrl' })
      .when('/surveys', { templateUrl: 'views/surveys.html', controller: 'SurveysCtrl' })
      .when('/mine', { templateUrl: 'views/mine.html', controller: 'MineCtrl' })
      .when('/admin', { templateUrl: 'views/admin.html', controller: 'AdminCtrl' })
      .otherwise('/');
    $locationProvider.hashPrefix('');
  });

  // ---------------- API FACTORY ----------------
  app.factory('Api', function($http){
    return {
      login: (payload) => $http.post(API + '/api/auth/login', payload).then(r=>{
        localStorage.setItem('cv_role', payload.role);
        return r.data;
      }),
      signup: (payload) => $http.post(API + '/api/auth/signup', payload).then(r=>r.data),
      listFeedback: (params={}) => $http.get(API + '/api/feedback', { params }).then(r=>r.data),
      listFeedbackByIds: (ids=[]) => $http.get(API + '/api/feedback/byIds', { params: { ids: ids.join(',') } }).then(r=>r.data),
      createFeedback: (payload) => $http.post(API + '/api/feedback', payload).then(r=>r.data),
      deleteFeedback: (id) => $http.delete(API + '/api/feedback/'+id).then(r=>r.data),
      updateStatus: (id, status) => $http.patch(API + '/api/feedback/'+id+'/status', { status }).then(r=>r.data),
      reports: () => $http.get(API + '/api/reports/summary').then(r=>r.data),
      listSurveys: () => $http.get(API + '/api/surveys').then(r=>r.data),
      createSurvey: (payload) => $http.post(API + '/api/surveys', payload, { headers: { 'x-role': localStorage.getItem('cv_role') } }).then(r=>r.data),
      respondSurvey: (id, payload) => $http.post(API + '/api/surveys/'+id+'/responses', payload).then(r=>r.data),
      listResponses: () => $http.get(API + '/api/responses').then(r=>r.data),
      deleteResponse: (id) => $http.delete(API + '/api/responses/'+id).then(r=>r.data)
    };
  });

  // ---------------- CONTROLLERS ----------------

  // 🔹 LOGIN CONTROLLER
  app.controller('LoginCtrl', function($scope, Api, $location){
    $scope.form = { email:'', password:'', role: 'citizen' };
    $scope.error = '';

    $scope.login = function(){
      $scope.error = '';
      if (!$scope.form.email && $scope.form.role !== 'admin') {
        $scope.error = 'Please enter your email';
        return;
      }
      if (!$scope.form.password) {
        $scope.error = 'Please enter your password';
        return;
      }
      Api.login($scope.form).then((res)=>{
        if ($scope.form.role === 'admin') {
          localStorage.setItem('cv_role', 'admin');
          $location.path('/dashboard');
        } else {
          localStorage.setItem('cv_role', 'citizen');
          localStorage.setItem('cv_email', $scope.form.email || '');
          $location.path('/home');
        }
      }).catch(err=>{
        var msg = (err.data && err.data.error) ? err.data.error : (err.status === 0 ? 'Cannot reach server. Is the API running?' : 'Login failed');
        $scope.error = msg;
      });
    };

    $scope.gotoSignup = function(){
      $location.path('/signup');
    };
  });

  // 🔹 SIGNUP CONTROLLER
  app.controller('SignupCtrl', function($scope, Api, $location){
    $scope.form = { email: '', password: '' };
    $scope.error = '';

    $scope.signup = function(){
      if (!$scope.form.email || !$scope.form.password) {
        $scope.error = 'Please fill in email and password';
        return;
      }
      if ($scope.form.password.length < 6) {
        $scope.error = 'Password must be at least 6 characters';
        return;
      }
      $scope.error = '';
      Api.signup($scope.form)
        .then(function(){
          $scope.error = '';
          $location.path('/');
          alert('Account created successfully! Please log in.');
        })
        .catch(function(err){
          $scope.error = (err.data && err.data.error) ? err.data.error : (err.status === 0 ? 'Cannot reach server.' : 'Signup failed');
        });
    };

    $scope.gotoLogin = function() {
      $location.path('/');
    };
  });

  // 🔹 HOME CONTROLLER
  app.controller('HomeCtrl', function($scope, Api){
    $scope.metrics = null;
    Api.reports().then(data=>{ $scope.metrics = data; });
  });

  // 🔹 DASHBOARD CONTROLLER
  app.controller('DashboardCtrl', function($scope, Api){
    $scope.metrics = {};
    $scope.feedback = [];
    $scope.responses = [];
    Api.reports().then(function(d){
      $scope.metrics.total = d.totalFeedback;
      $scope.metrics.surveysCount = d.totalSurveys;
      $scope.metrics.responsesCount = d.totalResponses;
      $scope.metrics.feedbackChangePercent = d.feedbackChangePercent;
      $scope.metrics.newSurveys = d.newSurveys;
      $scope.metrics.responseChangePercent = d.responseChangePercent;
    });
    Api.listFeedback().then(function(d){ $scope.feedback=d.slice(0,8); });
    Api.listResponses().then(function(d){ $scope.responses=d.slice(0,8); });

    $scope.removeFeedback = function(item){
      Api.deleteFeedback(item._id).then(()=>{
        $scope.feedback = $scope.feedback.filter(x=>x._id!==item._id);
      });
    };

    $scope.removeResponse = function(item){
      Api.deleteResponse(item._id).then(()=>{
        $scope.responses = $scope.responses.filter(x=>x._id!==item._id);
      });
    };
  });

  // 🔹 SUBMIT CONTROLLER
  app.controller('SubmitCtrl', function($scope, Api){
    $scope.form = { 
      title:'', 
      description:'', 
      category:'other', 
      userEmail: localStorage.getItem('cv_email') || '' 
    };
    $scope.submitted = false;
    
    $scope.submit = function(){
      if(!$scope.form.title || !$scope.form.description) return;
      // Always get latest email from localStorage
      $scope.form.userEmail = localStorage.getItem('cv_email') || '';
      
      if (!$scope.form.userEmail) {
        $scope.error = 'Please login first';
        return;
      }
      
      Api.createFeedback($scope.form).then(item => {
        $scope.submitted = true;
        $scope.created = item;
        $scope.form = { 
          title:'', 
          description:'', 
          category:'other', 
          userEmail: localStorage.getItem('cv_email') || '' 
        };
      }).catch(err => {
        $scope.error = err.data?.error || 'Error submitting feedback';
      });
    };
  });

  // 🔹 SURVEYS CONTROLLER
  app.controller('SurveysCtrl', function($scope, Api){
    $scope.surveys = [];
    $scope.answer = {};
    $scope.surveyMessage = '';
    $scope.expanded = null;

    $scope.load = function(){
      Api.listSurveys().then(d=>{
        // normalize surveys: ensure questions arrays and options
        $scope.surveys = (d||[]).map(s=>({
          ...s,
          questions: (s.questions||[]).map(q=>({ ...q, options: q.options || (q.optionsRaw? (typeof q.optionsRaw==='string'? q.optionsRaw.split(',').map(x=>x.trim()): q.optionsRaw) : []) }))
        }));
        // surveys loaded and normalized
      });
    };

    $scope.toggleExpand = function(s){
      $scope.surveyMessage = '';
      $scope.expanded = ($scope.expanded===s._id)? null : s._id;
    };

    $scope.respond = function(s){
      $scope.surveyMessage = '';
      const email = localStorage.getItem('cv_email') || '';
      if(!email){ $scope.surveyMessage = 'Please login to participate'; return; }
      const answers = s.questions.map((q,i)=>({ questionIndex: i, answer: $scope.answer[s._id+':'+i] || '' }));
      // ensure all answered
      const unanswered = answers.filter(a=>!a.answer || String(a.answer).trim()==='');
      if(unanswered.length){ $scope.surveyMessage = 'Please answer all questions'; return; }
      Api.respondSurvey(s._id, { answers, userEmail: email }).then(()=>{
        $scope.surveyMessage = 'Response submitted';
        // clear answers for this survey
        s.questions.forEach((q,i)=>{ delete $scope.answer[s._id+':'+i]; });
        $scope.expanded = null;
      }).catch(err=>{ $scope.surveyMessage = err.data?.error || 'Failed to submit response'; });
    };

    // initialize
    $scope.load();
  });

  // 🔹 MY FEEDBACK CONTROLLER
  app.controller('MineCtrl', function($scope, Api){
    $scope.items=[];
    $scope.form = { 
      title:'', 
      category:'services', 
      description:'', 
      userEmail: localStorage.getItem('cv_email') || '' 
    };

    function loadMyIds(){
      try { return JSON.parse(localStorage.getItem('cv_my_feedback_ids')||'[]'); } catch(e){ return []; }
    }
    function saveMyIds(ids){ localStorage.setItem('cv_my_feedback_ids', JSON.stringify(ids)); }

    function loadList(){
      const ids = loadMyIds();
      if(ids.length===0){ $scope.items=[]; return; }
      Api.listFeedbackByIds(ids).then(d=>{ $scope.items=d; });
    }

    $scope.submitMine = function(){
      if(!$scope.form.title || !$scope.form.description) return;
      $scope.form.userEmail = localStorage.getItem('cv_email') || '';
      Api.createFeedback($scope.form).then(()=>{
        $scope.form = { 
          title:'', 
          category:'services', 
          description:'', 
          userEmail: localStorage.getItem('cv_email') || '' 
        };
      }).then(()=>{ 
        return Api.listFeedback({ category:'', status:'' }); 
      }).then(all=>{
        if(Array.isArray(all) && all.length){
          const newestId = all[0]._id;
          const ids = loadMyIds();
          if(!ids.includes(newestId)){ ids.unshift(newestId); saveMyIds(ids.slice(0,50)); }
          loadList();
        }
      });
    };
  });

  // 🔹 ADMIN CONTROLLER
  app.controller('AdminCtrl', function($scope, Api){
    $scope.items = [];
    $scope.filter = { status: '', category: '' };
    $scope.newSurvey = { title: '', description: '', questions: [] };
    $scope.surveyMessage = '';

    $scope.load = function(){
      Api.listFeedback($scope.filter).then(function(d){ $scope.items = d; });
    };

    $scope.update = function(item){
      Api.updateStatus(item._id, item.status).then(function(){});
    };

    $scope.addQuestion = function(){
      $scope.newSurvey.questions.push({ type: 'text', text: '', optionsRaw: '' });
    };

    $scope.removeQuestion = function(idx){
      $scope.newSurvey.questions.splice(idx, 1);
    };

    $scope.createSurvey = function(){
      $scope.surveyMessage = '';
      if (!$scope.newSurvey.title) {
        $scope.surveyMessage = 'Please enter a survey title';
        return;
      }
      var questions = ($scope.newSurvey.questions || []).map(function(q){
        return {
          text: q.text || '',
          type: q.type || 'text',
          options: q.type === 'choice' ? (q.optionsRaw || '').split(',').map(function(x){ return x.trim(); }).filter(Boolean) : []
        };
      });
      Api.createSurvey({
        title: $scope.newSurvey.title,
        description: $scope.newSurvey.description,
        questions: questions
      }).then(function(){
        $scope.surveyMessage = 'Survey created successfully.';
        $scope.newSurvey = { title: '', description: '', questions: [] };
      }).catch(function(err){
        $scope.surveyMessage = (err.data && err.data.error) ? err.data.error : 'Failed to create survey. Make sure you are logged in as admin.';
      });
    };

    $scope.load();
  });
})();
