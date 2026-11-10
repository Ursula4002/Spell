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
    router.on('/dashboard').render('pages/dashboard').as('dashboard')
    router.on('/dashboard/students').render('pages/dashboard/students').as('students')
    router.on('/dashboard/courses').render('pages/dashboard/courses').as('courses')
    router.on('/dashboard/workshops').render('pages/dashboard/workshops').as('workshops')
    router.on('/dashboard/games').render('pages/dashboard/games').as('games')
    router.on('/dashboard/settings').render('pages/dashboard/settings').as('settings')
    router.post('logout', [controllers.Session, 'destroy'])
  })
  .use(middleware.auth())
