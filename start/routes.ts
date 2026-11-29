/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import { middleware } from '#start/kernel'
import { controllers } from '#generated/controllers'
import router from '@adonisjs/core/services/router'

const StudentsController = () => import('#controllers/students_controller')
const TeachersController = () => import('#controllers/teachers_controller')
const DashboardController = () => import('#controllers/dashboard_controller')
const CoursesController = () => import('#controllers/courses_controller')
const LessonsController = () => import('#controllers/lessons_controller')
const LessonContentBlocksController = () => import('#controllers/lesson_content_blocks_controller')
const PasswordController = () => import('#controllers/password_controller')
const LearnerController = () => import('#controllers/learner_controller')
const ChallengeInvitationsController = () => import('#controllers/challenge_invitations_controller')
const VocabularyController = () => import('#controllers/vocabulary_controller')
const VocabularyRequestsController = () => import('#controllers/vocabulary_requests_controller')
const GamesController = () => import('#controllers/games_controller')

router
  .get('/', async ({ auth, response }) => {
    const user = auth.user

    if (!user) {
      return response.redirect().toRoute('session.create')
    }

    return response.redirect().toRoute(user.role === 'student' ? 'learner.dashboard' : 'dashboard')
  })
  .as('home')

router
  .group(() => {
    router.get('/account/password', [PasswordController, 'edit']).as('account.password.edit')
    router.put('/account/password', [PasswordController, 'update']).as('account.password.update')
    router.post('logout', [controllers.Session, 'destroy'])
  })
  .use(middleware.auth())

router
  .group(() => {
    router.get('/learn', [LearnerController, 'index']).as('learner.dashboard')
    router.get('/learn/courses/:id', [LearnerController, 'showCourse']).as('learner.courses.show')
    router
      .get('/learn/words', [VocabularyController, 'learnerIndex'])
      .as('learner.vocabulary.index')
    router.get('/learn/vocabulary-updates', [VocabularyController, 'learnerUpdates']).as('learner.vocabulary.updates')
    router
      .get('/learn/words/:id', [VocabularyController, 'learnerShow'])
      .as('learner.vocabulary.show')
    router
      .get('/learn/challenges', [ChallengeInvitationsController, 'index'])
      .as('learner.challenges.index')
    router
      .get('/learn/challenges/history', [ChallengeInvitationsController, 'history'])
      .as('learner.challenges.history')
    router
      .post('/learn/challenges', [ChallengeInvitationsController, 'store'])
      .as('learner.challenges.store')
    router
      .post('/learn/challenges/solo', [ChallengeInvitationsController, 'storeSolo'])
      .as('learner.challenges.solo.store')
    router
      .post('/learn/vocabulary-requests', [ChallengeInvitationsController, 'requestVocabulary'])
      .as('learner.vocabulary_requests.store')
    router
      .get('/learn/challenges/:id/status', [ChallengeInvitationsController, 'status'])
      .as('learner.challenges.status')
    router
      .get('/learn/challenges/:id', [ChallengeInvitationsController, 'show'])
      .as('learner.challenges.show')
    router
      .post('/learn/challenges/:id/accept', [ChallengeInvitationsController, 'accept'])
      .as('learner.challenges.accept')
    router
      .post('/learn/challenges/:id/decline', [ChallengeInvitationsController, 'decline'])
      .as('learner.challenges.decline')
    router
      .post('/learn/challenges/:id/answers', [ChallengeInvitationsController, 'submit'])
      .as('learner.challenges.answers')
  })
  .use(middleware.auth())
  .use(middleware.role({ role: 'student' }))

router
  .group(() => {
    router.get('login', [controllers.Session, 'create'])
    router.post('login', [controllers.Session, 'store'])
  })
  .use(middleware.guest())

router
  .group(() => {
    router.get('/dashboard', [DashboardController, 'index']).as('dashboard')
    router.get('/dashboard/students', [StudentsController, 'index']).as('students')
    router.post('/dashboard/students', [StudentsController, 'store']).as('students.store')
    router.get('/dashboard/students/:id', [StudentsController, 'show']).as('students.show')
    router
      .post('/dashboard/students/:id/account', [StudentsController, 'createAccount'])
      .as('students.account.store')
    router
      .post('/dashboard/students/:id/account/password', [
        StudentsController,
        'resetAccountPassword',
      ])
      .as('students.account.password.reset')
    router.put('/dashboard/students/:id', [StudentsController, 'update']).as('students.update')
    router
      .post('/dashboard/students/:id/archive', [StudentsController, 'archive'])
      .as('students.archive')
    router
      .post('/dashboard/students/:id/restore', [StudentsController, 'restore'])
      .as('students.restore')
    router.delete('/dashboard/students/:id', [StudentsController, 'destroy']).as('students.destroy')
    router.get('/dashboard/courses', [CoursesController, 'index']).as('courses')
    router.post('/dashboard/courses', [CoursesController, 'store']).as('courses.store')
    router.get('/dashboard/courses/:id', [CoursesController, 'show']).as('courses.show')
    router
      .get('/dashboard/courses/:id/preview', [CoursesController, 'preview'])
      .as('courses.preview')
    router
      .post('/dashboard/courses/:courseId/lessons', [LessonsController, 'store'])
      .as('lessons.store')
    router
      .post('/dashboard/courses/:courseId/lessons/:lessonId/content', [
        LessonContentBlocksController,
        'store',
      ])
      .as('lesson_content_blocks.store')
    router
      .delete('/dashboard/courses/:courseId/lessons/:lessonId/content/:blockId', [
        LessonContentBlocksController,
        'destroy',
      ])
      .as('lesson_content_blocks.destroy')
    router
      .post('/dashboard/courses/:courseId/lessons/:lessonId/content/:blockId/move/:direction', [
        LessonContentBlocksController,
        'move',
      ])
      .as('lesson_content_blocks.move')
    router.get('/dashboard/vocabulary-requests', [VocabularyRequestsController, 'index']).as('vocabulary.requests')
    router.get('/dashboard/vocabulary-requests/notifications', [VocabularyRequestsController, 'notifications']).as('vocabulary.requests.notifications')
    router.post('/dashboard/vocabulary-requests/:id/fulfill', [VocabularyRequestsController, 'fulfill']).as('vocabulary.requests.fulfill')
    router
      .get('/dashboard/vocabulary', [VocabularyController, 'teacherIndex'])
      .as('vocabulary')
    router
      .post('/dashboard/vocabulary/categories', [VocabularyController, 'storeCategory'])
      .as('vocabulary.categories.store')
    router
      .post('/dashboard/vocabulary/entries', [VocabularyController, 'storeEntry'])
      .as('vocabulary.entries.store')
    router
      .get('/dashboard/vocabulary/entries/lookup', [VocabularyController, 'lookupEntry'])
      .as('vocabulary.entries.lookup')
    router
      .put('/dashboard/vocabulary/entries/:id', [VocabularyController, 'updateEntry'])
      .as('vocabulary.entries.update')
    router
      .delete('/dashboard/vocabulary/entries/:id', [VocabularyController, 'destroyEntry'])
      .as('vocabulary.entries.destroy')
    router.get('/dashboard/games', [GamesController, 'index']).as('games')
    router.on('/dashboard/settings').render('pages/dashboard/settings').as('settings')
  })
  .use(middleware.auth())
  .use(middleware.role({ role: 'teacher' }))
  .use(middleware.vocabularyRequestsBadge())

router
  .group(() => {
    router.get('/dashboard/teachers', [TeachersController, 'index']).as('teachers')
    router.post('/dashboard/teachers', [TeachersController, 'store']).as('teachers.store')
    router.get('/dashboard/teachers/:id', [TeachersController, 'show']).as('teachers.show')
    router.post('/dashboard/vocabulary-requests/:id/assign', [VocabularyRequestsController, 'assign']).as('vocabulary.requests.assign')
    router.post('/dashboard/vocabulary-requests/:id/remind', [VocabularyRequestsController, 'remind']).as('vocabulary.requests.remind')
    router.put('/dashboard/teachers/:id', [TeachersController, 'update']).as('teachers.update')
    router
      .post('/dashboard/teachers/:id/account/password', [
        TeachersController,
        'resetAccountPassword',
      ])
      .as('teachers.account.password.reset')
    router
      .post('/dashboard/teachers/:id/archive', [TeachersController, 'archive'])
      .as('teachers.archive')
    router
      .post('/dashboard/teachers/:id/restore', [TeachersController, 'restore'])
      .as('teachers.restore')
    router.delete('/dashboard/teachers/:id', [TeachersController, 'destroy']).as('teachers.destroy')
    router
      .post('/dashboard/teachers/:id/convert-to-student', [TeachersController, 'convertToStudent'])
      .as('teachers.convert_to_student')
  })
  .use(middleware.auth())
  .use(middleware.role({ role: 'teacher' }))
  .use(middleware.owner())
  .use(middleware.vocabularyRequestsBadge())
