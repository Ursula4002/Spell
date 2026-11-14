import '@adonisjs/core/types/http'

type ParamValue = string | number | bigint | boolean

export type ScannedRoutes = {
  ALL: {
    'home': { paramsTuple?: []; params?: {} }
    'account.password.edit': { paramsTuple?: []; params?: {} }
    'account.password.update': { paramsTuple?: []; params?: {} }
    'session.destroy': { paramsTuple?: []; params?: {} }
    'learner.dashboard': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'new_account.store': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'session.store': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'students': { paramsTuple?: []; params?: {} }
    'students.store': { paramsTuple?: []; params?: {} }
    'students.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'students.account.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'students.account.password.reset': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'students.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'students.archive': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'students.restore': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'students.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses': { paramsTuple?: []; params?: {} }
    'courses.store': { paramsTuple?: []; params?: {} }
    'courses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses.preview': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'lessons.store': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'lesson_content_blocks.store': { paramsTuple: [ParamValue,ParamValue]; params: {'courseId': ParamValue,'lessonId': ParamValue} }
    'lesson_content_blocks.destroy': { paramsTuple: [ParamValue,ParamValue,ParamValue]; params: {'courseId': ParamValue,'lessonId': ParamValue,'blockId': ParamValue} }
    'lesson_content_blocks.move': { paramsTuple: [ParamValue,ParamValue,ParamValue,ParamValue]; params: {'courseId': ParamValue,'lessonId': ParamValue,'blockId': ParamValue,'direction': ParamValue} }
    'workshops': { paramsTuple?: []; params?: {} }
    'games': { paramsTuple?: []; params?: {} }
    'settings': { paramsTuple?: []; params?: {} }
  }
  GET: {
    'home': { paramsTuple?: []; params?: {} }
    'account.password.edit': { paramsTuple?: []; params?: {} }
    'learner.dashboard': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'students': { paramsTuple?: []; params?: {} }
    'students.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses': { paramsTuple?: []; params?: {} }
    'courses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses.preview': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'workshops': { paramsTuple?: []; params?: {} }
    'games': { paramsTuple?: []; params?: {} }
    'settings': { paramsTuple?: []; params?: {} }
  }
  HEAD: {
    'home': { paramsTuple?: []; params?: {} }
    'account.password.edit': { paramsTuple?: []; params?: {} }
    'learner.dashboard': { paramsTuple?: []; params?: {} }
    'new_account.create': { paramsTuple?: []; params?: {} }
    'session.create': { paramsTuple?: []; params?: {} }
    'dashboard': { paramsTuple?: []; params?: {} }
    'students': { paramsTuple?: []; params?: {} }
    'students.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses': { paramsTuple?: []; params?: {} }
    'courses.show': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses.preview': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'workshops': { paramsTuple?: []; params?: {} }
    'games': { paramsTuple?: []; params?: {} }
    'settings': { paramsTuple?: []; params?: {} }
  }
  PUT: {
    'account.password.update': { paramsTuple?: []; params?: {} }
    'students.update': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
  }
  POST: {
    'session.destroy': { paramsTuple?: []; params?: {} }
    'new_account.store': { paramsTuple?: []; params?: {} }
    'session.store': { paramsTuple?: []; params?: {} }
    'students.store': { paramsTuple?: []; params?: {} }
    'students.account.store': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'students.account.password.reset': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'students.archive': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'students.restore': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'courses.store': { paramsTuple?: []; params?: {} }
    'lessons.store': { paramsTuple: [ParamValue]; params: {'courseId': ParamValue} }
    'lesson_content_blocks.store': { paramsTuple: [ParamValue,ParamValue]; params: {'courseId': ParamValue,'lessonId': ParamValue} }
    'lesson_content_blocks.move': { paramsTuple: [ParamValue,ParamValue,ParamValue,ParamValue]; params: {'courseId': ParamValue,'lessonId': ParamValue,'blockId': ParamValue,'direction': ParamValue} }
  }
  DELETE: {
    'students.destroy': { paramsTuple: [ParamValue]; params: {'id': ParamValue} }
    'lesson_content_blocks.destroy': { paramsTuple: [ParamValue,ParamValue,ParamValue]; params: {'courseId': ParamValue,'lessonId': ParamValue,'blockId': ParamValue} }
  }
}
declare module '@adonisjs/core/types/http' {
  export interface RoutesList extends ScannedRoutes {}
}