import Alpine from 'alpinejs'
import { Alignment, Fit, Layout, Rive } from '@rive-app/webgl2'

Alpine.data('alert', function () {
  return {
    isVisible: false,
    dismiss() {
      this.isVisible = false
    },
    init() {
      setTimeout(() => {
        this.isVisible = true
      }, 80)
      setTimeout(() => {
        this.dismiss()
      }, 5000)
    },
  }
})

Alpine.data('vocabularyRequestNotifications', function (initialCount) {
  return {
    count: initialCount,
    notices: [],
    pollTimer: null,
    async poll() {
      try {
        const response = await fetch('/dashboard/vocabulary-requests/notifications', {
          headers: { Accept: 'application/json' },
          credentials: 'same-origin',
        })
        if (!response.ok) return
        const result = await response.json()
        this.count = result.count
        this.notices.push(...result.notices)
        this.notices = this.notices.slice(-3)
      } catch {}
    },
    init() {
      this.pollTimer = window.setInterval(() => this.poll(), 8000)
      this.poll()
    },
    destroy() {
      window.clearInterval(this.pollTimer)
    },
    dismiss(id) {
      this.notices = this.notices.filter((notice) => notice.id !== id)
    },
  }
})

Alpine.data('lexVocabularyUpdates', function () {
  return {
    notices: [],
    timer: null,
    async checkForUpdates() {
      try {
        const response = await fetch('/learn/vocabulary-updates', {
          headers: { Accept: 'application/json' },
          credentials: 'same-origin',
        })
        if (!response.ok) return
        const { entries } = await response.json()
        if (!entries?.length) return
        const preview = entries.slice(0, 3).map((entry) => entry.term).join(', ')
        const id = `${Date.now()}-${entries[0].id}`
        this.notices.push({ id, preview, visible: true })
        this.notices = this.notices.slice(-2)
        window.setTimeout(() => this.dismiss(id), 10000)
      } catch {}
    },
    init() {
      this.timer = window.setInterval(() => this.checkForUpdates(), 20000)
      this.checkForUpdates()
    },
    destroy() {
      window.clearInterval(this.timer)
    },
    dismiss(id) {
      const notice = this.notices.find((item) => item.id === id)
      if (notice) notice.visible = false
      window.setTimeout(() => {
        this.notices = this.notices.filter((item) => item.id !== id)
      }, 350)
    },
  }
})

Alpine.data('authWelcomeToast', function () {
  return {
    visible: false,
    init() {
      requestAnimationFrame(() => {
        this.visible = true
      })

      if (
        this.$el.dataset.authStage === 'password-changed' &&
        !window.matchMedia('(prefers-reduced-motion: reduce)').matches
      ) {
        const colors = ['#f5bd4f', '#8b5cf6', '#ec4899', '#38bdf8', '#34d399']
        const confetti = document.createElement('div')
        confetti.className = 'auth-confetti'
        confetti.setAttribute('aria-hidden', 'true')

        for (let index = 0; index < 34; index += 1) {
          const piece = document.createElement('span')
          piece.className = 'auth-confetti__piece'
          piece.style.setProperty('--x', `${Math.random() * 100}%`)
          piece.style.setProperty('--drift', `${Math.round(Math.random() * 180 - 90)}px`)
          piece.style.setProperty('--rotation', `${Math.round(Math.random() * 900 - 450)}deg`)
          piece.style.setProperty('--delay', `${Math.round(Math.random() * 450)}ms`)
          piece.style.backgroundColor = colors[index % colors.length]
          confetti.append(piece)
        }

        document.body.append(confetti)
        setTimeout(() => confetti.remove(), 2600)
      }

      setTimeout(() => this.dismiss(), 6000)
    },
    dismiss() {
      this.visible = false
    },
  }
})

Alpine.data('copyText', function () {
  return {
    copied: false,
    copyFailed: false,
    timeoutId: null,
    async copy(value) {
      try {
        if (navigator.clipboard?.writeText) {
          await navigator.clipboard.writeText(value.trim())
        } else {
          const field = document.createElement('textarea')
          field.value = value.trim()
          field.setAttribute('readonly', '')
          field.style.position = 'fixed'
          field.style.opacity = '0'
          document.body.append(field)
          field.select()
          const didCopy = document.execCommand('copy')
          field.remove()
          if (!didCopy) throw new Error('Clipboard copy failed')
        }

        this.copied = true
        this.copyFailed = false
      } catch {
        this.copied = false
        this.copyFailed = true
      }

      clearTimeout(this.timeoutId)
      this.timeoutId = setTimeout(() => {
        this.copied = false
        this.copyFailed = false
      }, 2200)
    },
  }
})

Alpine.data('themeToggle', function () {
  return {
    theme: 'light',
    init() {
      this.theme = this.$el.dataset.initialTheme || 'light'
    },
    toggle() {
      const next = this.theme === 'dark' ? 'light' : 'dark'
      this.theme = next
      document.documentElement.setAttribute('data-theme', next)
      document.cookie = `app_theme=${next}; path=/; max-age=${60 * 60 * 24 * 365}; samesite=lax`
    },
  }
})

Alpine.data('lexPasswordIntro', function () {
  return {
    messages: [
      'Bonjour ! Moi, c’est Lex. Je suis un apprenant comme toi : sur Spell, j’apprends l’anglais et je découvre de nouveaux mots.',
      'J’adore apprendre ! Je serai ton compagnon ici : on va pratiquer, explorer et progresser ensemble, à ton rythme.',
      'Pour commencer, choisis ton mot de passe personnel. Ensuite, je t’accompagnerai dans ta première aventure sur Spell !',
    ],
    messageIndex: 0,
    typedMessage: '',
    spokenMessage: 'Lex is typing',
    bubbleVisible: false,
    isTyping: true,
    soundPlayed: false,
    soundPending: false,
    riveReady: false,
    introMessageStarted: false,
    rive: null,
    resizeHandler: null,
    userGestureHandler: null,
    timers: [],
    reducedMotion: false,
    init() {
      this.reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
      this.loadLexAnimation()
      this.userGestureHandler = () => this.playWelcomeSound()
      window.addEventListener('pointerdown', this.userGestureHandler)
      window.addEventListener('keydown', this.userGestureHandler)
      this.resizeHandler = () => this.rive?.resizeDrawingSurfaceToCanvas()
      window.addEventListener('resize', this.resizeHandler)
      this.$nextTick(() => this.playWelcomeSound())
    },
    loadLexAnimation() {
      try {
        this.rive = new Rive({
          src: '/images/auth/lex-welcome.riv',
          canvas: this.$refs.lexCanvas,
          artboard: 'Artboard 3',
          stateMachine: 'State Machine 1',
          autoplay: !this.reducedMotion,
          layout: new Layout({ fit: Fit.Cover, alignment: Alignment.Center }),
          onLoad: () => {
            this.riveReady = true
            console.info('[Lex Rive] Loaded')
            if (this.reducedMotion) this.rive?.pause()
            this.$nextTick(() => this.rive?.resizeDrawingSurfaceToCanvas())
            this.startIntroMessage()
          },
          onLoadError: (error) => {
            console.error('[Lex Rive] Could not load /images/auth/lex-welcome.riv', error)
            this.startIntroMessage()
          },
        })
      } catch (error) {
        console.error('[Lex Rive] Could not initialize the animation', error)
        this.startIntroMessage()
      }
    },
    startIntroMessage() {
      if (this.introMessageStarted) return
      this.introMessageStarted = true
      this.later(() => this.startMessage(), 350)
    },
    startMessage() {
      this.bubbleVisible = true
      this.isTyping = true
      this.spokenMessage = 'Lex is typing'
      this.typedMessage = ''
      this.later(() => {
        this.isTyping = false
        if (this.reducedMotion) {
          this.typedMessage = this.messages[this.messageIndex]
          this.spokenMessage = this.messages[this.messageIndex]
          this.later(() => this.nextMessage(), 2600)
          return
        }

        let index = 0
        const timer = window.setInterval(() => {
          this.typedMessage = this.messages[this.messageIndex].slice(0, ++index)
          if (index >= this.messages[this.messageIndex].length) {
            window.clearInterval(timer)
            this.spokenMessage = this.messages[this.messageIndex]
            this.later(() => this.nextMessage(), 2200)
          }
        }, 28)
        this.timers.push(timer)
      }, 700)
    },
    nextMessage() {
      if (this.messageIndex >= this.messages.length - 1) return
      this.bubbleVisible = false
      this.later(() => {
        this.messageIndex += 1
        this.startMessage()
      }, 260)
    },
    later(callback, delay = 0) {
      this.timers.push(window.setTimeout(callback, delay))
    },
    playWelcomeSound() {
      if (this.soundPlayed || this.soundPending) return
      const audio = this.$refs.welcomeAudio
      if (!audio) return

      this.soundPending = true
      audio.volume = 0.45
      audio.play().then(() => {
        this.soundPlayed = true
        window.removeEventListener('pointerdown', this.userGestureHandler)
        window.removeEventListener('keydown', this.userGestureHandler)
      }).catch((error) => {
        if (error?.name !== 'NotAllowedError') {
          console.warn('[Lex audio] Could not play /audio/game-soundtrack.mp3', error)
        }
      }).finally(() => {
        this.soundPending = false
      })
    },
    destroy() {
      this.timers.forEach((timer) => {
        window.clearTimeout(timer)
        window.clearInterval(timer)
      })
      window.removeEventListener('resize', this.resizeHandler)
      window.removeEventListener('pointerdown', this.userGestureHandler)
      window.removeEventListener('keydown', this.userGestureHandler)
      this.rive?.cleanup()
      this.$refs.welcomeAudio?.pause()
    },
  }
})

Alpine.data('opponentPicker', function () {
  return {
    mode: 'duel',
    query: '',
    selectedId: '',
    open: false,
    matches(name) {
      return !this.query || name.toLocaleLowerCase().includes(this.query.toLocaleLowerCase())
    },
    hasMatches() {
      return Array.from(this.$el.querySelectorAll('[data-student-option]')).some((option) =>
        this.matches(option.dataset.studentName || '')
      )
    },
    chooseOpponent(option) {
      this.selectedId = option.dataset.studentId
      this.query = option.dataset.studentName
      this.open = false
    },
    chooseMode(mode) {
      this.mode = mode
      if (mode === 'solo') {
        this.selectedId = ''
        this.query = ''
        this.open = false
      }
    },
  }
})

Alpine.data('challengeResultPolling', function (challengeId, studentId, status, isComplete, hasOpponentAttempt) {
  return {
    result: null,
    timer: null,
    polling: false,
    returnHandler: null,
    async poll() {
      if (this.polling || this.result?.allPlayersFinished) return
      if (document.visibilityState === 'hidden') return
      this.polling = true
      try {
        const response = await fetch(`/learn/challenges/${challengeId}/status`, {
          headers: { Accept: 'application/json' },
          credentials: 'same-origin',
          cache: 'no-store',
        })
        if (!response.ok) return
        this.result = await response.json()
        if (this.result.allPlayersFinished) {
          window.clearInterval(this.timer)
          this.timer = null
        }
      } catch {} finally {
        this.polling = false
      }
    },
    init() {
      if (status !== 'accepted' || isComplete) return
      this.returnHandler = () => this.poll()
      document.addEventListener('visibilitychange', this.returnHandler)
      window.addEventListener('focus', this.returnHandler)
      this.poll()
      this.timer = window.setInterval(() => this.poll(), 3000)
    },
    destroy() {
      window.clearInterval(this.timer)
      if (this.returnHandler) {
        document.removeEventListener('visibilitychange', this.returnHandler)
        window.removeEventListener('focus', this.returnHandler)
      }
    },
  }
})

Alpine.data('challengeAudio', function (challengeId, studentId, hasResult) {
  return {
    resultSoundEnabled: false,
    fadeTimerId: null,
    soundStorageKey: `spell:challenge:${challengeId}:student:${studentId}:sound`,
    soundTimeStorageKey: `spell:challenge:${challengeId}:student:${studentId}:sound-time`,
    init() {
      let wasEnabled = true
      try {
        const savedPreference = window.localStorage.getItem(this.soundStorageKey)
        wasEnabled = savedPreference !== 'false'
        if (savedPreference === null) window.localStorage.setItem(this.soundStorageKey, 'true')
      } catch {}

      if (hasResult && wasEnabled) this.playResultSound()
    },
    async playResultSound() {
      const audio = this.$refs.resultMusic
      if (!audio) return

      window.clearInterval(this.fadeTimerId)
      audio.volume = 0
      try {
        let savedPosition = 0
        try {
          savedPosition = Number(window.localStorage.getItem(this.soundTimeStorageKey) || 0)
          window.localStorage.removeItem(this.soundTimeStorageKey)
        } catch {}

        if (savedPosition > 0) {
          if (audio.readyState < 1) {
            audio.load()
            await new Promise((resolve) => {
              const timeoutId = window.setTimeout(resolve, 1500)
              const finish = () => {
                window.clearTimeout(timeoutId)
                resolve()
              }
              audio.addEventListener('loadedmetadata', finish, { once: true })
              audio.addEventListener('error', finish, { once: true })
            })
          }
          if (Number.isFinite(audio.duration) && audio.duration > 0) {
            audio.currentTime = savedPosition % audio.duration
          }
        }

        await audio.play()
        this.resultSoundEnabled = true
        const startedAt = Date.now()
        this.fadeTimerId = window.setInterval(() => {
          const progress = Math.min((Date.now() - startedAt) / 900, 1)
          audio.volume = 0.75 * progress
          if (progress >= 1) window.clearInterval(this.fadeTimerId)
        }, 40)
      } catch {
        this.resultSoundEnabled = false
      }
    },
    async toggleResultSound() {
      if (this.resultSoundEnabled) {
        this.fadeOutResultSound()
        try {
          window.localStorage.setItem(this.soundStorageKey, 'false')
        } catch {}
        return
      }

      try {
        window.localStorage.setItem(this.soundStorageKey, 'true')
      } catch {}
      await this.playResultSound()
    },
    fadeOutResultSound() {
      const audio = this.$refs.resultMusic
      if (!audio) return Promise.resolve()

      window.clearInterval(this.fadeTimerId)
      const startingVolume = audio.volume
      const startedAt = Date.now()
      return new Promise((resolve) => {
        this.fadeTimerId = window.setInterval(() => {
          const progress = Math.min((Date.now() - startedAt) / 700, 1)
          audio.volume = startingVolume * (1 - progress)
          if (progress >= 1) {
            window.clearInterval(this.fadeTimerId)
            audio.pause()
            audio.currentTime = 0
            this.resultSoundEnabled = false
            resolve()
          }
        }, 35)
      })
    },
    async leaveChallenge(event) {
      event.preventDefault()
      const destination = event.currentTarget.href
      document.body.classList.add('opacity-0')
      if (this.resultSoundEnabled) await this.fadeOutResultSound()
      window.setTimeout(() => window.location.assign(destination), 220)
    },
  }
})

Alpine.data('challengeGame', function (totalRounds, durationSeconds, challengeId, studentId) {
  return {
    currentRound: 0,
    answers: Array.from({ length: totalRounds }, () => ''),
    selectedWordPaths: [],
    activeWordPath: [],
    wordSelectionStart: null,
    isSelectingWord: false,
    secondsRemaining: durationSeconds,
    gameStarted: false,
    submitting: false,
    submissionError: false,
    soundEnabled: true,
    soundBlocked: false,
    soundPlaying: false,
    timeExpired: false,
    introMessage: `You have ${durationSeconds / 60} minutes for the whole game. Move through the cards, answer as many as you can, and keep an eye on the timer. When it reaches zero, your saved answers are sent automatically. Good luck!`,
    typedMessage: '',
    typingComplete: false,
    typingTimerId: null,
    introIndex: 0,
    timerId: null,
    visibilityHandler: null,
    timerEndsAt: null,
    timerStorageKey: `spell:challenge:${challengeId}:student:${studentId}:deadline`,
    stateStorageKey: `spell:challenge:${challengeId}:student:${studentId}:state`,
    soundStorageKey: `spell:challenge:${challengeId}:student:${studentId}:sound`,
    audioContext: null,
    musicInterval: null,
    soundTimeStorageKey: `spell:challenge:${challengeId}:student:${studentId}:sound-time`,
    ambientOscillators: [],
    melodyIndex: 0,
    isWordSearch: false,
    get formattedTime() {
      const minutes = Math.floor(this.secondsRemaining / 60)
      const seconds = this.secondsRemaining % 60
      return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    },
    get timerUrgent() {
      return this.secondsRemaining <= 15
    },
    init() {
      this.isWordSearch = this.$el.dataset.gameType === 'word_search_duel'
      if (this.$el.dataset.introMessage) this.introMessage = this.$el.dataset.introMessage

      try {
        const savedPreference = window.localStorage.getItem(this.soundStorageKey)
        this.soundEnabled = savedPreference !== 'false'
        if (savedPreference === null) window.localStorage.setItem(this.soundStorageKey, 'true')
      } catch {}

      try {
        const savedState = JSON.parse(window.localStorage.getItem(this.stateStorageKey) || 'null')
        if (Array.isArray(savedState?.answers) && savedState.answers.length === totalRounds) {
          this.answers = savedState.answers
        }
        if (Array.isArray(savedState?.selectedWordPaths)) {
          this.selectedWordPaths = savedState.selectedWordPaths
        }
        if (Number.isInteger(savedState?.currentRound)) {
          this.currentRound = Math.min(Math.max(savedState.currentRound, 0), totalRounds - 1)
        }
        this.timeExpired = window.localStorage.getItem(`${this.timerStorageKey}:submitted`) === 'true'
      } catch {}

      let savedDeadline = null
      try {
        savedDeadline = window.localStorage.getItem(this.timerStorageKey)
      } catch {}

      this.timerEndsAt = savedDeadline === null ? null : Number(savedDeadline)
      if (!Number.isFinite(this.timerEndsAt)) this.timerEndsAt = null

      if (this.timeExpired) {
        this.timerEndsAt = Date.now()
        this.secondsRemaining = 0
        this.submissionError = true
        return
      }

      this.visibilityHandler = () => {
        if (document.visibilityState === 'visible') this.tick()
      }
      document.addEventListener('visibilitychange', this.visibilityHandler)

      if (this.soundEnabled) this.playBackgroundMusic()

      if (this.timerEndsAt !== null) {
        this.gameStarted = true
        this.tick()
        if (!this.timeExpired) this.timerId = window.setInterval(() => this.tick(), 1000)
        return
      }

      this.typeIntro()
    },
    typeIntro() {
      this.typingTimerId = window.setInterval(() => {
        this.typedMessage = this.introMessage.slice(0, this.introIndex + 1)
        this.introIndex += 1
        if (this.introIndex >= this.introMessage.length) {
          window.clearInterval(this.typingTimerId)
          this.typingTimerId = null
          this.typingComplete = true
        }
      }, 24)
    },
    startGame() {
      if (!this.typingComplete || this.gameStarted) return

      if (this.soundEnabled && !this.soundPlaying) this.playBackgroundMusic()

      window.clearInterval(this.typingTimerId)
      this.typingTimerId = null
      this.gameStarted = true
      this.timerEndsAt = Date.now() + durationSeconds * 1000
      this.secondsRemaining = durationSeconds
      try {
        window.localStorage.removeItem(`${this.timerStorageKey}:submitted`)
        window.localStorage.setItem(this.timerStorageKey, String(this.timerEndsAt))
      } catch {}
      this.timerId = window.setInterval(() => this.tick(), 1000)
    },
    destroy() {
      window.clearInterval(this.timerId)
      window.clearInterval(this.typingTimerId)
      if (this.visibilityHandler) {
        document.removeEventListener('visibilitychange', this.visibilityHandler)
      }
      this.stopMusic()
      this.audioContext?.close()
    },
    tick() {
      if (!this.gameStarted || this.submitting || this.timeExpired) return

      this.secondsRemaining = Math.max(0, Math.ceil((this.timerEndsAt - Date.now()) / 1000))
      if (this.secondsRemaining === 10 && this.soundEnabled) {
        this.playTone(740, 0.18, 0.18)
      }

      if (this.secondsRemaining === 0) this.submitAnswers(true)
    },
    saveState() {
      try {
        window.localStorage.setItem(
          this.stateStorageKey,
          JSON.stringify({
            answers: this.answers,
            currentRound: this.currentRound,
            selectedWordPaths: this.selectedWordPaths,
          })
        )
      } catch {}
    },
    nextRound() {
      if (!this.answers[this.currentRound].trim()) return
      if (this.currentRound >= this.answers.length - 1) return

      this.currentRound += 1
      this.saveState()
      if (this.soundEnabled) this.playEffect('next')
    },
    skipRound() {
      if (this.currentRound >= this.answers.length - 1) {
        this.submitAnswers(false)
        return
      }

      this.currentRound += 1
      this.saveState()
      if (this.soundEnabled) this.playEffect('next')
    },
    previousRound() {
      if (this.currentRound === 0) return
      this.currentRound -= 1
      this.saveState()
      if (this.soundEnabled) this.playTone(587, 0.14, 0.025)
    },
    beginWordSelection(event, row, column) {
      if (this.submitting || this.timeExpired) return
      event.preventDefault()
      this.isSelectingWord = true
      this.wordSelectionStart = { row, column }
      this.activeWordPath = [`${row},${column}`]
      try {
        event.currentTarget.setPointerCapture(event.pointerId)
      } catch {}
    },
    moveWordSelection(event) {
      if (!this.isSelectingWord || !this.wordSelectionStart) return
      const target = document.elementFromPoint(event.clientX, event.clientY)?.closest('[data-grid-cell]')
      if (!target) return

      const row = Number(target.dataset.row)
      const column = Number(target.dataset.column)
      const start = this.wordSelectionStart
      if (row !== start.row && column !== start.column) return

      const rowStep = Math.sign(row - start.row)
      const columnStep = Math.sign(column - start.column)
      const distance = Math.max(Math.abs(row - start.row), Math.abs(column - start.column))
      if (distance >= this.answers.length) return
      this.activeWordPath = Array.from({ length: distance + 1 }, (_, index) =>
        `${start.row + rowStep * index},${start.column + columnStep * index}`
      )
    },
    finishWordSelection() {
      if (!this.isSelectingWord) return
      if (this.activeWordPath.length > 1 && this.selectedWordPaths.length < this.answers.length) {
        const key = this.activeWordPath.join(';')
        const reverseKey = [...this.activeWordPath].reverse().join(';')
        const isDuplicate = this.selectedWordPaths.some((path) => path === key || path === reverseKey)
        if (!isDuplicate) {
          this.selectedWordPaths.push(key)
          this.answers[this.selectedWordPaths.length - 1] = key
          this.saveState()
        }
      }
      this.isSelectingWord = false
      this.wordSelectionStart = null
      this.activeWordPath = []
    },
    isWordCellSelected(row, column) {
      const cell = `${row},${column}`
      return this.activeWordPath.includes(cell) || this.selectedWordPaths.some((path) => path.split(';').includes(cell))
    },
    undoWordSelection() {
      const lastPath = this.selectedWordPaths.pop()
      if (!lastPath) return
      this.answers[this.selectedWordPaths.length] = ''
      this.saveState()
    },
    submitAnswers(force = false) {
      if (this.submitting) return

      this.saveSoundPosition()
      if (force) {
        this.timeExpired = true
        try {
          window.localStorage.setItem(`${this.timerStorageKey}:submitted`, 'true')
        } catch {}
      }
      this.saveState()
      this.submitting = true
      this.submissionError = false
      if (force && this.soundEnabled) {
        this.playEffect('timeout')
      }
      if (!force && this.soundEnabled) this.playEffect('submit')
      const form = this.$refs.challengeForm
      if (!form) {
        this.submitting = false
        this.submissionError = true
        return
      }

      try {
        HTMLFormElement.prototype.submit.call(form)
      } catch {
        this.submitting = false
        this.submissionError = true
      }
    },
    saveSoundPosition() {
      const audio = this.$refs.backgroundMusic
      if (!this.soundEnabled || !audio || !Number.isFinite(audio.currentTime)) return

      try {
        window.localStorage.setItem(this.soundTimeStorageKey, String(audio.currentTime))
      } catch {}
    },
    async toggleSound() {
      if (this.soundEnabled && this.soundBlocked) {
        await this.playBackgroundMusic()
        return
      }

      if (this.soundEnabled) {
        this.soundEnabled = false
        this.soundBlocked = false
        this.stopMusic()
        try {
          window.localStorage.setItem(this.soundStorageKey, 'false')
        } catch {}
        return
      }

      try {
        this.audioContext ||= new window.AudioContext()
        await this.audioContext.resume()
        this.soundEnabled = true
        try {
          window.localStorage.setItem(this.soundStorageKey, 'true')
        } catch {}
        await this.playBackgroundMusic()
        if (this.soundPlaying) this.playEffect('enable')
      } catch {
        this.soundEnabled = false
        try {
          window.localStorage.setItem(this.soundStorageKey, 'false')
        } catch {}
      }
    },
    startMusic() {
      const context = this.audioContext
      if (!context || this.musicInterval) return

      ;[130.81, 196, 261.63].forEach((frequency, index) => {
        const oscillator = context.createOscillator()
        const gain = context.createGain()
        const now = context.currentTime
        oscillator.type = 'sine'
        oscillator.frequency.value = frequency
        gain.gain.setValueAtTime(0.0001, now)
        gain.gain.exponentialRampToValueAtTime([0.045, 0.035, 0.02][index], now + 1.2)
        oscillator.connect(gain)
        gain.connect(context.destination)
        oscillator.start()
        this.ambientOscillators.push({ oscillator, gain })
      })

      const melody = [523.25, 659.25, 783.99, 659.25, 587.33, 493.88]
      this.musicInterval = window.setInterval(() => {
        this.playTone(melody[this.melodyIndex % melody.length], 1.35, 0.18)
        this.melodyIndex += 1
      }, 1700)
      this.playTone(melody[0], 1.35, 0.18)
    },
    async playBackgroundMusic() {
      if (!this.soundEnabled) return

      const audio = this.$refs.backgroundMusic
      if (!audio) {
        this.soundBlocked = true
        return
      }

      audio.volume = 0.75
      try {
        await audio.play()
        if (!this.soundEnabled) {
          audio.pause()
          return
        }
        this.soundPlaying = true
        this.soundBlocked = false
      } catch (error) {
        if (error?.name === 'NotAllowedError') {
          this.soundBlocked = true
          this.soundPlaying = false
          return
        }

        try {
          this.audioContext ||= new window.AudioContext()
          await this.audioContext.resume()
          if (!this.soundEnabled) return
          this.startMusic()
          this.soundPlaying = Boolean(this.musicInterval)
          this.soundBlocked = !this.soundPlaying
        } catch {
          this.soundBlocked = true
          this.soundPlaying = false
        }
      }
    },
    stopMusic() {
      const audio = this.$refs.backgroundMusic
      if (audio) {
        audio.pause()
        audio.currentTime = 0
      }
      this.soundPlaying = false
      window.clearInterval(this.musicInterval)
      this.musicInterval = null

      const now = this.audioContext?.currentTime || 0
      this.ambientOscillators.forEach(({ oscillator, gain }) => {
        gain.gain.cancelScheduledValues(now)
        gain.gain.setTargetAtTime(0.0001, now, 0.12)
        oscillator.stop(now + 0.5)
      })
      this.ambientOscillators = []
    },
    playTone(frequency, duration, volume) {
      if (!this.audioContext || !this.soundEnabled) return

      const context = this.audioContext
      const oscillator = context.createOscillator()
      const gain = context.createGain()
      const now = context.currentTime
      oscillator.type = 'sine'
      oscillator.frequency.value = frequency
      gain.gain.setValueAtTime(0.0001, now)
      gain.gain.exponentialRampToValueAtTime(volume, now + 0.04)
      gain.gain.exponentialRampToValueAtTime(0.0001, now + duration)
      oscillator.connect(gain)
      gain.connect(context.destination)
      oscillator.start(now)
      oscillator.stop(now + duration + 0.05)
    },
    playEffect(effect) {
      if (effect === 'next') {
        this.playTone(784, 0.18, 0.24)
        window.setTimeout(() => this.playTone(1046.5, 0.22, 0.2), 70)
      } else if (effect === 'enable' || effect === 'submit') {
        this.playTone(659.25, 0.24, 0.24)
        window.setTimeout(() => this.playTone(783.99, 0.28, 0.22), 90)
        window.setTimeout(() => this.playTone(1046.5, 0.34, 0.2), 180)
      } else {
        this.playTone(392, 0.4, 0.22)
      }
    },
  }
})

Alpine.start()
