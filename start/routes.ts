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
const DashboardController = () => import('#controllers/dashboard_controller')
const CoursesController = () => import('#controllers/courses_controller')

router.on('/').render('pages/home').as('home')

router
  .group(() => {
    router.get('signup', [controllers.NewAccount, 'create'])
    router.post('signup', [controllers.NewAccount, 'store'])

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
    router.on('/dashboard/workshops').render('pages/dashboard/workshops').as('workshops')
    router.on('/dashboard/games').render('pages/dashboard/games').as('games')
    router.on('/dashboard/settings').render('pages/dashboard/settings').as('settings')
    router.post('logout', [controllers.Session, 'destroy'])
  })
  .use(middleware.auth())
